import dotenv from "dotenv";
dotenv.config();

import hardhatPkg from "hardhat";
const { ethers } = hardhatPkg;

async function main() {
  const [deployer, verifier1, verifier2] = await ethers.getSigners();

  console.log("\n--- Deploying Contracts ---");

  // Deploy CreditToken
  const CreditToken = await ethers.getContractFactory("CreditToken");
  const creditToken = await CreditToken.deploy("Carbon Credit", "CC", deployer.address);
  await creditToken.waitForDeployment?.();
  console.log("CreditToken deployed to:", creditToken.target || creditToken.address);

  // Deploy Registry
  const Registry = await ethers.getContractFactory("Registry");
  const registry = await Registry.deploy(deployer.address, creditToken.target || creditToken.address);
  await registry.waitForDeployment?.();
  console.log("Registry deployed to:", registry.target || registry.address);

  // Grant MINTER_ROLE to Registry in CreditToken
  const MINTER_ROLE = await creditToken.MINTER_ROLE();
  await creditToken.grantRole(MINTER_ROLE, registry.target || registry.address);
  console.log("Registry granted MINTER_ROLE in CreditToken.");

  // Register project
  const projectId = "Project1";
  const metadataCID = "QmSampleMetadataCID";
  await registry.registerProject(projectId, deployer.address, metadataCID);
  console.log("Project registered:", projectId);

  // Submit evidence with metadata hash
  const evidenceCID = "QmSampleEvidenceCID";
  const metadataHash = ethers.keccak256(ethers.toUtf8Bytes("sample EXIF/metadata"));
  const tx = await registry.submitEvidence(projectId, evidenceCID, metadataHash);
  await tx.wait();
  console.log("Evidence submitted:", evidenceCID);

  // Grant VERIFIER_ROLE
  const VERIFIER_ROLE = await registry.VERIFIER_ROLE();
  await registry.grantRole(VERIFIER_ROLE, verifier1.address);
  await registry.grantRole(VERIFIER_ROLE, verifier2.address);
  console.log("Verifier roles granted.");

  // Verify evidence
  const tx1 = await registry.connect(verifier1).verifyEvidence(projectId, 0, true);
  await tx1.wait();
  const tx2 = await registry.connect(verifier2).verifyEvidence(projectId, 0, true);
  await tx2.wait();
  console.log("Evidence verified by 2 verifiers.");

  // Final state
  const evidenceCount = await registry.getEvidenceCount(projectId);
  const totalSupply = await creditToken.totalSupply();
  console.log("\n--- Final State ---");
  console.log("Evidence count:", evidenceCount.toString());
  console.log("CreditToken total supply:", totalSupply.toString());
}

main()
  .then(() => process.exit(0))
  .catch(err => {
    console.error(err);
    process.exit(1);
  });
