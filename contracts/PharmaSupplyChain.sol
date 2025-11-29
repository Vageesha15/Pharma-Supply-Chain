// SPDX-License-Identifier: MIT
pragma solidity ^0.8.28;

contract PharmaSupplyChain {
    enum State {
        Created,
        ShippedToDistributor,
        ReceivedByDistributor,
        ShippedToPharmacy,
        ReceivedByPharmacy,
        SoldToCustomer
    }

    struct Medicine {
        uint256 id;
        string name;
        string manufacturerName;
        address manufacturer;
        address distributor;
        address pharmacy;
        address customer;
        State state;
    }

    uint256 public nextId = 1;

    /// ROLE MAPPINGS
    mapping(address => bool) public isManufacturer;
    mapping(address => bool) public isDistributor;
    mapping(address => bool) public isPharmacy;

    mapping(uint256 => Medicine) public medicines;

    /// EVENTS
    event MedicineCreated(uint256 id, string name, address manufacturer);
    event StateChanged(uint256 id, State state);

    constructor() {
        // Deploying address is default admin / manufacturer
        isManufacturer[msg.sender] = true;
    }

    // -------- ROLE MANAGEMENT -------- //

    function addManufacturer(address user) external {
        require(isManufacturer[msg.sender], "Not manufacturer/admin");
        isManufacturer[user] = true;
    }

    function addDistributor(address user) external {
        require(isManufacturer[msg.sender], "Only manufacturer can add");
        isDistributor[user] = true;
    }

    function addPharmacy(address user) external {
        require(isManufacturer[msg.sender], "Only manufacturer can add");
        isPharmacy[user] = true;
    }

    // -------- SUPPLY CHAIN LOGIC -------- //

    function createMedicine(string memory name, string memory manufacturerName)
        external
    {
        require(isManufacturer[msg.sender], "Not manufacturer");

        Medicine storage m = medicines[nextId];

        m.id = nextId;
        m.name = name;
        m.manufacturerName = manufacturerName;
        m.manufacturer = msg.sender;
        m.state = State.Created;

        emit MedicineCreated(nextId, name, msg.sender);
        nextId++;
    }

    function shipToDistributor(uint256 id, address distributor) external {
        Medicine storage m = medicines[id];

        require(isManufacturer[msg.sender], "Not manufacturer");
        require(m.state == State.Created, "Invalid state");
        require(isDistributor[distributor], "Not distributor");

        m.distributor = distributor;
        m.state = State.ShippedToDistributor;

        emit StateChanged(id, m.state);
    }

    function receiveByDistributor(uint256 id) external {
        Medicine storage m = medicines[id];
        require(msg.sender == m.distributor, "Not the distributor");
        require(m.state == State.ShippedToDistributor, "Invalid state");

        m.state = State.ReceivedByDistributor;

        emit StateChanged(id, m.state);
    }

    function shipToPharmacy(uint256 id, address pharmacy) external {
        Medicine storage m = medicines[id];
        require(msg.sender == m.distributor, "Not the distributor");
        require(m.state == State.ReceivedByDistributor, "Invalid state");
        require(isPharmacy[pharmacy], "Not pharmacy");

        m.pharmacy = pharmacy;
        m.state = State.ShippedToPharmacy;

        emit StateChanged(id, m.state);
    }

    function receiveByPharmacy(uint256 id) external {
        Medicine storage m = medicines[id];
        require(msg.sender == m.pharmacy, "Not pharmacy");
        require(m.state == State.ShippedToPharmacy, "Invalid state");

        m.state = State.ReceivedByPharmacy;

        emit StateChanged(id, m.state);
    }

    function sellToCustomer(uint256 id, address customer) external {
        Medicine storage m = medicines[id];
        require(msg.sender == m.pharmacy, "Not pharmacy");
        require(m.state == State.ReceivedByPharmacy, "Invalid state");

        m.customer = customer;
        m.state = State.SoldToCustomer;

        emit StateChanged(id, m.state);
    }

    // -------- VERIFICATION -------- //

    function verify(uint256 id) external view returns (Medicine memory) {
        return medicines[id];
    }
}
