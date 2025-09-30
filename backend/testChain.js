// testChain.js
import dotenv from "dotenv";
dotenv.config();

import { ethers } from "ethers";
import { registryContract } from "./src/utils/blockchain.js";

async function testChain() {
  try {
    // Replace with actual deployed contract function
    const tx = await registryContract.registerProject("1", "QmTest");
    await tx.wait();
    console.log("✅ Blockchain call success:", tx.hash);
  } catch (err) {
    console.error("❌ Blockchain failed:", err);
  }
}

testChain();
