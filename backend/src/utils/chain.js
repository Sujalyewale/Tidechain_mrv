import { ethers } from "ethers";
import dotenv from "dotenv";
dotenv.config();


const RPC_URL = process.env.RPC_URL || "http://127.0.0.1:8545";
const provider = new ethers.JsonRpcProvider(RPC_URL);
const wallet = new ethers.Wallet(process.env.PRIVATE_KEY, provider);
console.log("Private Key:", process.env.PRIVATE_KEY);


// Minimal ABI definitions
const registryAbi = [
  {
    inputs: [
      { internalType: "string", name: "projectId", type: "string" },
      { internalType: "string", name: "evidenceCID", type: "string" }
    ],
    name: "submitEvidence",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  }
];

const creditTokenAbi = [
  {
    inputs: [
      { internalType: "address", name: "to", type: "address" },
      { internalType: "uint256", name: "amount", type: "uint256" },
      { internalType: "string", name: "projectId", type: "string" },
      { internalType: "string", name: "ipfsCID", type: "string" }
    ],
    name: "issueCredits",
    outputs: [],
    stateMutability: "nonpayable",
    type: "function"
  }
];

function getRegistry() {
  if (!process.env.REGISTRY_ADDRESS) throw new Error("REGISTRY_ADDRESS missing");
  return new ethers.Contract(process.env.REGISTRY_ADDRESS, registryAbi, wallet);
}

function getCreditToken() {
  if (!process.env.CREDIT_TOKEN_ADDRESS) throw new Error("CREDIT_TOKEN_ADDRESS missing");
  return new ethers.Contract(process.env.CREDIT_TOKEN_ADDRESS, creditTokenAbi, wallet);
}

export async function submitEvidenceOnChain(projectId, evidenceCid) {
  const registry = getRegistry();
  const tx = await registry.submitEvidence(projectId, evidenceCid);
  const receipt = await tx.wait();
  return receipt.transactionHash;
}

export async function issueCreditsOnChain(to, amount, projectId, ipfsCID) {
  const credit = getCreditToken();
  const tx = await credit.issueCredits(to, amount, projectId, ipfsCID);
  const receipt = await tx.wait();
  return receipt.transactionHash;
}
  