// helpers.cjs
const { ethers } = require("hardhat");

/**
 * Helper functions for interacting with the carbon credit contracts
 */

/**
 * Get contract instances
 */
async function getContracts(registryAddress, creditTokenAddress) {
  const Registry = await ethers.getContractFactory("Registry");
  const CreditToken = await ethers.getContractFactory("CreditToken");
  
  const registry = Registry.attach(registryAddress);
  const creditToken = CreditToken.attach(creditTokenAddress);
  
  return { registry, creditToken };
}

/**
 * Issue carbon credits to an address
 */
async function issueCredits(creditTokenAddress, projectId, amount, to, cid) {
  const CreditToken = await ethers.getContractFactory("CreditToken");
  const creditToken = CreditToken.attach(creditTokenAddress);
  
  const amountWei = ethers.parseEther(amount.toString());
  const tx = await creditToken.issueCredits(to, amountWei, projectId, cid);
  
  console.log(`Issuing ${amount} credits to ${to} for project ${projectId}`);
  console.log(`Transaction hash: ${tx.hash}`);
  
  const receipt = await tx.wait();
  console.log(`Credits issued successfully. Gas used: ${receipt.gasUsed}`);
  
  return receipt;
}

/**
 * Retire carbon credits
 */
async function retireCredits(creditTokenAddress, amount, reasonCID, signer) {
  const CreditToken = await ethers.getContractFactory("CreditToken");
  const creditToken = CreditToken.attach(creditTokenAddress);
  
  const amountWei = ethers.parseEther(amount.toString());
  const tx = await creditToken.connect(signer).retireCredits(amountWei, reasonCID);
  
  console.log(`Retiring ${amount} credits with reason CID: ${reasonCID}`);
  console.log(`Transaction hash: ${tx.hash}`);
  
  const receipt = await tx.wait();
  console.log(`Credits retired successfully. Gas used: ${receipt.gasUsed}`);
  
  return receipt;
}

/**
 * Submit evidence for a project
 */
async function submitEvidence(registryAddress, projectId, evidenceCID, signer) {
  const Registry = await ethers.getContractFactory("Registry");
  const registry = Registry.attach(registryAddress);
  
  const tx = await registry.connect(signer).submitEvidence(projectId, evidenceCID);
  
  console.log(`Submitting evidence for project ${projectId}`);
  console.log(`Evidence CID: ${evidenceCID}`);
  console.log(`Transaction hash: ${tx.hash}`);
  
  const receipt = await tx.wait();
  console.log(`Evidence submitted successfully. Gas used: ${receipt.gasUsed}`);
  
  return receipt;
}

/**
 * Register a new project
 */
async function registerProject(registryAddress, projectId, ngoAddress, metadataCID) {
  const Registry = await ethers.getContractFactory("Registry");
  const registry = Registry.attach(registryAddress);
  
  const tx = await registry.registerProject(projectId, ngoAddress, metadataCID);
  
  console.log(`Registering project ${projectId} for NGO ${ngoAddress}`);
  console.log(`Metadata CID: ${metadataCID}`);
  console.log(`Transaction hash: ${tx.hash}`);
  
  const receipt = await tx.wait();
  console.log(`Project registered successfully. Gas used: ${receipt.gasUsed}`);
  
  return receipt;
}

/**
 * Verify evidence
 */
async function verifyEvidence(registryAddress, projectId, evidenceIndex, approved, signer) {
  const Registry = await ethers.getContractFactory("Registry");
  const registry = Registry.attach(registryAddress);
  
  const tx = await registry.connect(signer).verifyEvidence(projectId, evidenceIndex, approved);
  
  console.log(`Verifying evidence for project ${projectId}, index ${evidenceIndex}`);
  console.log(`Approved: ${approved}`);
  console.log(`Transaction hash: ${tx.hash}`);
  
  const receipt = await tx.wait();
  console.log(`Evidence verified successfully. Gas used: ${receipt.gasUsed}`);
  
  return receipt;
}

/**
 * Get project information
 */
async function getProjectInfo(registryAddress, projectId) {
  const Registry = await ethers.getContractFactory("Registry");
  const registry = Registry.attach(registryAddress);
  
  const project = await registry.getProject(projectId);
  const evidenceCount = await registry.getEvidenceCount(projectId);
  
  console.log(`Project ${projectId}:`);
  console.log(`NGO Address: ${project.ngoAddress}`);
  console.log(`Metadata CID: ${project.metadataCID}`);
  console.log(`Registered At: ${new Date(Number(project.registeredAt) * 1000)}`);
  console.log(`Evidence Count: ${evidenceCount}`);
  
  return { project, evidenceCount };
}

// Export all functions
module.exports = {
  getContracts,
  issueCredits,
  retireCredits,
  submitEvidence,
  registerProject,
  verifyEvidence,
  getProjectInfo
};
