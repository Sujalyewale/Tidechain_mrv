import { registryContract, creditTokenContract, provider } from "./utils/blockchain.js";

async function testConnection() {
  try {
    // Check provider connection
    const blockNumber = await provider.getBlockNumber();
    console.log("✅ Provider connected. Current block number:", blockNumber);

    // Use addresses directly from the contract object
    console.log("✅ Registry contract address:", registryContract.target || registryContract.address || "Check deployment");
    console.log("✅ CreditToken contract address:", creditTokenContract.target || creditTokenContract.address || "Check deployment");

    // Optional: Call a simple read function from Registry (if exists)
    if (registryContract.owner) {
      const owner = await registryContract.owner();
      console.log("✅ Registry owner:", owner);
    }

    console.log("🎉 Blockchain connection test passed!");
  } catch (err) {
    console.error("❌ Blockchain connection test failed:", err);
  }
}

testConnection();
