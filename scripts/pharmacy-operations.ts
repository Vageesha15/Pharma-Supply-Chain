import "dotenv/config";
import hre from "hardhat";
import { ethers } from "ethers";

async function main() {
  const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  
  // Connect to Hardhat node
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  
  // Use account 2 (the pharmacy)
  const pharmacySigner = await provider.getSigner(2);
  const pharmacyAddress = await pharmacySigner.getAddress();
  console.log("Operating as pharmacy:", pharmacyAddress);

  // Get contract instance
  const artifact = await hre.artifacts.readArtifact("PharmaSupplyChain");
  const supplyChain = new ethers.Contract(contractAddress, artifact.abi, pharmacySigner);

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
      
      // Verify this pharmacy is assigned to this medicine
      if (med.pharmacy.toLowerCase() !== pharmacyAddress.toLowerCase() && med.state >= 3n) {
        console.log("\n⚠ Warning: This medicine is not assigned to this pharmacy!");
        console.log(`   Medicine is assigned to: ${med.pharmacy}`);
        console.log(`   Your pharmacy address: ${pharmacyAddress}`);
        console.log("\n   If you want to process a different medicine, use:");
        console.log(`   $env:MEDICINE_ID=<id>; npx hardhat run scripts/pharmacy-operations.ts --network hardhat`);
        return;
      }
      
      // Check if medicine is in correct state
      if (med.state !== 3n && med.state !== 4n) {
        console.log(`\n⚠ Warning: Medicine is in state ${med.state.toString()}, not ready for pharmacy operations.`);
        console.log("   Expected state 3 (ShippedToPharmacy) or 4 (ReceivedByPharmacy)");
        return;
      }
      
      medicineId = providedId;
    } catch (e: any) {
      console.error(`❌ Error: Medicine with ID ${providedId} not found or error occurred:`, e.message);
      process.exit(1);
    }
  } else {
    // Auto-search for medicines that need pharmacy operations
    const nextId = await supplyChain.nextId();
    
    console.log("\n=== Searching for Medicines Needing Pharmacy Operations ===");
    for (let id = 1; id < nextId; id++) {
      try {
        const med = await supplyChain.verify(id);
        if (med.state === 3n || med.state === 4n) {
          // Check if this pharmacy is assigned
          if (med.pharmacy.toLowerCase() === pharmacyAddress.toLowerCase()) {
            medicineId = Number(id);
            console.log(`✓ Found medicine ID ${id} in state ${med.state.toString()} assigned to this pharmacy`);
            break;
          }
        }
      } catch (e) {
        // Medicine doesn't exist, skip
      }
    }

    if (!medicineId) {
      console.log("⚠ No medicines found that need pharmacy operations.");
      console.log("   Make sure a medicine has been shipped to pharmacy (state 3)");
      console.log("   or is ready to be sold to customer (state 4)");
      console.log("\n   To process a specific medicine, use:");
      console.log("   $env:MEDICINE_ID=<id>; npx hardhat run scripts/pharmacy-operations.ts --network hardhat");
      return;
    }
  }

  // Check current medicine state
  const currentMed = await supplyChain.verify(medicineId);
  console.log(`\n=== Processing Medicine ID: ${medicineId} ===`);
  console.log("State:", currentMed.state.toString(), "(0=Created, 1=ShippedToDistributor, 2=ReceivedByDistributor, 3=ShippedToPharmacy, 4=ReceivedByPharmacy, 5=SoldToCustomer)");
  console.log("Assigned pharmacy:", currentMed.pharmacy);
  console.log("Current signer:", pharmacyAddress);
  
  // Verify pharmacy address matches
  if (currentMed.pharmacy.toLowerCase() !== pharmacyAddress.toLowerCase() && currentMed.state >= 3n) {
    console.log("\n⚠ Warning: Pharmacy address mismatch!");
    console.log("This account may not be authorized for this medicine.");
  }

  // Step 1: Pharmacy receives the medicine (only if state is ShippedToPharmacy = 3)
  if (currentMed.state === 3n) {
    console.log("\n=== Pharmacy Receiving Medicine ===");
    const tx1 = await supplyChain.receiveByPharmacy(medicineId);
    await tx1.wait();
    console.log("✓ Medicine received by pharmacy");
    
    const medAfterReceive = await supplyChain.verify(medicineId);
    console.log("Medicine state:", medAfterReceive.state.toString(), "(ReceivedByPharmacy = 4)");
  } else if (currentMed.state === 4n) {
    console.log("\n=== Medicine Already Received by Pharmacy ===");
    console.log("Skipping receive step, medicine is already in state 4");
  } else {
    throw new Error(`Medicine is in unexpected state: ${currentMed.state.toString()}. Expected state 3 (ShippedToPharmacy) or 4 (ReceivedByPharmacy)`);
  }

  // Step 2: Pharmacy sells to customer (requires state 4: ReceivedByPharmacy)
  const medBeforeSell = await supplyChain.verify(medicineId);
  if (medBeforeSell.state === 4n) {
    console.log("\n=== Pharmacy Selling to Customer ===");
    const customerSigner = await provider.getSigner(3);
    const customerAddress = await customerSigner.getAddress();
    const tx2 = await supplyChain.sellToCustomer(medicineId, customerAddress);
    await tx2.wait();
    console.log("✓ Medicine sold to customer:", customerAddress);
    
    const finalMed = await supplyChain.verify(medicineId);
    console.log("\n=== Final Medicine State ===");
    console.log("Medicine ID:", finalMed.id.toString());
    console.log("Name:", finalMed.name);
    console.log("Manufacturer:", finalMed.manufacturerName);
    console.log("State:", finalMed.state.toString(), "(SoldToCustomer = 5)");
    console.log("Customer:", finalMed.customer);
    console.log("\n✓ Supply chain complete!");
  } else if (medBeforeSell.state === 5n) {
    console.log("\n=== Medicine Already Sold to Customer ===");
    console.log("Supply chain already complete!");
    const finalMed = await supplyChain.verify(medicineId);
    console.log("\n=== Final Medicine State ===");
    console.log("Medicine ID:", finalMed.id.toString());
    console.log("Name:", finalMed.name);
    console.log("Manufacturer:", finalMed.manufacturerName);
    console.log("State:", finalMed.state.toString(), "(SoldToCustomer = 5)");
    console.log("Customer:", finalMed.customer);
  } else {
    console.log("\n⚠ Cannot sell to customer. Medicine must be in state 4 (ReceivedByPharmacy)");
    console.log("Current state:", medBeforeSell.state.toString());
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

