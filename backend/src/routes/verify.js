
// src/routes/verify.js
import express from "express";
import { issueCredits } from "../controllers/verifyController.js";

const router = express.Router();

// Automated issuance endpoint
router.post("/:projectId/issue", issueCredits);

export default router;
