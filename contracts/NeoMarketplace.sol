// SPDX-License-Identifier: MIT
pragma solidity ^0.8.19;

contract NeoMarketplace {
    // State variables
    uint256 private productIdCounter;
    uint256 private dealIdCounter;
    
    // User roles
    enum UserRole { None, Buyer, Seller, Both }
    
    // Structs
    struct User {
        address walletAddress;
        string username;
        string email;
        UserRole role;
        uint256 createdAt;
        uint256[] productIds;
        uint256[] dealIds;
    }
    
    struct Product {
        uint256 id;
        address seller;
        string name;
        string description;
        uint256 price;
        bool isListed;
        uint256 createdAt;
    }
    
    struct Deal {
        uint256 id;
        uint256 productId;
        address buyer;
        address seller;
        uint256 amount;
        uint8 status; // 0=Created, 1=Funded, 2=Approved, 3=Completed, 4=Cancelled
        uint256 createdAt;
    }
    
    // Mappings
    mapping(address => User) public users;
    mapping(uint256 => Product) public products;
    mapping(uint256 => Deal) public deals;
    mapping(string => bool) private usernameTaken;
    mapping(string => bool) private emailTaken;
    
    // Events
    event UserRegistered(address indexed userAddress, string username, UserRole role);
    event ProductAdded(uint256 indexed productId, address indexed seller, string name, uint256 price);
    event DealCreated(uint256 indexed dealId, uint256 indexed productId, address indexed buyer, address seller, uint256 amount);
    event DealFunded(uint256 indexed dealId, address indexed buyer, uint256 amount);
    event DealApproved(uint256 indexed dealId, address indexed seller, uint256 amount);
    event DealCompleted(uint256 indexed dealId);
    event DealCancelled(uint256 indexed dealId);
    event UserRoleChanged(address indexed userAddress, UserRole newRole);
    
    constructor() {
        productIdCounter = 0;
        dealIdCounter = 0;
    }
    
    // User Registration
    function registerUser(string memory _username, string memory _email, UserRole _role) public {
        require(bytes(_username).length > 0, "Username is required");
        require(bytes(_email).length > 0, "Email is required");
        require(_role == UserRole.Buyer || _role == UserRole.Seller || _role == UserRole.Both, "Invalid role");
        require(!usernameTaken[_username], "Username already taken");
        require(!emailTaken[_email], "Email already registered");
        require(users[msg.sender].walletAddress == address(0), "User already registered");
        
        users[msg.sender] = User({
            walletAddress: msg.sender,
            username: _username,
            email: _email,
            role: _role,
            createdAt: block.timestamp,
            productIds: new uint256[](0),
            dealIds: new uint256[](0)
        });
        
        usernameTaken[_username] = true;
        emailTaken[_email] = true;
        
        emit UserRegistered(msg.sender, _username, _role);
    }
    
    // User Login (view function - just returns user data)
    function loginUser() public view returns (User memory) {
        require(users[msg.sender].walletAddress != address(0), "User not registered");
        return users[msg.sender];
    }
    
    // Check if user is registered
    function isUserRegistered(address _user) public view returns (bool) {
        return users[_user].walletAddress != address(0);
    }
    
    // Get user by address
    function getUser(address _user) public view returns (User memory) {
        return users[_user];
    }
    
    // Add product (only sellers)
    function addProduct(string memory _name, string memory _description, uint256 _price) public returns (uint256) {
        User storage user = users[msg.sender];
        require(user.walletAddress != address(0), "User not registered");
        require(user.role == UserRole.Seller || user.role == UserRole.Both, "Only sellers can add products");
        require(bytes(_name).length > 0, "Name is required");
        require(_price > 0, "Price must be greater than 0");
        
        productIdCounter++;
        
        products[productIdCounter] = Product({
            id: productIdCounter,
            seller: msg.sender,
            name: _name,
            description: _description,
            price: _price,
            isListed: true,
            createdAt: block.timestamp
        });
        
        user.productIds.push(productIdCounter);
        
        emit ProductAdded(productIdCounter, msg.sender, _name, _price);
        
        return productIdCounter;
    }
    
    // Create deal (only buyers)
    function createDeal(uint256 _productId) public payable returns (uint256) {
        User storage buyer = users[msg.sender];
        require(buyer.walletAddress != address(0), "User not registered");
        require(buyer.role == UserRole.Buyer || buyer.role == UserRole.Both, "Only buyers can purchase");
        require(products[_productId].isListed, "Product not available");
        require(products[_productId].seller != msg.sender, "Cannot buy your own product");
        require(msg.value >= products[_productId].price, "Insufficient funds");
        
        dealIdCounter++;
        
        deals[dealIdCounter] = Deal({
            id: dealIdCounter,
            productId: _productId,
            buyer: msg.sender,
            seller: products[_productId].seller,
            amount: products[_productId].price,
            status: 0, // Created
            createdAt: block.timestamp
        });
        
        buyer.dealIds.push(dealIdCounter);
        products[_productId].isListed = false;
        
        emit DealCreated(dealIdCounter, _productId, msg.sender, products[_productId].seller, products[_productId].price);
        
        return dealIdCounter;
    }
    
    // Fund deal
    function fundDeal(uint256 _dealId) public payable {
        require(deals[_dealId].buyer == msg.sender, "Only buyer can fund");
        require(deals[_dealId].status == 0, "Deal already funded");
        require(msg.value >= deals[_dealId].amount, "Insufficient funds");
        
        deals[_dealId].status = 1; // Funded
        emit DealFunded(_dealId, msg.sender, msg.value);
    }
    
    // Approve deal
    function approveDeal(uint256 _dealId) public {
        require(deals[_dealId].seller == msg.sender, "Only seller can approve");
        require(deals[_dealId].status == 1, "Deal not funded yet");
        require(address(this).balance >= deals[_dealId].amount, "Insufficient contract balance");
        
        payable(deals[_dealId].seller).transfer(deals[_dealId].amount);
        deals[_dealId].status = 2; // Approved
        
        emit DealApproved(_dealId, msg.sender, deals[_dealId].amount);
        deals[_dealId].status = 3; // Completed
        emit DealCompleted(_dealId);
    }
    
    // Cancel deal
    function cancelDeal(uint256 _dealId) public {
        require(
            deals[_dealId].buyer == msg.sender || 
            deals[_dealId].seller == msg.sender, 
            "Not authorized"
        );
        require(deals[_dealId].status == 0, "Cannot cancel funded deal");
        
        deals[_dealId].status = 4; // Cancelled
        products[deals[_dealId].productId].isListed = true;
        
        emit DealCancelled(_dealId);
    }
    
    // Get all listed products
    function getAllProducts() public view returns (Product[] memory) {
        uint256 count = 0;
        
        for (uint256 i = 1; i <= productIdCounter; i++) {
            if (products[i].isListed) {
                count++;
            }
        }
        
        Product[] memory listedProducts = new Product[](count);
        uint256 index = 0;
        
        for (uint256 i = 1; i <= productIdCounter; i++) {
            if (products[i].isListed) {
                listedProducts[index] = products[i];
                index++;
            }
        }
        
        return listedProducts;
    }
    
    // Get products by seller
    function getProductsBySeller(address _seller) public view returns (Product[] memory) {
        User memory seller = users[_seller];
        Product[] memory sellerProducts = new Product[](seller.productIds.length);
        
        for (uint256 i = 0; i < seller.productIds.length; i++) {
            sellerProducts[i] = products[seller.productIds[i]];
        }
        
        return sellerProducts;
    }
    
    // Get deals by buyer
    function getDealsByBuyer(address _buyer) public view returns (Deal[] memory) {
        User memory buyer = users[_buyer];
        Deal[] memory buyerDeals = new Deal[](buyer.dealIds.length);
        
        for (uint256 i = 0; i < buyer.dealIds.length; i++) {
            buyerDeals[i] = deals[buyer.dealIds[i]];
        }
        
        return buyerDeals;
    }
    
    // Get deal details
    function getDeal(uint256 _dealId) public view returns (Deal memory) {
        return deals[_dealId];
    }
    
    // Get product details
    function getProduct(uint256 _productId) public view returns (Product memory) {
        return products[_productId];
    }
    
    // Update user role
    function updateUserRole(UserRole _newRole) public {
        require(users[msg.sender].walletAddress != address(0), "User not registered");
        users[msg.sender].role = _newRole;
        emit UserRoleChanged(msg.sender, _newRole);
    }
    
    // Check user role
    function getUserRole(address _user) public view returns (UserRole) {
        return users[_user].role;
    }
    
    // Get user role as string
    function getUserRoleString(address _user) public view returns (string memory) {
        UserRole role = users[_user].role;
        if (role == UserRole.Buyer) return "Buyer";
        if (role == UserRole.Seller) return "Seller";
        if (role == UserRole.Both) return "Both";
        return "None";
    }
    
    // Helper functions
    function getContractBalance() public view returns (uint256) {
        return address(this).balance;
    }
    
    function getTotalProducts() public view returns (uint256) {
        return productIdCounter;
    }
    
    function getTotalDeals() public view returns (uint256) {
        return dealIdCounter;
    }
    
    function getDealStatus(uint256 _dealId) public view returns (string memory) {
        uint8 status = deals[_dealId].status;
        
        if (status == 0) return "Created";
        if (status == 1) return "Funded";
        if (status == 2) return "Approved";
        if (status == 3) return "Completed";
        if (status == 4) return "Cancelled";
        
        return "Unknown";
    }
    
    // Get seller's product IDs (for testing)
    function getSellerProductIds(address _seller) public view returns (uint256[] memory) {
        return users[_seller].productIds;
    }
    
    // Get buyer's deal IDs (for testing)
    function getBuyerDealIds(address _buyer) public view returns (uint256[] memory) {
        return users[_buyer].dealIds;
    }
    
    // Receive function to accept ETH
    receive() external payable {}
}