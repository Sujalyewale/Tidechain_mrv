import express from "express";
import { pinJSON, pinFile } from "../utils/ipfs.js";

const router = express.Router();

console.log("✅ Pin routes loaded"); // confirm router is imported

// Pin JSON
router.post("/pin-json", async (req, res) => {
  console.log("📌 /pin-json called"); // log route hit
  console.log("📦 body:", req.body);    // log request body
  try {
    const cid = await pinJSON(req.body);
    res.json({ success: true, cid });
  } catch (err) {
    console.error("❌ pinJSON error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

// Pin File
router.post("/pin-file", async (req, res) => {
  console.log("📌 /pin-file called"); // log route hit
  console.log("📦 body:", req.body);    // log request body
  try {
    const filePath = req.body.filePath;
    const cid = await pinFile(filePath);
    res.json({ success: true, cid });
  } catch (err) {
    console.error("❌ pinFile error:", err);
    res.status(500).json({ success: false, message: err.message });
  }
});

export default router;
