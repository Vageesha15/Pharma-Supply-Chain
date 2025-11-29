# How to Interact with the Blockchain

## Quick Start

### Step 1: Start the Blockchain
**Terminal 1** (keep running):
```bash
npx hardhat node
```

### Step 2: Interact with Scripts
**Terminal 2** - Run these commands in order:

```bash
# 1. Deploy contract (one-time)
npx hardhat run scripts/deploy.ts --network hardhat

# 2. Create medicine and ship to distributor
npx hardhat run scripts/interact.ts --network hardhat

# 3. Distributor receives and ships to pharmacy
npx hardhat run scripts/distributor-operations.ts --network hardhat

# 4. Pharmacy receives and sells to customer
npx hardhat run scripts/pharmacy-operations.ts --network hardhat

# 5. Check traceability
npx hardhat run scripts/check-traceability.ts --network hardhat
```

---

## What Each Script Does

### `deploy.ts`
- Deploys the smart contract
- Creates manufacturer role
- Returns contract address

### `interact.ts`
- Creates a new medicine
- Adds distributor
- Ships medicine to distributor

### `distributor-operations.ts`
- **Automatically finds** medicines needing distributor operations
- Receives medicine from manufacturer
- Ships medicine to pharmacy

### `pharmacy-operations.ts`
- **Automatically finds** medicines needing pharmacy operations
- Receives medicine from distributor
- Sells medicine to customer

### `check-traceability.ts`
- Shows complete medicine history
- Lists all participants
- Displays supply chain journey

---

## Smart Scripts

The scripts now **automatically find** medicines that need processing:
- ✅ No need to specify medicine ID
- ✅ Finds medicines in correct state
- ✅ Processes the right medicine automatically
- ✅ Skips already completed steps

---

## Interactive Console

For advanced users, use Hardhat console:

```bash
npx hardhat console --network hardhat
```

Then:
```javascript
const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
const artifact = await hre.artifacts.readArtifact("PharmaSupplyChain");
const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
const signer = await provider.getSigner(0);
const contract = new ethers.Contract(contractAddress, artifact.abi, signer);

// Create medicine
await contract.createMedicine("Aspirin", "Bayer");

// Check medicine
const med = await contract.verify(1);
console.log(med);
```

---

## Tips

1. **Always keep Hardhat node running** in one terminal
2. **Scripts are smart** - they find the right medicine automatically
3. **Check traceability** anytime to see medicine status
4. **Create multiple medicines** - each gets a unique ID
5. **All data is permanent** - stored on blockchain forever

---

## Troubleshooting

**"Cannot connect"**: Make sure `npx hardhat node` is running
**"No medicines found"**: Create a medicine first with `interact.ts`
**"Already complete"**: Medicine finished the cycle, create a new one
