// backend/src/utils/blockchain.js
import { ethers } from "ethers";
import dotenv from "dotenv";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Load .env
dotenv.config({ path: path.join(__dirname, "../../.env") });

console.log(
  "🔍 ENV CHECK:",
  process.env.RPC_URL,
  process.env.REGISTRY_ADDRESS,
  process.env.CREDIT_TOKEN_ADDRESS
);

// -------------------- Load ABIs --------------------
const registryPath = path.join(
  __dirname,
  "../../../blockchain-bluecarbon/artifacts/contracts/Registry.sol/Registry.json"
);
const creditTokenPath = path.join(
  __dirname,
  "../../../blockchain-bluecarbon/artifacts/contracts/CreditToken.sol/CreditToken.json"
);

const registryAbi = JSON.parse(fs.readFileSync(registryPath, "utf8")).abi;
const creditTokenAbi = JSON.parse(fs.readFileSync(creditTokenPath, "utf8")).abi;

// -------------------- Provider & Wallet --------------------
export const provider = new ethers.JsonRpcProvider(process.env.RPC_URL);
export const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);

// -------------------- Contracts --------------------
export const registryContract = new ethers.Contract(
  process.env.REGISTRY_ADDRESS,
  registryAbi,
  wallet
);
export const creditTokenContract = new ethers.Contract(
  process.env.CREDIT_TOKEN_ADDRESS,
  creditTokenAbi,
  wallet
);

console.log("✅ Contracts initialized successfully");

// -------------------- Blockchain Functions --------------------

// Submit evidence to Registry contract
export const submitEvidenceOnChain = async (projectId, ipfsCID) => {
  try {
    const metadataHash = ethers.keccak256(ethers.toUtf8Bytes(ipfsCID));
    const tx = await registryContract.submitEvidence(
      String(projectId),
      ipfsCID,
      metadataHash
    );
    const receipt = await tx.wait();
    return receipt.hash;
  } catch (err) {
    console.error("Blockchain submitEvidence error:", err);
    throw new Error(err.message || "submitEvidence failed");
  }
};

// ✅ Issue credits through Registry
export const issueCreditsOnChain = async (beneficiary, amount, projectId, ipfsCID) => {
  try {
    if (!ethers.isAddress(beneficiary)) {
      throw new Error(`Invalid Ethereum address: ${beneficiary}`);
    }

    // 1️⃣ Get how many evidences exist for this project
    const evidenceCount = await registryContract.getEvidenceCount(String(projectId));
    if (evidenceCount === 0n) {
      throw new Error("No evidence found for this project");
    }

    // 2️⃣ Latest evidence index (BigInt → Number conversion)
    const latestIndex = Number(evidenceCount - 1n);

    // 3️⃣ Approve evidence
    const tx = await registryContract.verifyEvidence(
      String(projectId),
      latestIndex,
      true
    );

    const receipt = await tx.wait();
    console.log(`✅ Credits issued on-chain | Tx: ${receipt.hash}`);
    return receipt.hash;
  } catch (err) {
    console.error("Blockchain issueCredits error:", err);
    throw new Error(err.message || "issueCredits failed");
  }
};

// ✅ Register project helper
export const registerProjectOnChain = async (projectId, ipfsCID) => {
  try {
    if (!registryContract.registerProject) {
      throw new Error("registerProject function not found in Registry ABI!");
    }
    const tx = await registryContract.registerProject(String(projectId), ipfsCID);
    const receipt = await tx.wait();
    return receipt.hash;
  } catch (err) {
    console.error("Blockchain registerProject error:", err);
    throw new Error(err.message || "registerProject failed");
  }
};
