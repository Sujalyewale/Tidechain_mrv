import express from "express";
import multer from "multer";
import { uploadDroneData } from "../controllers/droneController.js";

const router = express.Router();
const upload = multer({ dest: "uploads/" });

// POST /api/drone/upload
router.post("/upload", upload.single("droneFile"), uploadDroneData);

export default router;
