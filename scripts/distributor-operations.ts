import "dotenv/config";
import hre from "hardhat";
import { ethers } from "ethers";

async function main() {
  const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  
  // Connect to Hardhat node
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  
  // Use account 1 (the distributor we added)
  const distributorSigner = await provider.getSigner(1);
  const distributorAddress = await distributorSigner.getAddress();
  console.log("Operating as distributor:", distributorAddress);

  // Get contract instance
  const artifact = await hre.artifacts.readArtifact("PharmaSupplyChain");
  const supplyChain = new ethers.Contract(contractAddress, artifact.abi, distributorSigner);

  // Check if medicine ID is provided via environment variable
  const medicineIdEnv = process.env.MEDICINE_ID;
  let medicineId: number | null = null;

  if (medicineIdEnv) {
    // Use provided medicine ID
    const providedId = parseInt(medicineIdEnv, 10);
    if (isNaN(providedId) || providedId < 1) {
      console.error(`❌ Error: Invalid medicine ID "${medicineIdEnv}". Must be a positive number.`);
      process.exit(1);
    }
    
    console.log(`\n=== Using Provided Medicine ID: ${providedId} ===`);
    try {
      const med = await supplyChain.verify(providedId);
      console.log(`Medicine: ${med.name} by ${med.manufacturerName}`);
      console.log(`Current State: ${med.state.toString()}`);
      
      // Verify this distributor is assigned to this medicine
      if (med.distributor.toLowerCase() !== distributorAddress.toLowerCase() && med.state >= 1n) {
        console.log("\n⚠ Warning: This medicine is not assigned to this distributor!");
        console.log(`   Medicine is assigned to: ${med.distributor}`);
        console.log(`   Your distributor address: ${distributorAddress}`);
        console.log("\n   If you want to process a different medicine, use:");
        console.log(`   $env:MEDICINE_ID=<id>; npx hardhat run scripts/distributor-operations.ts --network hardhat`);
        return;
      }
      
      // Check if medicine is in correct state
      if (med.state !== 1n && med.state !== 2n) {
        console.log(`\n⚠ Warning: Medicine is in state ${med.state.toString()}, not ready for distributor operations.`);
        console.log("   Expected state 1 (ShippedToDistributor) or 2 (ReceivedByDistributor)");
        return;
      }
      
      medicineId = providedId;
    } catch (e: any) {
      console.error(`❌ Error: Medicine with ID ${providedId} not found or error occurred:`, e.message);
      process.exit(1);
    }
  } else {
    // Auto-search for medicines that need distributor operations
    const nextId = await supplyChain.nextId();
    
    console.log("\n=== Searching for Medicines Needing Distributor Operations ===");
    for (let id = 1; id < nextId; id++) {
      try {
        const med = await supplyChain.verify(id);
        if (med.state === 1n || med.state === 2n) {
          // Check if this distributor is assigned
          if (med.distributor.toLowerCase() === distributorAddress.toLowerCase()) {
            medicineId = Number(id);
            console.log(`✓ Found medicine ID ${id} in state ${med.state.toString()} assigned to this distributor`);
            break;
          }
        }
      } catch (e) {
        // Medicine doesn't exist, skip
      }
    }

    if (!medicineId) {
      console.log("⚠ No medicines found that need distributor operations.");
      console.log("   Make sure a medicine has been shipped to distributor (state 1)");
      console.log("   or is ready to be shipped to pharmacy (state 2)");
      console.log("\n   To process a specific medicine, use:");
      console.log("   $env:MEDICINE_ID=<id>; npx hardhat run scripts/distributor-operations.ts --network hardhat");
      return;
    }
  }

  // Check current medicine state
  const currentMed = await supplyChain.verify(medicineId);
  console.log(`\n=== Processing Medicine ID: ${medicineId} ===`);
  console.log("State:", currentMed.state.toString(), "(0=Created, 1=ShippedToDistributor, 2=ReceivedByDistributor, 3=ShippedToPharmacy, 4=ReceivedByPharmacy, 5=SoldToCustomer)");
  console.log("Assigned distributor:", currentMed.distributor);
  console.log("Current signer:", distributorAddress);
  
  // Verify distributor address matches
  if (currentMed.distributor.toLowerCase() !== distributorAddress.toLowerCase() && currentMed.state >= 1n) {
    console.log("\n⚠ Warning: Distributor address mismatch!");
    console.log("This account may not be authorized for this medicine.");
  }

  // Step 1: Distributor receives the medicine (only if state is ShippedToDistributor = 1)
  if (currentMed.state === 1n) {
    console.log("\n=== Distributor Receiving Medicine ===");
    const tx1 = await supplyChain.receiveByDistributor(medicineId);
    await tx1.wait();
    console.log("✓ Medicine received by distributor");
    
    const medAfterReceive = await supplyChain.verify(medicineId);
    console.log("Medicine state:", medAfterReceive.state, "(ReceivedByDistributor = 2)");
  } else if (currentMed.state === 2n) {
    console.log("\n=== Medicine Already Received by Distributor ===");
    console.log("Skipping receive step, medicine is already in state 2");
  } else {
    console.log("\n⚠ Warning: Medicine is in unexpected state:", currentMed.state.toString());
    console.log("Expected state 1 (ShippedToDistributor) or 2 (ReceivedByDistributor)");
  }

  // Step 2: Add a pharmacy (needs to be done by manufacturer first)
  // For now, we'll use account 2 as pharmacy
  console.log("\n=== Note: Pharmacy needs to be added by manufacturer ===");
  console.log("Switching to manufacturer account to add pharmacy...");
  
  const manufacturerSigner = await provider.getSigner(0);
  const manufacturerContract = new ethers.Contract(contractAddress, artifact.abi, manufacturerSigner);
  const pharmacySigner = await provider.getSigner(2);
  const pharmacyAddress = await pharmacySigner.getAddress();
  
  const tx2 = await manufacturerContract.addPharmacy(pharmacyAddress);
  await tx2.wait();
  console.log("✓ Pharmacy added:", pharmacyAddress);

  // Step 3: Distributor ships to pharmacy (requires state 2: ReceivedByDistributor)
  const medBeforeShip = await supplyChain.verify(medicineId);
  if (medBeforeShip.state === 2n) {
    console.log("\n=== Distributor Shipping to Pharmacy ===");
    const tx3 = await supplyChain.shipToPharmacy(medicineId, pharmacyAddress);
    await tx3.wait();
    console.log("✓ Medicine shipped to pharmacy");
    
    const medAfterShip = await supplyChain.verify(medicineId);
    console.log("Medicine state:", medAfterShip.state.toString(), "(ShippedToPharmacy = 3)");
  } else {
    console.log("\n⚠ Cannot ship to pharmacy. Medicine must be in state 2 (ReceivedByDistributor)");
    console.log("Current state:", medBeforeShip.state.toString());
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

