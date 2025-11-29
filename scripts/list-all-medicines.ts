import "dotenv/config";
import hre from "hardhat";
import { ethers } from "ethers";

async function main() {
  const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";

  // Connect to Hardhat node
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  
  // Get contract instance (read-only)
  const artifact = await hre.artifacts.readArtifact("PharmaSupplyChain");
  const supplyChain = new ethers.Contract(contractAddress, artifact.abi, provider);

  console.log("=".repeat(60));
  console.log("ALL MEDICINES ON BLOCKCHAIN");
  console.log("=".repeat(60));
  console.log(`Contract Address: ${contractAddress}\n`);

  try {
    const nextId = await supplyChain.nextId();
    const totalMedicines = Number(nextId) - 1;
    
    if (totalMedicines === 0) {
      console.log("No medicines found on the blockchain.");
      return;
    }

    console.log(`Total Medicines: ${totalMedicines}\n`);

    // State names mapping
    const stateNames = [
      "Created",
      "ShippedToDistributor",
      "ReceivedByDistributor",
      "ShippedToPharmacy",
      "ReceivedByPharmacy",
      "SoldToCustomer"
    ];

    for (let id = 1; id < nextId; id++) {
      try {
        const medicine = await supplyChain.verify(id);
        const stateName = stateNames[Number(medicine.state)];
        const stateEmoji = Number(medicine.state) === 5 ? "✅" : "⏳";
        
        console.log(`${stateEmoji} Medicine ID: ${id}`);
        console.log(`   Name: ${medicine.name}`);
        console.log(`   Manufacturer: ${medicine.manufacturerName}`);
        console.log(`   State: ${stateName} (${medicine.state})`);
        console.log(`   Manufacturer Address: ${medicine.manufacturer}`);
        
        if (medicine.distributor && medicine.distributor !== ethers.ZeroAddress) {
          console.log(`   Distributor: ${medicine.distributor}`);
        }
        if (medicine.pharmacy && medicine.pharmacy !== ethers.ZeroAddress) {
          console.log(`   Pharmacy: ${medicine.pharmacy}`);
        }
        if (medicine.customer && medicine.customer !== ethers.ZeroAddress) {
          console.log(`   Customer: ${medicine.customer}`);
        }
        console.log();
      } catch (e) {
        // Medicine doesn't exist, skip
      }
    }

    console.log("=".repeat(60));
    console.log(`\nTo check detailed traceability of a medicine, run:`);
    console.log(`npx hardhat run scripts/check-traceability.ts --network hardhat <medicineId>`);
    console.log(`Example: npx hardhat run scripts/check-traceability.ts --network hardhat 3`);

  } catch (error: any) {
    console.error("\n❌ Error listing medicines:", error.message);
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});

