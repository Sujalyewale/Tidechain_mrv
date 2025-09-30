// src/routes/evidence.js
import express from "express";
import multer from "multer";
import exifr from "exifr";
import { pinFileToIPFS } from "../utils/pinata.js";
import db from "../config/db.js";
import { submitEvidenceOnChain } from "../utils/blockchain.js";
import { ethers } from "ethers";
import dotenv from "dotenv";

dotenv.config();
const SUBMIT_ONCHAIN = (process.env.SUBMIT_ONCHAIN || "false").toLowerCase() === "true";

const router = express.Router();
const upload = multer({ dest: "uploads/" });

// POST /api/projects/:projectId/evidence
router.post("/:projectId/evidence", upload.single("file"), async (req, res) => {
  try {
    const { projectId } = req.params;
    const { gps_lat, gps_lon, user_gps_lat, user_gps_lon } = req.body;

    if (!req.file) {
      return res.status(400).json({ error: "File is required" });
    }

    // Extract GPS from EXIF (optional; skip on unsupported files)
    let fileLat = null;
    let fileLon = null;
    try {
      const exifData = await exifr.gps(req.file.path);
      fileLat = exifData?.latitude ?? null;
      fileLon = exifData?.longitude ?? null;
    } catch (exifErr) {
      console.warn("EXIF parse skipped:", exifErr?.message || exifErr);
    }

    // Upload file to Pinata
    const ipfsResult = await pinFileToIPFS(req.file.path);
    if (!ipfsResult?.IpfsHash) {
      throw new Error(`Pinata File upload failed: ${JSON.stringify(ipfsResult)}`);
    }
    const cid = ipfsResult.IpfsHash;

    // ✅ Optionally submit on-chain (tolerate chain issues and continue)
    let txHash = null;
    if (SUBMIT_ONCHAIN) {
      try {
        txHash = await submitEvidenceOnChain(projectId, cid);
      } catch (chainErr) {
        console.warn("On-chain submit skipped:", chainErr?.message || chainErr);
        // proceed without blocking the upload; txHash remains null
      }
    }

    // Insert snapshot into DB
    const [snapshot] = await db("snapshots")
      .insert({
        project_id: projectId,
        ipfs_cid: cid,
        tx_hash: txHash,
        status: "pending",
        gps_lat: gps_lat || fileLat,
        gps_lon: gps_lon || fileLon,
        user_gps_lat: user_gps_lat || null,
        user_gps_lon: user_gps_lon || null,
      })
      .returning("*");

    res.json({
      success: true,
      snapshot,
      txHash,
      onChainAttempted: SUBMIT_ONCHAIN,
    });
  } catch (err) {
    console.error("Evidence upload error:", err);
    res.status(500).json({ error: "Server error", details: err.message });
  }
});

export default router;