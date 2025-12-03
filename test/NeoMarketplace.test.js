const { expect } = require("chai");
const { ethers } = require("hardhat");

describe("NeoMarketplace", function () {
  let marketplace;
  let owner, seller, buyer;

  beforeEach(async function () {
    [owner, seller, buyer] = await ethers.getSigners();
    
    const Marketplace = await ethers.getContractFactory("NeoMarketplace");
    marketplace = await Marketplace.deploy();
    await marketplace.deployed();
  });

  describe("Deployment", function () {
    it("Should initialize with zero products", async function () {
      expect(await marketplace.getTotalProducts()).to.equal(0);
    });
  });

  describe("Product Management", function () {
    it("Should add a new product", async function () {
      await marketplace.connect(seller).addProduct(
        "iPhone 15",
        "Brand new iPhone",
        ethers.utils.parseEther("0.5")
      );

      const product = await marketplace.getProduct(1);
      expect(product.name).to.equal("iPhone 15");
      expect(product.seller).to.equal(seller.address);
    });

    it("Should get all products", async function () {
      await marketplace.connect(seller).addProduct("Product 1", "Desc 1", ethers.utils.parseEther("0.1"));
      await marketplace.connect(seller).addProduct("Product 2", "Desc 2", ethers.utils.parseEther("0.2"));
      
      const products = await marketplace.getAllProducts();
      expect(products.length).to.equal(2);
    });
  });

  describe("Deal Creation", function () {
    beforeEach(async function () {
      await marketplace.connect(seller).addProduct(
        "MacBook Pro",
        "2023 Model",
        ethers.utils.parseEther("1.0")
      );
    });

    it("Should create a deal", async function () {
      await marketplace.connect(buyer).createDeal(1, {
        value: ethers.utils.parseEther("1.0")
      });

      const deal = await marketplace.getDeal(1);
      expect(deal.buyer).to.equal(buyer.address);
      expect(deal.seller).to.equal(seller.address);
    });

    it("Should require sufficient payment", async function () {
      await expect(
        marketplace.connect(buyer).createDeal(1, {
          value: ethers.utils.parseEther("0.5")
        })
      ).to.be.revertedWith("Insufficient funds");
    });
  });

  describe("Funds Management", function () {
    beforeEach(async function () {
      await marketplace.connect(seller).addProduct(
        "Test Product",
        "Test",
        ethers.utils.parseEther("1.0")
      );
      
      await marketplace.connect(buyer).createDeal(1, {
        value: ethers.utils.parseEther("1.0")
      });
    });

    it("Should allow seller to approve deal", async function () {
      const sellerBalanceBefore = await ethers.provider.getBalance(seller.address);
      
      await marketplace.connect(seller).approveDeal(1);
      
      const deal = await marketplace.getDeal(1);
      expect(await marketplace.getDealStatus(1)).to.equal("Completed");
    });
  });
});