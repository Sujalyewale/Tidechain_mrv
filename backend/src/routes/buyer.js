// src/routes/buyer.js
import express from "express";
import { retireCredits, transferCredits } from "../controllers/buyerController.js";
import { getBalance } from "../controllers/buyerController.js";

const router = express.Router();

router.post("/retire", retireCredits);
router.post("/transfer", transferCredits);
router.get("/balance/:address", getBalance);

export default router;
