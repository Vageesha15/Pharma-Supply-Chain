// // const hre = require("hardhat");
// // const { ethers } = require("ethers");

// // async function main() {
// //   // Hardhat local provider (defaults to http://127.0.0.1:8545)
// //   const provider = new ethers.JsonRpcProvider();

// //   // Get first signer from local Hardhat node
// //   const signer = await provider.getSigner();

// //   // Load compiled contract artifact
// //   const artifact = await hre.artifacts.readArtifact("PharmaSupplyChain");

// //   // Create contract factory
// //   const factory = new ethers.ContractFactory(
// //     artifact.abi,
// //     artifact.bytecode,
// //     signer
// //   );

// //   // Deploy contract
// //   const contract = await factory.deploy();
// //   await contract.waitForDeployment();

// //   console.log("PharmaSupplyChain deployed at:", contract.target);
// // }

// // main().catch((err) => {
// //   console.error(err);
// //   process.exit(1);
// // });
// // import 'dotenv/config';   // Correct way to load .env variables
// // import hre from "hardhat";
// // import "@nomicfoundation/hardhat-ethers";


// // async function main() {
// //   // Create signer from private key in .env
// //   const provider = hre.ethers.provider;
// //   const signer = new hre.ethers.Wallet(process.env.SEPOLIA_PRIVATE_KEY, provider);

// //   // Get contract factory
// //   const Pharma = await hre.ethers.getContractFactory("PharmaSupplyChain", signer);

// //   // Deploy contract
// //   const contract = await Pharma.deploy();
// //   await contract.waitForDeployment();

// //   console.log("PharmaSupplyChain deployed at:", contract.target);
// // }

// // main().catch((err) => {
// //   console.error(err);
// //   process.exit(1);
// // });
// // deploy.js
// import 'dotenv/config';
// import hre from "hardhat";
// import "@nomicfoundation/hardhat-ethers";

// async function main() {
//   // Get the first signer from Hardhat (this will use the private key from config)
//   const [signer] = await hre.ethers.getSigners();

//   console.log("Deploying with account:", signer.address);

//   // Get contract factory connected to signer
//   const Pharma = await hre.ethers.getContractFactory("PharmaSupplyChain", signer);

//   // Deploy contract
//   const contract = await Pharma.deploy();
//   await contract.waitForDeployment();

//   console.log("PharmaSupplyChain deployed at:", contract.target);
// }

// // Run the script and catch errors
// main().catch((err) => {
//   console.error(err);
//   process.exit(1);
// });
import "dotenv/config";
import hre from "hardhat";
import { ethers } from "ethers";

async function main() {
  // Note: For EDR-simulated networks, you need to start a Hardhat node first
  // Run: npx hardhat node (in a separate terminal)
  // Then this script will connect to it
  
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  
  // Get the first account from the provider
  const signer = await provider.getSigner(0);
  
  console.log("Deploying with account:", await signer.getAddress());

  // Get contract artifact from Hardhat
  const artifact = await hre.artifacts.readArtifact("PharmaSupplyChain");
  
  // Create contract factory using ethers directly
  const factory = new ethers.ContractFactory(artifact.abi, artifact.bytecode, signer);
  const contract = await factory.deploy();
  await contract.waitForDeployment();

  console.log("PharmaSupplyChain deployed at:", await contract.getAddress());
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
