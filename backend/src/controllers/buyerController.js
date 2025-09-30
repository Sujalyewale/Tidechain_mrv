// src/controllers/buyerController.js
import db from "../config/db.js";
import { creditTokenContract, wallet } from "../utils/blockchain.js";
import { ethers } from "ethers";

// 🟢 Retire Credits
export const retireCredits = async (req, res) => {
  try {
    const { creditId, reasonCID } = req.body;

    if (!creditId) {
      return res.status(400).json({ success: false, message: "creditId is required" });
    }

    const credit = await db("credits").where({ id: creditId }).first();
    if (!credit) return res.status(404).json({ success: false, message: "Credit not found" });
    if (credit.retired) return res.status(400).json({ success: false, message: "Credit already retired" });

    // ERC20 decimals adjust
    const amountWei = ethers.parseUnits(credit.amount.toString(), 18);

    const tx = await creditTokenContract.connect(wallet).retireCredits(ethers.parseUnits(credit.amount.toString(), 18), reasonCID || "");
    const receipt = await tx.wait();

    await db("credits").where({ id: creditId }).update({
      retired: true,
      retired_at: new Date(),
      tx_hash: receipt.hash,
    });

    return res.status(200).json({
      success: true,
      message: `Retired ${credit.amount} credits for creditId ${creditId}`,
      txHash: receipt.hash,
    });
  } catch (err) {
    console.error("Error in retireCredits:", err);
    return res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
};

// 🔵 Transfer Credits
export const transferCredits = async (req, res) => {
  try {
    const { from, to, amount } = req.body;
    if (!to || !amount) return res.status(400).json({ success: false, message: "to and amount are required" });

    const amountWei = ethers.parseUnits(amount.toString(), 18);

    const tx = await creditTokenContract.connect(wallet).transfer(to, amountWei);
    const receipt = await tx.wait();

    await db("transfers").insert({
      from: from || wallet.address,
      to,
      amount,
      tx_hash: receipt.hash,
      created_at: new Date(),
    });

    return res.status(200).json({
      success: true,
      message: `Transferred ${amount} credits to ${to}`,
      txHash: receipt.hash,
    });
  } catch (err) {
    console.error("Error in transferCredits:", err);
    return res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
};
// 🟢 Check Balance
export const getBalance = async (req, res) => {
  try {
    const { address } = req.params;
    if (!address) {
      return res.status(400).json({ success: false, message: "Address is required" });
    }

    const balance = await creditTokenContract.balanceOf(address);
    return res.status(200).json({
      success: true,
      address,
      balance: balance.toString()
    });
  } catch (err) {
    console.error("Error in getBalance:", err);
    return res.status(500).json({ success: false, message: "Server error", error: err.message });
  }
};
