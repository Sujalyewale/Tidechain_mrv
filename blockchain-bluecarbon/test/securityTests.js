// test/securityTests.js
import chai from "chai";
import hardhat from "hardhat";

const { expect } = chai;
const { ethers } = hardhat;

describe("Security Tests for Registry and CreditToken", function () {
  let deployer, verifier1, verifier2, ngo, attacker;
  let CreditToken, creditToken, Registry, registry;

  const projectId = "ProjectSEC";
  const metadataCID = "QmSECProjectMetadataCID";
  const evidenceCID = "QmSECEvidenceCID";

  before(async () => {
    [deployer, verifier1, verifier2, ngo, attacker] = await ethers.getSigners();

    CreditToken = await ethers.getContractFactory("CreditToken");
    creditToken = await CreditToken.deploy("Carbon Credit Token", "CCT", deployer.address);
    await creditToken.waitForDeployment?.();

    Registry = await ethers.getContractFactory("Registry");
    registry = await Registry.deploy(deployer.address, creditToken.target || creditToken.address);
    await registry.waitForDeployment?.();

    const MINTER_ROLE = await creditToken.MINTER_ROLE();
    await creditToken.grantRole(MINTER_ROLE, registry.target || registry.address);

    const VERIFIER_ROLE = await registry.VERIFIER_ROLE();
    await registry.grantRole(VERIFIER_ROLE, verifier1.address);
    await registry.grantRole(VERIFIER_ROLE, verifier2.address);

    await registry.registerProject(projectId, ngo.address, metadataCID);
  });

  it("Prevents project registration by non-owner", async () => {
    await expect(
      registry.connect(attacker).registerProject("FakeProject", ngo.address, "QmFake")
    ).to.be.reverted;
  });

  it("Prevents evidence submission by non-NGO", async () => {
    await expect(
      registry.connect(attacker).submitEvidence(projectId, evidenceCID, ethers.keccak256(ethers.toUtf8Bytes("dummy")))
    ).to.be.reverted;
  });

  it("Prevents verification by unauthorized account", async () => {
    await expect(
      registry.connect(attacker).verifyEvidence(projectId, 0, true)
    ).to.be.reverted;
  });

  it("Prevents duplicate evidence submission", async () => {
    await registry.connect(ngo).submitEvidence(projectId, evidenceCID, ethers.keccak256(ethers.toUtf8Bytes("dummy")));

    await expect(
      registry.connect(ngo).submitEvidence(projectId, evidenceCID, ethers.keccak256(ethers.toUtf8Bytes("dummy")))
    ).to.be.reverted;
  });

  it("Prevents credit issuance by non-verifiers", async () => {
    await expect(
      registry.connect(attacker).verifyEvidence(projectId, 0, true)
    ).to.be.reverted;
  });
});
