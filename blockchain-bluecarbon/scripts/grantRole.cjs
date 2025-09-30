const { ethers } = require("hardhat");

async function main() {
  // CreditToken deployed address
  const creditTokenAddress = "0xe7f1725E7734CE288F8367e1Bb143E90bb3F0512";

  // Replace with your backend wallet (must be a valid address from Hardhat accounts or MetaMask)
  const backendWallet = "0x70997970C51812dc3A010C7d01b50e0d17dc79C8";

  const CreditToken = await ethers.getContractAt("CreditToken", creditTokenAddress);

  const minterRole = await CreditToken.MINTER_ROLE();

  console.log("Granting MINTER_ROLE to:", backendWallet);

  const tx = await CreditToken.grantRole(minterRole, backendWallet);
  await tx.wait();

  console.log(`✅ Granted MINTER_ROLE to ${backendWallet}`);
}

main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
