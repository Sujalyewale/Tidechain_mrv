import { Registry, CreditToken } from "../contracts/contracts.js";

// Submit Evidence
export async function submitEvidence(projectId, CID) {
  const tx = await Registry.submitEvidence(projectId, CID);
  await tx.wait();
  console.log("Evidence submitted:", CID);
  return tx;
}

// Issue Credits
export async function issueCredits(projectId, amount, to, CID) {
  const tx = await CreditToken.issueCredits(projectId, amount, to, CID);
  await tx.wait();
  console.log(`Issued ${amount} credits to ${to}`);
  return tx;
}

// Retire Credits
export async function retireCredits(amount, reasonCID) {
  const tx = await CreditToken.retireCredits(amount, reasonCID);
  await tx.wait();
  console.log(`Retired ${amount} credits`);
  return tx;
}
