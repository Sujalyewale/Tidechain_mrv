import { expect } from "chai";
import pkg from "hardhat";
const { ethers } = pkg;

describe("CreditToken", function () {
  let CreditToken;
  let creditToken;
  let owner;
  let minter;
  let user1;
  let user2;

  beforeEach(async function () {
    [owner, minter, user1, user2] = await ethers.getSigners();

    CreditToken = await ethers.getContractFactory("CreditToken");
    creditToken = await CreditToken.deploy("Carbon Credit Token", "CCT", owner.address);
    await creditToken.waitForDeployment();

    // Grant minter role
    const MINTER_ROLE = await creditToken.MINTER_ROLE();
    await creditToken.grantRole(MINTER_ROLE, minter.address);
  });

  describe("Deployment", function () {
    it("Should set the right name and symbol", async function () {
      expect(await creditToken.name()).to.equal("Carbon Credit Token");
      expect(await creditToken.symbol()).to.equal("CCT");
    });

    it("Should grant admin role to owner", async function () {
      const DEFAULT_ADMIN_ROLE = await creditToken.DEFAULT_ADMIN_ROLE();
      expect(await creditToken.hasRole(DEFAULT_ADMIN_ROLE, owner.address)).to.be.true;
    });
  });

  describe("Credit Issuance", function () {
    it("Should allow minter to issue credits", async function () {
      const amount = ethers.parseEther("100");
      const projectId = "PROJECT_001";
      const ipfsCID = "QmTest123";

      await expect(
        creditToken.connect(minter).issueCredits(user1.address, amount, projectId, ipfsCID)
      )
        .to.emit(creditToken, "CreditsIssued")
        .withArgs(user1.address, amount, projectId, ipfsCID);

      expect(await creditToken.balanceOf(user1.address)).to.equal(amount);
    });

    it("Should not allow non-minter to issue credits", async function () {
      const amount = ethers.parseEther("100");
      
      await expect(
        creditToken.connect(user1).issueCredits(user2.address, amount, "PROJECT_001", "QmTest123")
      ).to.be.reverted;
    });
  });

  describe("Credit Retirement", function () {
    beforeEach(async function () {
      const amount = ethers.parseEther("100");
      await creditToken.connect(minter).issueCredits(user1.address, amount, "PROJECT_001", "QmTest123");
    });

    it("Should allow users to retire their credits", async function () {
      const retireAmount = ethers.parseEther("50");
      const reasonCID = "QmRetire123";

      await expect(
        creditToken.connect(user1).retireCredits(retireAmount, reasonCID)
      )
        .to.emit(creditToken, "CreditsRetired")
        .withArgs(user1.address, retireAmount, reasonCID);

      expect(await creditToken.balanceOf(user1.address)).to.equal(ethers.parseEther("50"));
    });

    it("Should not allow retiring more credits than owned", async function () {
      const retireAmount = ethers.parseEther("150");
      
      await expect(
        creditToken.connect(user1).retireCredits(retireAmount, "QmRetire123")
      ).to.be.reverted;
    });
  });

  describe("Role Management", function () {
    it("Should allow admin to grant minter role", async function () {
      const MINTER_ROLE = await creditToken.MINTER_ROLE();
      
      await creditToken.grantRole(MINTER_ROLE, user1.address);
      expect(await creditToken.hasRole(MINTER_ROLE, user1.address)).to.be.true;
    });

    it("Should not allow non-admin to grant roles", async function () {
      const MINTER_ROLE = await creditToken.MINTER_ROLE();
      
      await expect(
        creditToken.connect(user1).grantRole(MINTER_ROLE, user2.address)
      ).to.be.reverted;
    });
  });
});
