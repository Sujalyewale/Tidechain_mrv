
import db from "../config/db.js";

export async function saveDroneUpload({
  project_id,
  file_name,
  ipfs_cid,
  metadata,
  gps_lat,
  gps_lon,
  fraud_flag,
  exif_lat,
  exif_lon,
}) {
  try {
    const [upload] = await db("drone_uploads")
      .insert({
        project_id,
        file_name,
        ipfs_cid,
        metadata: JSON.stringify(metadata || {}),
        gps_lat,
        gps_lon,
        fraud_flag,
        exif_lat,
        exif_lon,
      })
      .returning("*");

    return { success: true, upload };
  } catch (err) {
    console.error("❌ saveDroneUpload error:", err);
    return { success: false, error: err.message };
  }
}
