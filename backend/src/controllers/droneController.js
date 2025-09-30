
import { saveDroneUpload } from "../models/droneUpload.js";
import { pinFile, pinJSON } from "../utils/ipfs.js";
import { haversineDistance } from "../utils/gps.js";
import exifr from "exifr";
import { execFile } from "child_process";
import util from "util";
import { submitEvidenceOnChain } from "../utils/blockchain.js";   // ✅ add this

const execFilePromise = util.promisify(execFile);

export const uploadDroneData = async (req, res) => {
  try {
    const { project_id, metadata, gps_lat, gps_lon } = req.body;

    if (!req.file) {
      return res.status(400).json({ success: false, message: "File is required" });
    }

    // 1️⃣ Extract EXIF GPS
    let fileLat = null;
    let fileLon = null;
    try {
      const exifData = await exifr.gps(req.file.path);
      fileLat = exifData?.latitude ?? null;
      fileLon = exifData?.longitude ?? null;
    } catch (exifErr) {
      console.warn("EXIF parse skipped:", exifErr?.message || exifErr);
    }

    // 2️⃣ Fraud check
    let fraudFlag = false;
    const thresholdMeters = 50;
    let distanceMeters = 0;
    if (fileLat && fileLon && gps_lat && gps_lon) {
      distanceMeters = haversineDistance(
        parseFloat(fileLat),
        parseFloat(fileLon),
        parseFloat(gps_lat),
        parseFloat(gps_lon)
      );
      if (distanceMeters > thresholdMeters) fraudFlag = true;
    }

    // 3️⃣ Run MRV analysis (scripts/mrv.js)
    let mrvResult = {};
    try {
      const { stdout } = await execFilePromise("node", ["scripts/mrv.js", req.file.path]);
      mrvResult = JSON.parse(stdout);
    } catch (err) {
      console.warn("MRV script failed, using fallback mock:", err.message);
      mrvResult = { biomass: 0, survivalRate: 0, ndvi: [], timestamp: new Date().toISOString() };
    }

    // 4️⃣ Pin original file to IPFS
    let fileCID = null;
    try {
      fileCID = await pinFile(req.file.path);
    } catch (err) {
      console.warn("File IPFS upload failed:", err.message);
    }

    // 5️⃣ Pin MRV JSON to IPFS
    let analysisCID = null;
    try {
      analysisCID = await pinJSON(mrvResult);
    } catch (err) {
      console.warn("MRV JSON IPFS upload failed:", err.message);
    }

    // 6️⃣ Save to DB (drone_uploads)
    const combinedMetadata = {
      ...metadata,
      mrv: mrvResult,
      analysis_cid: analysisCID,
    };

    const result = await saveDroneUpload({
      project_id,
      file_name: req.file.originalname,
      ipfs_cid: fileCID,
      metadata: combinedMetadata,
      gps_lat,
      gps_lon,
      fraud_flag: fraudFlag,
      exif_lat: fileLat,
      exif_lon: fileLon,
    });

    if (!result.success) throw new Error(result.error);
   // ✅ NEW STEP: Submit evidence to Registry
    try {
      if (analysisCID) {
        const evidenceTx = await submitEvidenceOnChain(project_id, analysisCID);
        console.log("✅ Evidence submitted on-chain:", evidenceTx);
      }
    } catch (err) {
      console.warn("⚠️ submitEvidenceOnChain failed:", err.message);
    }


    res.json({
      success: true,
      upload: result.upload,
      file_cid: fileCID,
      analysis_cid: analysisCID,
      biomass: mrvResult.biomass,
      survivalRate: mrvResult.survivalRate,
      fraud_flag: fraudFlag,
      distance_meters: distanceMeters,
    });

  } catch (err) {
    console.error("Drone upload error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
};
