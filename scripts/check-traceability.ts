import "dotenv/config";
import hre from "hardhat";
import { ethers } from "ethers";

async function main() {
  const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  
  // Get medicine ID from environment variable (Hardhat doesn't pass CLI args directly to scripts)
  // Try environment variable first, then check if it's in the script filename or use default
  let medicineIdEnv = process.env.MEDICINE_ID;
  
  // If not in env, try to get from a different method
  // For now, require it to be set via environment variable
  if (!medicineIdEnv) {
    console.log("=".repeat(60));
    console.log("MEDICINE TRACEABILITY CHECKER");
    console.log("=".repeat(60));
    console.log("\n❌ Medicine ID not provided!");
    console.log("\n📋 Usage Instructions:");
    console.log("\nWindows PowerShell:");
    console.log('  $env:MEDICINE_ID=3; npx hardhat run scripts/check-traceability.ts --network hardhat');
    console.log("\nWindows CMD:");
    console.log('  set MEDICINE_ID=3 && npx hardhat run scripts/check-traceability.ts --network hardhat');
    console.log("\nLinux/Mac:");
    console.log('  MEDICINE_ID=3 npx hardhat run scripts/check-traceability.ts --network hardhat');
    console.log("\n💡 Tip: To see all available medicines first, run:");
    console.log('  npx hardhat run scripts/list-all-medicines.ts --network hardhat');
    console.log("=".repeat(60));
    process.exit(1);
  }
  
  const medicineId = parseInt(medicineIdEnv, 10);
  if (isNaN(medicineId) || medicineId < 1) {
    console.error(`❌ Error: Invalid medicine ID "${medicineIdEnv}". Must be a positive number.`);
    process.exit(1);
  }

  // Connect to Hardhat node
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  
  // Get contract instance (read-only, any account can verify)
  const artifact = await hre.artifacts.readArtifact("PharmaSupplyChain");
  const supplyChain = new ethers.Contract(contractAddress, artifact.abi, provider);

  console.log("=".repeat(60));
  console.log("PHARMACEUTICAL SUPPLY CHAIN TRACEABILITY REPORT");
  console.log("=".repeat(60));
  console.log(`Contract Address: ${contractAddress}`);
  console.log(`Medicine ID: ${medicineId}`);
  console.log("=".repeat(60));

  try {
    // Get medicine details
    const medicine = await supplyChain.verify(medicineId);
    
    // State names mapping
    const stateNames = [
      "Created",
      "ShippedToDistributor",
      "ReceivedByDistributor",
      "ShippedToPharmacy",
      "ReceivedByPharmacy",
      "SoldToCustomer"
    ];

    console.log("\n📦 MEDICINE INFORMATION");
    console.log("-".repeat(60));
    console.log(`ID: ${medicine.id.toString()}`);
    console.log(`Name: ${medicine.name}`);
    console.log(`Manufacturer Name: ${medicine.manufacturerName}`);
    console.log(`Current State: ${stateNames[Number(medicine.state)]} (${medicine.state})`);

    console.log("\n🔗 SUPPLY CHAIN PARTICIPANTS");
    console.log("-".repeat(60));
    
    // Manufacturer
    console.log("\n1. MANUFACTURER (Origin)");
    console.log(`   Address: ${medicine.manufacturer}`);
    try {
      const manufacturerName = await provider.lookupAddress(medicine.manufacturer);
      if (manufacturerName) {
        console.log(`   ENS Name: ${manufacturerName}`);
      }
    } catch (e) {
      // ENS not supported on local networks, ignore
    }
    console.log(`   Role: Created and shipped the medicine`);

    // Distributor
    if (medicine.distributor && medicine.distributor !== ethers.ZeroAddress) {
      console.log("\n2. DISTRIBUTOR (Middleman)");
      console.log(`   Address: ${medicine.distributor}`);
      try {
        const distributorName = await provider.lookupAddress(medicine.distributor);
        if (distributorName) {
          console.log(`   ENS Name: ${distributorName}`);
        }
      } catch (e) {
        // ENS not supported on local networks, ignore
      }
      console.log(`   Role: Received from manufacturer, shipped to pharmacy`);
    } else {
      console.log("\n2. DISTRIBUTOR");
      console.log(`   Status: Not assigned yet`);
    }

    // Pharmacy
    if (medicine.pharmacy && medicine.pharmacy !== ethers.ZeroAddress) {
      console.log("\n3. PHARMACY (Retailer)");
      console.log(`   Address: ${medicine.pharmacy}`);
      try {
        const pharmacyName = await provider.lookupAddress(medicine.pharmacy);
        if (pharmacyName) {
          console.log(`   ENS Name: ${pharmacyName}`);
        }
      } catch (e) {
        // ENS not supported on local networks, ignore
      }
      console.log(`   Role: Received from distributor, sold to customer`);
    } else {
      console.log("\n3. PHARMACY");
      console.log(`   Status: Not assigned yet`);
    }

    // Customer
    if (medicine.customer && medicine.customer !== ethers.ZeroAddress) {
      console.log("\n4. CUSTOMER (End User)");
      console.log(`   Address: ${medicine.customer}`);
      try {
        const customerName = await provider.lookupAddress(medicine.customer);
        if (customerName) {
          console.log(`   ENS Name: ${customerName}`);
        }
      } catch (e) {
        // ENS not supported on local networks, ignore
      }
      console.log(`   Role: Final recipient of the medicine`);
    } else {
      console.log("\n4. CUSTOMER");
      console.log(`   Status: Not sold yet`);
    }

    console.log("\n📊 SUPPLY CHAIN JOURNEY");
    console.log("-".repeat(60));
    
    // Show the journey based on current state
    const currentState = Number(medicine.state);
    const journey = [
      { state: 0, name: "Created", description: "Medicine created by manufacturer" },
      { state: 1, name: "ShippedToDistributor", description: "Manufacturer shipped to distributor" },
      { state: 2, name: "ReceivedByDistributor", description: "Distributor confirmed receipt" },
      { state: 3, name: "ShippedToPharmacy", description: "Distributor shipped to pharmacy" },
      { state: 4, name: "ReceivedByPharmacy", description: "Pharmacy confirmed receipt" },
      { state: 5, name: "SoldToCustomer", description: "Pharmacy sold to customer" }
    ];

    journey.forEach((step, index) => {
      const marker = index <= currentState ? "✅" : "⏳";
      const status = index <= currentState ? "COMPLETED" : "PENDING";
      console.log(`${marker} Step ${index + 1}: ${step.name}`);
      console.log(`   ${step.description}`);
      if (index === currentState) {
        console.log(`   └─ CURRENT STATE`);
      }
      console.log();
    });

    // Verification status
    console.log("\n🔍 VERIFICATION STATUS");
    console.log("-".repeat(60));
    
    if (currentState === 5) {
      console.log("✅ COMPLETE: Medicine has completed the full supply chain");
      console.log("✅ TRACEABLE: Full history from manufacturer to customer available");
      console.log("✅ VERIFIED: All participants are recorded on blockchain");
    } else {
      console.log(`⏳ IN PROGRESS: Medicine is at step ${currentState + 1} of 6`);
      console.log(`   Remaining steps: ${6 - (currentState + 1)}`);
    }

    // Check role registrations
    console.log("\n👥 ROLE VERIFICATION");
    console.log("-".repeat(60));
    
    const isManufacturerRegistered = await supplyChain.isManufacturer(medicine.manufacturer);
    console.log(`Manufacturer Registered: ${isManufacturerRegistered ? "✅ Yes" : "❌ No"}`);
    
    if (medicine.distributor && medicine.distributor !== ethers.ZeroAddress) {
      const isDistributorRegistered = await supplyChain.isDistributor(medicine.distributor);
      console.log(`Distributor Registered: ${isDistributorRegistered ? "✅ Yes" : "❌ No"}`);
    }
    
    if (medicine.pharmacy && medicine.pharmacy !== ethers.ZeroAddress) {
      const isPharmacyRegistered = await supplyChain.isPharmacy(medicine.pharmacy);
      console.log(`Pharmacy Registered: ${isPharmacyRegistered ? "✅ Yes" : "❌ No"}`);
    }

    console.log("\n" + "=".repeat(60));
    console.log("END OF TRACEABILITY REPORT");
    console.log("=".repeat(60));
    console.log("\n💡 This information is permanently stored on the blockchain");
    console.log("   and cannot be altered or deleted.");

  } catch (error: any) {
    if (error.message && error.message.includes("revert")) {
      console.log(`\n❌ Error: Medicine with ID ${medicineId} not found or contract error`);
      console.log("   Make sure the medicine ID is correct and the contract is deployed.");
    } else {
      console.error("\n❌ Error checking traceability:", error.message);
    }
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

