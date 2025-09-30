const { ethers } = require("hardhat");
const {
  registerProject,
  submitEvidence,
  verifyEvidence,
  issueCredits,
  retireCredits,
  getContracts
} = require("./helpers.cjs");

async function main() {
  const [deployer, ngo, verifier, user] = await ethers.getSigners();

  // ✅ Use lowercase addresses to avoid checksum errors
  const registryAddress = "0x9a676e781a523b5d0c0e43731313a708cb607508".toLowerCase();
  const creditTokenAddress = "0x0b306bf915c4d645ff596e518faf3f9669b97016".toLowerCase();

  // Attach contracts
  const { registry, creditToken } = await getContracts(registryAddress, creditTokenAddress);

  // Grant verifier and minter roles (if not already granted)
  const VERIFIER_ROLE = await registry.VERIFIER_ROLE();
  const MINTER_ROLE = await creditToken.MINTER_ROLE();

  await registry.grantRole(VERIFIER_ROLE, verifier.address);
  await creditToken.grantRole(MINTER_ROLE, deployer.address);

  // Generate a unique project ID using timestamp + random number
  const projectId = `Project_${Date.now()}_${Math.floor(Math.random() * 1000)}`;

  console.log(`🚀 Running test flow for project: ${projectId}`);

  // 1️⃣ Register a project
  await registerProject(registryAddress, projectId, ngo.address, "QmMetadataCID");

  // 2️⃣ Submit evidence
  await submitEvidence(registryAddress, projectId, "QmEvidenceCID1", ngo);

  // 3️⃣ Verify evidence
  await verifyEvidence(registryAddress, projectId, 0, true, verifier);

  // 4️⃣ Issue credits
  await issueCredits(creditTokenAddress, projectId, "100", user.address, "QmEvidenceCID1");

  // 5️⃣ Retire credits
  await retireCredits(creditTokenAddress, "50", "QmRetireReasonCID", user);

  console.log("✅ Test flow completed successfully!");
}

main().catch((error) => {
  console.error("❌ Error in test flow:", error);
  process.exit(1);
});
