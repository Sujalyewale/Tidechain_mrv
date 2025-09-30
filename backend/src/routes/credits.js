import express from "express";
import { createCredit, getCreditsByProject } from "../models/credit.js";
import { issueCreditsOnChain } from "../utils/blockchain.js";

const router = express.Router();

// POST /api/credits
router.post("/", async (req, res) => {
  const { project_id, amount, beneficiary, ipfsCID } = req.body;

  try {
    // 1️⃣ Issue credits on-chain
    const txHash = await issueCreditsOnChain(beneficiary, amount, project_id, ipfsCID);

    // 2️⃣ Insert into DB
    const dbResult = await createCredit({ project_id, amount });

    return res.status(201).json({ 
      success: true, 
      txHash, 
      credit: dbResult.credit 
    });
  } catch (err) {
    return res.status(500).json({ success: false, message: err.message });
  }
});

// GET /api/credits/:project_id
router.get("/:project_id", async (req, res) => {
  const result = await getCreditsByProject(req.params.project_id);
  return res.status(result.success ? 200 : 500).json(result);
});

export default router;
