# Pharmaceutical Supply Chain - Complete Flow Explanation

## Overview

This is a blockchain-based pharmaceutical supply chain tracking system that ensures transparency and traceability of medicines from manufacturer to customer.

## Key Components

### 1. **Roles (Actors)**

The system has three main roles:

- **Manufacturer**: Creates medicines and manages the supply chain
  - Default: The account that deploys the contract
  - Can add other manufacturers, distributors, and pharmacies
  - Creates medicines
  - Ships medicines to distributors

- **Distributor**: Receives medicines from manufacturers and ships to pharmacies
  - Must be added by a manufacturer
  - Receives medicines from manufacturers
  - Ships medicines to pharmacies

- **Pharmacy**: Receives medicines from distributors and sells to customers
  - Must be added by a manufacturer
  - Receives medicines from distributors
  - Sells medicines to end customers

### 2. **Medicine States (State Machine)**

Each medicine goes through these states in order:

```
0. Created
   ↓
1. ShippedToDistributor
   ↓
2. ReceivedByDistributor
   ↓
3. ShippedToPharmacy
   ↓
4. ReceivedByPharmacy
   ↓
5. SoldToCustomer
```

**Important**: States must be followed in order. You cannot skip states or go backwards.

### 3. **Medicine Data Structure**

Each medicine stores:
- `id`: Unique identifier
- `name`: Medicine name (e.g., "Paracetamol")
- `manufacturerName`: Manufacturer company name (e.g., "GSK")
- `manufacturer`: Ethereum address of manufacturer
- `distributor`: Ethereum address of distributor
- `pharmacy`: Ethereum address of pharmacy
- `customer`: Ethereum address of end customer
- `state`: Current state in the supply chain (0-5)

## Complete Flow Step-by-Step

### Phase 1: Setup (One-time)

1. **Deploy Contract**
   ```bash
   npx hardhat run scripts/deploy.ts --network hardhat
   ```
   - Deployer becomes the default manufacturer
   - Contract address is returned (e.g., `0x5FbDB2315678afecb367f032d93F642f64180aa3`)

2. **Add Roles** (Manufacturer does this)
   - Add distributor: `addDistributor(distributorAddress)`
   - Add pharmacy: `addPharmacy(pharmacyAddress)`

### Phase 2: Medicine Lifecycle

#### Step 1: Create Medicine (Manufacturer)
```solidity
createMedicine("Paracetamol", "GSK")
```
- **Who**: Manufacturer (account 0)
- **State**: 0 → Still in "Created" state
- **What happens**: Medicine is registered in the system with ID 1
- **Script**: `scripts/interact.ts` (first part)

#### Step 2: Ship to Distributor (Manufacturer)
```solidity
shipToDistributor(1, distributorAddress)
```
- **Who**: Manufacturer (account 0)
- **State**: 0 → 1 (Created → ShippedToDistributor)
- **What happens**: Medicine is assigned to a distributor
- **Requirements**: 
  - Caller must be manufacturer
  - Medicine must be in state 0 (Created)
  - Distributor must be registered
- **Script**: `scripts/interact.ts` (last part)

#### Step 3: Distributor Receives (Distributor)
```solidity
receiveByDistributor(1)
```
- **Who**: Distributor (account 1)
- **State**: 1 → 2 (ShippedToDistributor → ReceivedByDistributor)
- **What happens**: Distributor confirms receipt
- **Requirements**:
  - Caller must be the assigned distributor
  - Medicine must be in state 1 (ShippedToDistributor)
- **Script**: `scripts/distributor-operations.ts` (first part)

#### Step 4: Ship to Pharmacy (Distributor)
```solidity
shipToPharmacy(1, pharmacyAddress)
```
- **Who**: Distributor (account 1)
- **State**: 2 → 3 (ReceivedByDistributor → ShippedToPharmacy)
- **What happens**: Medicine is assigned to a pharmacy
- **Requirements**:
  - Caller must be the assigned distributor
  - Medicine must be in state 2 (ReceivedByDistributor)
  - Pharmacy must be registered
- **Script**: `scripts/distributor-operations.ts` (last part)

#### Step 5: Pharmacy Receives (Pharmacy)
```solidity
receiveByPharmacy(1)
```
- **Who**: Pharmacy (account 2)
- **State**: 3 → 4 (ShippedToPharmacy → ReceivedByPharmacy)
- **What happens**: Pharmacy confirms receipt
- **Requirements**:
  - Caller must be the assigned pharmacy
  - Medicine must be in state 3 (ShippedToPharmacy)
- **Script**: `scripts/pharmacy-operations.ts` (first part)

#### Step 6: Sell to Customer (Pharmacy)
```solidity
sellToCustomer(1, customerAddress)
```
- **Who**: Pharmacy (account 2)
- **State**: 4 → 5 (ReceivedByPharmacy → SoldToCustomer)
- **What happens**: Medicine is sold to end customer
- **Requirements**:
  - Caller must be the assigned pharmacy
  - Medicine must be in state 4 (ReceivedByPharmacy)
- **Script**: `scripts/pharmacy-operations.ts` (last part)

### Phase 3: Verification

At any point, anyone can verify a medicine:
```solidity
verify(1) // Returns complete medicine struct
```

This shows:
- All addresses in the chain
- Current state
- Medicine details

## Scripts Overview

### `scripts/deploy.ts`
- **Purpose**: Deploy the contract
- **Who runs**: Developer/Manufacturer
- **Output**: Contract address

### `scripts/interact.ts`
- **Purpose**: Initial setup and manufacturer operations
- **What it does**:
  1. Creates a medicine
  2. Adds a distributor
  3. Ships medicine to distributor
- **Who runs**: Manufacturer (account 0)

### `scripts/distributor-operations.ts`
- **Purpose**: Distributor operations
- **What it does**:
  1. Receives medicine from manufacturer
  2. Adds pharmacy (via manufacturer account)
  3. Ships medicine to pharmacy
- **Who runs**: Distributor (account 1), but switches to manufacturer for adding pharmacy

### `scripts/pharmacy-operations.ts`
- **Purpose**: Pharmacy operations
- **What it does**:
  1. Receives medicine from distributor
  2. Sells medicine to customer
- **Who runs**: Pharmacy (account 2)

## Security Features

1. **Role-Based Access Control**
   - Only manufacturers can create medicines
   - Only assigned distributor can receive/ship
   - Only assigned pharmacy can receive/sell

2. **State Validation**
   - Each function checks the current state
   - Cannot skip states
   - Cannot go backwards

3. **Address Verification**
   - Each step verifies the caller is authorized
   - Distributor must match assigned distributor
   - Pharmacy must match assigned pharmacy

## Example Complete Flow

```
1. Deploy contract → Manufacturer (0xf39F...) is created
2. Create medicine "Paracetamol" → State: 0
3. Add distributor (0x7099...) → Distributor registered
4. Ship to distributor → State: 0 → 1
5. Distributor receives → State: 1 → 2
6. Add pharmacy (0x3C44...) → Pharmacy registered
7. Ship to pharmacy → State: 2 → 3
8. Pharmacy receives → State: 3 → 4
9. Sell to customer (0x90F7...) → State: 4 → 5 ✅ COMPLETE
```

## Key Benefits

1. **Transparency**: All transactions are on-chain and verifiable
2. **Traceability**: Complete history from manufacturer to customer
3. **Immutability**: Once recorded, cannot be altered
4. **Accountability**: Each party is identified by their address
5. **State Machine**: Ensures proper flow, prevents errors

## Common Operations

### Check Medicine Status
```javascript
const med = await contract.verify(1);
console.log("State:", med.state); // 0-5
console.log("Current location:", med.pharmacy); // or distributor, etc.
```

### Add New Role
```javascript
// As manufacturer
await contract.addDistributor(newDistributorAddress);
await contract.addPharmacy(newPharmacyAddress);
```

### Track Multiple Medicines
- Each medicine has a unique ID
- `nextId()` shows what the next ID will be
- Can track hundreds of medicines simultaneously

## Error Prevention

The scripts include state checking to prevent errors:
- Check current state before operations
- Skip steps already completed
- Show clear error messages if state is wrong
- Verify addresses match before operations

This makes the scripts idempotent - you can run them multiple times safely!

