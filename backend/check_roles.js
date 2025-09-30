// Script to check roles and permissions in the Registry contract
import { ethers } from 'ethers';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import dotenv from 'dotenv';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

async function checkRoles() {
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
    
    console.log("🔍 Checking contract roles and permissions...");
    console.log("Registry Address:", process.env.REGISTRY_ADDRESS);
    console.log("Wallet Address:", wallet.address);
    
    // Check available roles
    console.log("\n📋 Available roles:");
    try {
      const defaultAdminRole = await registryContract.DEFAULT_ADMIN_ROLE();
      console.log("DEFAULT_ADMIN_ROLE:", defaultAdminRole);
      
      const verifierRole = await registryContract.VERIFIER_ROLE();
      console.log("VERIFIER_ROLE:", verifierRole);
    } catch (error) {
      console.log("Could not get roles:", error.message);
    }
    
    // Check what roles our wallet has
    console.log("\n🔐 Checking wallet permissions:");
    try {
      const defaultAdminRole = await registryContract.DEFAULT_ADMIN_ROLE();
      const hasAdminRole = await registryContract.hasRole(defaultAdminRole, wallet.address);
      console.log("Has DEFAULT_ADMIN_ROLE:", hasAdminRole);
      
      const verifierRole = await registryContract.VERIFIER_ROLE();
      const hasVerifierRole = await registryContract.hasRole(verifierRole, wallet.address);
      console.log("Has VERIFIER_ROLE:", hasVerifierRole);
    } catch (error) {
      console.log("Could not check roles:", error.message);
    }
    
    // Check if there are other role constants
    console.log("\n🔍 Looking for NGO role...");
    try {
      // Try to call a method that might reveal the NGO role
      const ngoRoleHash = ethers.keccak256(ethers.toUtf8Bytes("NGO"));
      console.log("NGO role hash:", ngoRoleHash);
      
      const hasNgoRole = await registryContract.hasRole(ngoRoleHash, wallet.address);
      console.log("Has NGO role:", hasNgoRole);
    } catch (error) {
      console.log("Could not check NGO role:", error.message);
    }
    
    // Check who has admin role (to grant permissions)
    console.log("\n👑 Checking admin addresses:");
    try {
      const defaultAdminRole = await registryContract.DEFAULT_ADMIN_ROLE();
      // Get role admin
      const roleAdmin = await registryContract.getRoleAdmin(defaultAdminRole);
      console.log("Role admin:", roleAdmin);
    } catch (error) {
      console.log("Could not get role admin:", error.message);
    }
    
  } catch (error) {
    console.error("❌ Error:", error.message);
  }
}

checkRoles();



