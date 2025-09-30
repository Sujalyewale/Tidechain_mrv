import { provider, registryContract, creditTokenContract, wallet } from "./utils/blockchain.js";

const run = async () => {
  const network = await provider.getNetwork();
  console.log("Connected to chainId:", network.chainId);

  console.log("Using signer:", wallet.address);

  // Example: check token total supply
  const totalSupply = await creditTokenContract.totalSupply();
  console.log("CreditToken total supply:", totalSupply.toString());

  // Example: if Registry has 'owner()' or similar
  if (registryContract.owner) {
    console.log("Registry owner:", await registryContract.owner());
  }
};

run().catch(console.error);
