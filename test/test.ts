import assert from "node:assert/strict";
import { describe, it } from "node:test";
import hre from "hardhat";

describe("PharmaSupplyChain", async function () {
  it("should create medicine", async function () {
    const [manufacturer] = await hre.ethers.getSigners();
    const Factory = await hre.ethers.getContractFactory("PharmaSupplyChain");
    const contract = await Factory.deploy();
    await contract.waitForDeployment();

    await contract.createMedicine("Panadol", "GSK");

    const med = await contract.verify(1);
    assert.equal(med.name, "Panadol");
    assert.equal(med.manufacturer, manufacturer.address);
  });
});
