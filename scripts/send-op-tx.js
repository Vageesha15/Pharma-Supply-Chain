import "@nomicfoundation/hardhat-viem";
import hre from "hardhat";

async function main() {
  const contractAddress = "YOUR_ADDRESS_HERE";

  // Load ABI + connect automatically
  const contract = await hre.viem.getContractAt(
    "PharmaSupplyChain",
    contractAddress
  );

  // Example: call createMedicine
  const txHash = await contract.write.createMedicine([
    "Paracetamol",
    "Cipla"
  ]);

  console.log("Tx sent:", txHash);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
