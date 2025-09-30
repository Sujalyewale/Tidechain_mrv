// src/controllers/verifyController.js
import db from "../config/db.js";
import { issueCreditsOnChain } from "../utils/blockchain.js";
import { ethers } from "ethers";

export const issueCredits = async (req, res) => {
  try {
    const { projectId } = req.params;

    // 1️⃣ Get project
    const project = await db("projects").where({ id: projectId }).first();
    if (!project) {
      return res.status(404).json({
        success: false,
        message: "Project not found",
      });
    }

    // 2️⃣ Check if credits already exist for this project
    const existingCredit = await db("credits")
      .where({ project_id: projectId })
      .orderBy("created_at", "desc")
      .first();

    if (existingCredit) {
      return res.status(200).json({
        success: true,
        message: `Credits already issued for project ID ${projectId}`,
        beneficiary: project.owner,
        txHash: existingCredit.tx_hash,
        db_record: existingCredit,
      });
    }

    // 3️⃣ Get latest drone upload
    const upload = await db("drone_uploads")
      .where({ project_id: projectId })
      .orderBy("uploaded_at", "desc")
      .first();

    if (!upload) {
      return res.status(404).json({
        success: false,
        message: "No drone upload found",
      });
    }

    const mrv = upload.metadata?.mrv;
    if (!mrv) {
      return res.status(400).json({
        success: false,
        message: "No MRV data available in upload",
      });
    }

    // 4️⃣ Biomass → Credits
    const biomass = Number(mrv.biomass) || 0;
    if (biomass <= 0) {
      return res.status(400).json({
        success: false,
        message: "Invalid biomass value",
      });
    }
    const creditsToIssue = biomass;

    // 5️⃣ Resolve beneficiary
    let beneficiary = project.owner || process.env.BENEFICIARY_ADDRESS;
    if (!beneficiary || !ethers.isAddress(beneficiary)) {
      return res.status(400).json({
        success: false,
        message: "Invalid beneficiary address",
      });
    }

    // 6️⃣ Issue credits via blockchain
    const txHash = await issueCreditsOnChain(
      beneficiary,
      creditsToIssue,
      String(projectId),
      upload.metadata?.analysis_cid || ""
    );

    // 7️⃣ Save record in DB
    const [credit] = await db("credits")
      .insert({
        project_id: projectId,
        amount: creditsToIssue,
        tx_hash: txHash,
        created_at: new Date(),
        updated_at: new Date(),
      })
      .returning("*");

    return res.status(200).json({
      success: true,
      message: `Issued ${creditsToIssue} credits for project ID ${projectId}`,
      beneficiary,
      txHash,
      db_record: credit,
    });
  } catch (err) {
    console.error("Error in issueCredits:", err);
    return res.status(500).json({
      success: false,
      message: "Server error",
      error: err.message,
    });
  }
};
