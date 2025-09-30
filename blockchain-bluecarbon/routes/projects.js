const express = require("express");
const router = express.Router();
const multer = require("multer");
const upload = multer({ dest: "uploads/" }); // temp folder for uploads
const { submitEvidence, issueCredits, retireCredits } = require("../helpers/contractHelpers");

// Upload evidence
router.post("/uploadEvidence", upload.single("file"), async (req, res) => {
  try {
    const { projectId } = req.body;
    const fileCID = "QmMockCID123"; // Replace with real IPFS upload result
    const tx = await submitEvidence(projectId, fileCID);
    res.json({ success: true, txHash: tx.hash });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Approve & issue credits
router.post("/issueCredits", async (req, res) => {
  try {
    const { projectId, amount, to, CID } = req.body;
    const tx = await issueCredits(projectId, amount, to, CID);
    res.json({ success: true, txHash: tx.hash });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

// Retire credits
router.post("/retireCredits", async (req, res) => {
  try {
    const { amount, reasonCID } = req.body;
    const tx = await retireCredits(amount, reasonCID);
    res.json({ success: true, txHash: tx.hash });
  } catch (err) {
    console.error(err);
    res.status(500).json({ error: err.message });
  }
});

module.exports = router;
