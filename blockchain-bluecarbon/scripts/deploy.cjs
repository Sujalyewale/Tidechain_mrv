const { ethers, network } = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
  const [deployer] = await ethers.getSigners();

  console.log("🚀 Deploying contracts with the account:", deployer.address);
  console.log(
    "💰 Account balance:",
    (await ethers.provider.getBalance(deployer.address)).toString()
  );

  // ✅ Deploy CreditToken
  const CreditToken = await ethers.getContractFactory("CreditToken");
  const creditToken = await CreditToken.deploy(
    "Carbon Credit Token",
    "CCT",
    deployer.address
  );
  await creditToken.waitForDeployment();
  console.log("✅ CreditToken deployed to:", await creditToken.getAddress());

  // ✅ Deploy Registry
  const Registry = await ethers.getContractFactory("Registry");
  const registry = await Registry.deploy(
    deployer.address,
    creditToken.getAddress()
  );
  await registry.waitForDeployment();
  console.log("✅ Registry deployed to:", await registry.getAddress());

  // ✅ Grant MINTER_ROLE to Registry
  const MINTER_ROLE = await creditToken.MINTER_ROLE();
  await creditToken.grantRole(MINTER_ROLE, registry.getAddress());

  // ✅ Grant VERIFIER_ROLE to deployer (for local testing/demo)
  const VERIFIER_ROLE = await registry.VERIFIER_ROLE();
  await registry.grantRole(VERIFIER_ROLE, deployer.address);

  console.log("🔑 Roles granted: Registry can mint, deployer is verifier.");

  // ✅ Ensure frontend/src folder exists
  const frontendPath = path.join(__dirname, "../frontend/src");
  if (!fs.existsSync(frontendPath)) {
    fs.mkdirSync(frontendPath, { recursive: true });
    console.log("📂 Created missing folder:", frontendPath);
  }

  // ✅ Save contract addresses + ABI for frontend
  const contractsPath = path.join(frontendPath, "contracts.json");
  fs.writeFileSync(
    contractsPath,
    JSON.stringify(
      {
        network: network.name,
        CreditToken: {
          address: await creditToken.getAddress(),
          abi: require("../artifacts/contracts/CreditToken.sol/CreditToken.json")
            .abi,
        },
        Registry: {
          address: await registry.getAddress(),
          abi: require("../artifacts/contracts/Registry.sol/Registry.json").abi,
        },
      },
      null,
      2
    )
  );

  console.log(`📄 Contract data saved to: ${contractsPath}`);
}

main()
  .then(() => process.exit(0))
  .catch((error) => {
    console.error("❌ Deployment failed:", error);
    process.exit(1);
  });
