import "dotenv/config";
import hre from "hardhat";
import { ethers } from "ethers";
import readline from "readline";

// Helper function to prompt user for input
function askQuestion(query: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });

  return new Promise((resolve) => {
    rl.question(query, (answer) => {
      rl.close();
      resolve(answer.trim());
    });
  });
}

async function main() {
  // Note: Make sure Hardhat node is running: npx hardhat node
  const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

  // Connect to Hardhat node
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  const signer = await provider.getSigner(0);
  const signerAddress = await signer.getAddress();
  console.log("Connected with account:", signerAddress);

  // Get contract artifact and create contract instance
  const artifact = await hre.artifacts.readArtifact("PharmaSupplyChain");
  const supplyChain = new ethers.Contract(contractAddress, artifact.abi, signer);

  // Check next ID to create a new medicine
  const nextId = await supplyChain.nextId();
  console.log("\n=== Checking Next ID ===");
  console.log("Next medicine ID will be:", nextId.toString());

  // Prompt user for medicine details
  console.log("\n=== Medicine Information ===");
  const medicineName = await askQuestion("Enter medicine name (e.g., Paracetamol, Aspirin): ");
  if (!medicineName) {
    console.error("❌ Error: Medicine name cannot be empty!");
    process.exit(1);
  }

  const manufacturerName = await askQuestion("Enter manufacturer name (e.g., GSK, Pfizer): ");
  if (!manufacturerName) {
    console.error("❌ Error: Manufacturer name cannot be empty!");
    process.exit(1);
  }

  // Example 1: Create a medicine (requires manufacturer role)
  console.log("\n=== Creating Medicine ===");
  console.log(`Creating: ${medicineName} by ${manufacturerName}`);
  const tx1 = await supplyChain.createMedicine(medicineName, manufacturerName);
  await tx1.wait();
  const newMedicineId = nextId.toString();
  console.log("✓ Medicine created successfully! ID:", newMedicineId);
  
  // Example 2: Verify the newly created medicine
  console.log("\n=== Verifying New Medicine ===");
  const med = await supplyChain.verify(newMedicineId);
  console.log("Medicine details:", {
    id: med.id.toString(),
    name: med.name,
    manufacturer: med.manufacturerName,
    manufacturerAddress: med.manufacturer,
    state: med.state.toString()
  });

  // Example 3: Add a distributor (requires manufacturer role)
  console.log("\n=== Adding Distributor ===");
  const distributorSigner = await provider.getSigner(1);
  const distributorAddress = await distributorSigner.getAddress();
  
  // Check if distributor is already added
  const isDistributor = await supplyChain.isDistributor(distributorAddress);
  if (!isDistributor) {
    const tx2 = await supplyChain.addDistributor(distributorAddress);
    await tx2.wait();
    console.log("✓ Distributor added:", distributorAddress);
  } else {
    console.log("✓ Distributor already registered:", distributorAddress);
  }

  // Example 4: Ship medicine to distributor (only if in Created state)
  console.log("\n=== Shipping to Distributor ===");
  const currentMed = await supplyChain.verify(newMedicineId);
  if (currentMed.state === 0n) {
    const tx3 = await supplyChain.shipToDistributor(newMedicineId, distributorAddress);
    await tx3.wait();
    console.log("✓ Medicine shipped to distributor");
    
    // Verify state changed
    const medAfterShip = await supplyChain.verify(newMedicineId);
    console.log("Medicine state after shipping:", medAfterShip.state.toString(), "(ShippedToDistributor = 1)");
  } else {
    console.log("⚠ Medicine is not in Created state. Current state:", currentMed.state.toString());
    console.log("   Cannot ship to distributor. Medicine must be in state 0 (Created)");
  }

  console.log("\n=== Interaction Complete ===");
  console.log(`\nMedicine ID ${newMedicineId} (${medicineName}) has been created and shipped to distributor.`);
  console.log("\nTo continue the supply chain:");
  console.log(`1. Run: npx hardhat run scripts/distributor-operations.ts --network hardhat`);
  console.log(`2. Then run: npx hardhat run scripts/pharmacy-operations.ts --network hardhat`);
  console.log(`\nTo check traceability of this medicine:`);
  console.log(`   $env:MEDICINE_ID=${newMedicineId}; npx hardhat run scripts/check-traceability.ts --network hardhat`);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
