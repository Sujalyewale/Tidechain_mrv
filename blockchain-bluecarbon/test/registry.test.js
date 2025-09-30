import { anyValue } from "@nomicfoundation/hardhat-chai-matchers/withArgs.js";
import { expect } from "chai";
import pkg from "hardhat";
const { ethers } = pkg;

describe("Registry", function () {
  let Registry, CreditTokenMock;
  let registry, creditToken;
  let owner, verifier1, verifier2, ngo, user1;

  beforeEach(async function () {
    [owner, verifier1, verifier2, ngo, user1] = await ethers.getSigners();

    // Deploy mock CreditToken
    const CreditTokenMockFactory = await ethers.getContractFactory(
      "CreditTokenMock"
    );
    creditToken = await CreditTokenMockFactory.deploy();
    await creditToken.waitForDeployment();

    // Deploy Registry with creditToken address
    Registry = await ethers.getContractFactory("Registry");
    registry = await Registry.deploy(owner.address, creditToken.target);
    await registry.waitForDeployment();

    // Grant verifier roles
    const VERIFIER_ROLE = await registry.VERIFIER_ROLE();
    await registry.grantRole(VERIFIER_ROLE, verifier1.address);
    await registry.grantRole(VERIFIER_ROLE, verifier2.address);
  });

  describe("Project Registration & Evidence", function () {
    it("Should register project and submit evidence", async function () {
      const projectId = "PROJECT_001";
      const metadataCID = "QmProjectMeta123";
      const evidenceCID = "QmEvidence123";

      await expect(
        registry.registerProject(projectId, ngo.address, metadataCID)
      )
        .to.emit(registry, "ProjectRegistered")
        .withArgs(projectId, ngo.address, metadataCID, anyValue);

      await expect(
        registry.connect(user1).submitEvidence(projectId, evidenceCID)
      )
        .to.emit(registry, "EvidenceSubmitted")
        .withArgs(projectId, evidenceCID, user1.address, anyValue);

      expect(await registry.getEvidenceCount(projectId)).to.equal(1);
    });
  });

  describe("Multisig Verification", function () {
    const projectId = "PROJECT_001";
    const evidenceCID = "QmEvidence123";

    beforeEach(async function () {
      await registry.registerProject(projectId, ngo.address, "QmProjectMeta123");
      await registry.connect(user1).submitEvidence(projectId, evidenceCID);
    });

    it("Should not issue credits after only 1 verifier approves", async function () {
      await expect(
        registry.connect(verifier1).verifyEvidence(projectId, 0, true)
      ).to.emit(registry, "VerificationRecorded");

      // Check that credits were NOT issued
      expect(await creditToken.lastIssuedProjectId()).to.equal("");
    });

    it("Should issue credits after 2 verifiers approve", async function () {
      // First verifier
      await registry.connect(verifier1).verifyEvidence(projectId, 0, true);

      // Second verifier triggers multisig
      await expect(
        registry.connect(verifier2).verifyEvidence(projectId, 0, true)
      ).to.emit(registry, "VerificationRecorded");

      // Credits should now be issued
      expect(await creditToken.lastIssuedProjectId()).to.equal(projectId);
      expect(await creditToken.lastIssuedCID()).to.equal(evidenceCID);
    });

    it("Should prevent double approval from same verifier", async function () {
      await registry.connect(verifier1).verifyEvidence(projectId, 0, true);

      await expect(
        registry.connect(verifier1).verifyEvidence(projectId, 0, true)
      ).to.be.revertedWith("Evidence already verified by this verifier");
    });
  });

  describe("Fraud Flagging", function () {
    it("Should allow verifier to flag fraud", async function () {
      const projectId = "PROJECT_001";
      const evidenceCID = "QmEvidence123";
      const reason = "EXIF mismatch";

      await expect(
        registry.connect(verifier1).flagFraud(projectId, evidenceCID, reason)
      ).to.emit(registry, "FraudFlagged")
        .withArgs(projectId, evidenceCID, reason, verifier1.address);
    });
  });
});
