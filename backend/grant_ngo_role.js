// Script to grant NGO role to our wallet
import { ethers } from 'ethers';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function grantNgoRole() {
  try {
    // Load Registry ABI
    const registryPath = path.resolve(__dirname, "../blockChain/artifacts/contracts/Registry.sol/Registry.json");
    const RegistryJSON = JSON.parse(fs.readFileSync(registryPath, "utf8"));
    
    // Initialize provider and signer
    const provider = new ethers.JsonRpcProvider(process.env.RPC_URL || "http://127.0.0.1:8545");
    const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
    
    // Initialize contract
    const registryContract = new ethers.Contract(
      process.env.REGISTRY_ADDRESS,
      RegistryJSON.abi,
      wallet
    );
    
    console.log("🔧 Granting NGO role...");
    console.log("Registry Address:", process.env.REGISTRY_ADDRESS);
    console.log("Wallet Address:", wallet.address);
    
    // Calculate NGO role hash
    const ngoRoleHash = ethers.keccak256(ethers.toUtf8Bytes("NGO"));
    console.log("NGO role hash:", ngoRoleHash);
    
    // Check current role status
    const hasNgoRole = await registryContract.hasRole(ngoRoleHash, wallet.address);
    console.log("Currently has NGO role:", hasNgoRole);
    
    if (hasNgoRole) {
      console.log("✅ Already has NGO role!");
      return;
    }
    
    // Grant NGO role to ourselves
    console.log("\n🚀 Granting NGO role...");
    const tx = await registryContract.grantRole(ngoRoleHash, wallet.address);
    console.log("Transaction hash:", tx.hash);
    
    // Wait for confirmation
    console.log("⏳ Waiting for transaction confirmation...");
    const receipt = await tx.wait();
    console.log("✅ Transaction confirmed!");
    console.log("Block number:", receipt.blockNumber);
    console.log("Gas used:", receipt.gasUsed.toString());
    
    // Verify role was granted
    const nowHasNgoRole = await registryContract.hasRole(ngoRoleHash, wallet.address);
    console.log(`\n✅ NGO role verification: ${nowHasNgoRole}`);
    
    if (nowHasNgoRole) {
      console.log("🎉 Successfully granted NGO role! You can now submit evidence.");
    } else {
      console.log("❌ Failed to grant NGO role.");
    }
    
  } catch (error) {
    console.error("❌ Error:", error.message);
    if (error.transaction) {
      console.error("Transaction details:", error.transaction);
    }
  }
}

grantNgoRole();



