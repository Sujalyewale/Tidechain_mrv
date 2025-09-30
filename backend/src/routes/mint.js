// src/routes/mint.js
import express from "express";
import { creditTokenContract } from "../utils/blockchain.js";
import { ethers } from "ethers";

const router = express.Router();

// POST /api/mint
// Body: { to, amount, projectId, ipfsCID }
router.post("/", async (req, res) => {
  try {
    const { to, amount, projectId, ipfsCID } = req.body;

    // Validate required fields
    if (!to || !amount || projectId === undefined || !ipfsCID) {
      return res.status(400).json({ error: "Missing required fields: to, amount, projectId, ipfsCID" });
    }

    // Convert human-readable amount → token units
    const decimals = Number(await creditTokenContract.decimals());
    const amountParsed = ethers.parseUnits(String(amount), decimals);

    // ✅ Call contract with correct argument order
    const tx = await creditTokenContract.issueCredits(to, amountParsed, String(projectId), ipfsCID);
    console.log("IssueCredits tx hash:", tx.hash);
    await tx.wait();

    res.json({
      message: "Credits issued successfully ✅",
      txHash: tx.hash,
    });
  } catch (error) {
    console.error("IssueCredits failed ❌", error);
    res.status(500).json({ error: error.message });
  }
});

export default router;
