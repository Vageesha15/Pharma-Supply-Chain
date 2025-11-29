# Medicine Traceability Guide

## How to Check Medicine Traceability

After a medicine has completed the supply chain cycle, you can verify its complete history using several methods.

## Method 1: Using the Traceability Script (Recommended)

### Run the Script

```bash
npx hardhat run scripts/check-traceability.ts --network hardhat
```

### What It Shows

The script displays:
- ✅ **Medicine Information**: ID, name, manufacturer
- ✅ **Supply Chain Participants**: All addresses in the chain
- ✅ **Complete Journey**: Every step from creation to sale
- ✅ **Verification Status**: Whether the chain is complete
- ✅ **Role Verification**: Confirms all participants are registered

### Example Output

```
============================================================
PHARMACEUTICAL SUPPLY CHAIN TRACEABILITY REPORT
============================================================
Contract Address: 0x5FbDB2315678afecb367f032d93F642f64180aa3
Medicine ID: 1
============================================================

📦 MEDICINE INFORMATION
------------------------------------------------------------
ID: 1
Name: Paracetamol
Manufacturer Name: GSK
Current State: SoldToCustomer (5)

🔗 SUPPLY CHAIN PARTICIPANTS
------------------------------------------------------------

1. MANUFACTURER (Origin)
   Address: 0xf39Fd6e51aad88F6F4ce6aB8827279cffFb92266
   Role: Created and shipped the medicine

2. DISTRIBUTOR (Middleman)
   Address: 0x70997970C51812dc3A010C7d01b50e0d17dc79C8
   Role: Received from manufacturer, shipped to pharmacy

3. PHARMACY (Retailer)
   Address: 0x3C44CdDdB6a900fa2b585dd299e03d12FA4293BC
   Role: Received from distributor, sold to customer

4. CUSTOMER (End User)
   Address: 0x90F79bf6EB2c4f870365E785982E1f101E93b906
   Role: Final recipient of the medicine

📊 SUPPLY CHAIN JOURNEY
------------------------------------------------------------
✅ Step 1: Created
   Medicine created by manufacturer
   └─ COMPLETED

✅ Step 2: ShippedToDistributor
   Manufacturer shipped to distributor
   └─ COMPLETED

✅ Step 3: ReceivedByDistributor
   Distributor confirmed receipt
   └─ COMPLETED

✅ Step 4: ShippedToPharmacy
   Distributor shipped to pharmacy
   └─ COMPLETED

✅ Step 5: ReceivedByPharmacy
   Pharmacy confirmed receipt
   └─ COMPLETED

✅ Step 6: SoldToCustomer
   Pharmacy sold to customer
   └─ CURRENT STATE

🔍 VERIFICATION STATUS
------------------------------------------------------------
✅ COMPLETE: Medicine has completed the full supply chain
✅ TRACEABLE: Full history from manufacturer to customer available
✅ VERIFIED: All participants are recorded on blockchain
```

## Method 2: Using Hardhat Console (Interactive)

### Start Console

```bash
npx hardhat console --network hardhat
```

### Check Medicine

```javascript
// Connect to contract
const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
const artifact = await hre.artifacts.readArtifact("PharmaSupplyChain");
const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
const contract = new ethers.Contract(contractAddress, artifact.abi, provider);

// Get medicine details
const medicine = await contract.verify(1);

// Display information
console.log("Medicine ID:", medicine.id.toString());
console.log("Name:", medicine.name);
console.log("Manufacturer:", medicine.manufacturer);
console.log("Distributor:", medicine.distributor);
console.log("Pharmacy:", medicine.pharmacy);
console.log("Customer:", medicine.customer);
console.log("State:", medicine.state.toString());
```

## Method 3: Using a Custom Script

You can create your own script to check specific information:

```typescript
import hre from "hardhat";
import { ethers } from "ethers";

async function checkMedicine(id: number) {
  const contractAddress = "0x5FbDB2315678afecb367f032d93F642f64180aa3";
  const provider = new ethers.JsonRpcProvider("http://127.0.0.1:8545");
  const artifact = await hre.artifacts.readArtifact("PharmaSupplyChain");
  const contract = new ethers.Contract(contractAddress, artifact.abi, provider);
  
  const medicine = await contract.verify(id);
  
  console.log("Medicine:", medicine.name);
  console.log("Manufacturer:", medicine.manufacturer);
  console.log("Distributor:", medicine.distributor);
  console.log("Pharmacy:", medicine.pharmacy);
  console.log("Customer:", medicine.customer);
  console.log("State:", medicine.state.toString());
}
```

## What Information is Available?

### Complete Traceability Data

1. **Medicine Details**
   - Unique ID
   - Name
   - Manufacturer name

2. **All Participants**
   - Manufacturer address
   - Distributor address
   - Pharmacy address
   - Customer address

3. **Current State**
   - Exact position in supply chain
   - All completed steps
   - Remaining steps (if any)

4. **Verification**
   - Role registration status
   - Chain completeness
   - Immutability confirmation

## Key Benefits

### ✅ Transparency
- Anyone can verify the medicine's history
- No hidden information
- Public blockchain record

### ✅ Immutability
- Once recorded, cannot be changed
- Permanent audit trail
- Prevents fraud

### ✅ Accountability
- Each participant is identified
- Clear responsibility chain
- Easy to identify issues

### ✅ Trust
- Customers can verify authenticity
- Regulators can audit easily
- Builds confidence in supply chain

## Real-World Use Cases

1. **Customer Verification**
   - Customer can verify medicine authenticity
   - Check if medicine came from legitimate source
   - Confirm all steps were followed

2. **Regulatory Compliance**
   - Health authorities can audit supply chain
   - Verify all participants are registered
   - Check for any irregularities

3. **Recall Management**
   - Quickly identify all affected medicines
   - Trace back to source
   - Notify all participants in chain

4. **Quality Assurance**
   - Verify proper handling at each step
   - Check state transitions
   - Ensure no steps were skipped

## Checking Multiple Medicines

To check different medicines, just change the ID:

```bash
# Check medicine ID 1
npx hardhat run scripts/check-traceability.ts --network hardhat

# Or modify the script to check ID 2, 3, etc.
```

## Advanced: Querying Events

You can also check the blockchain events for more detailed history:

```javascript
// In Hardhat console
const filter = contract.filters.MedicineCreated(1);
const events = await contract.queryFilter(filter);
console.log("Creation event:", events);
```

## Summary

The traceability system provides:
- **Complete History**: Every step from creation to sale
- **All Participants**: Manufacturer, distributor, pharmacy, customer
- **State Tracking**: Current position and completed steps
- **Verification**: Role registration and chain completeness
- **Immutability**: Permanent, unalterable record

This ensures full transparency and accountability throughout the pharmaceutical supply chain!

