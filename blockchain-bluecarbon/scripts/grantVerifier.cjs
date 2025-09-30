const { ethers } = require("hardhat");

async function main() {
  const registryAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3"; // deployed Registry
  const verifier = "0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC"; // the signer you want

  const Registry = await ethers.getContractAt("Registry", registryAddress);
  const verifierRole = await Registry.VERIFIER_ROLE();

  console.log("Granting VERIFIER_ROLE to:", verifier);
  const tx = await Registry.grantRole(verifierRole, verifier);
  await tx.wait();
  console.log(`✅ Granted VERIFIER_ROLE to ${verifier}`);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
