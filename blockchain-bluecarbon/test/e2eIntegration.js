import { expect } from "chai";
import hardhatPkg from "hardhat";
const { ethers, network } = hardhatPkg;

describe("Full E2E Integration Test", function () {
  let deployer, verifier1, verifier2, ngo;
  let CreditToken, creditToken, Registry, registry;

  const projectId = "ProjectE2E";
  const metadataCID = "QmE2EProjectMetadataCID";
  const evidenceCID = "QmE2EEvidenceCID";
  const metadataHash = ethers.keccak256(ethers.toUtf8Bytes("dummyEXIF")); // Fixed for ethers v6

  before(async () => {
    [deployer, verifier1, verifier2, ngo] = await ethers.getSigners();

    // Deploy CreditToken
    CreditToken = await ethers.getContractFactory("CreditToken");
    creditToken = await CreditToken.deploy("Carbon Credit Token", "CCT", deployer.address);

    // Wait for deployment (v6 uses 'deploymentTransaction.wait()' instead of waitForDeployment)
    await creditToken.deploymentTransaction().wait();

    // Deploy Registry
    Registry = await ethers.getContractFactory("Registry");
    registry = await Registry.deploy(deployer.address, creditToken.target || creditToken.address);
    await registry.deploymentTransaction().wait();

    // Grant MINTER_ROLE to Registry
    const MINTER_ROLE = await creditToken.MINTER_ROLE();
    await creditToken.grantRole(MINTER_ROLE, registry.target || registry.address);

    // Grant VERIFIER_ROLE
    const VERIFIER_ROLE = await registry.VERIFIER_ROLE();
    await registry.grantRole(VERIFIER_ROLE, verifier1.address);
    await registry.grantRole(VERIFIER_ROLE, verifier2.address);
  });

  it("Should register a project", async () => {
    await registry.registerProject(projectId, ngo.address, metadataCID);
    const project = await registry.getProject(projectId);
    expect(project.id).to.equal(projectId);
    expect(project.ngoAddress).to.equal(ngo.address);
  });

  it("Should submit evidence", async () => {
    await registry.connect(ngo).submitEvidence(projectId, evidenceCID, metadataHash);
    const count = await registry.getEvidenceCount(projectId);
    expect(count).to.equal(1);
  });

  it("Should approve evidence and issue credits", async () => {
    await registry.connect(verifier1).verifyEvidence(projectId, 0, true);
    await registry.connect(verifier2).verifyEvidence(projectId, 0, true);

    const evidenceCount = await registry.getEvidenceCount(projectId);
    expect(evidenceCount).to.equal(1);

    const totalSupply = await creditToken.totalSupply();
    expect(totalSupply).to.equal(100); // Matches your current hardcoded issueCredits amount
  });

  // Optional: Test credit retirement here if implemented
});
