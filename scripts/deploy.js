const hre = require("hardhat");
const fs = require("fs");
const path = require("path");

async function main() {
    console.log("=".repeat(60));
    console.log("🚀 NEO MARKETPLACE WITH AUTHENTICATION - DEPLOYMENT");
    console.log("=".repeat(60));
    
    try {
        // Get deployer account
        const [deployer] = await ethers.getSigners();
        console.log("\n📱 Account Details:");
        console.log("   Address:", deployer.address);
        
        // Get network info
        const network = await ethers.provider.getNetwork();
        console.log("   Network:", network.name, "(Chain ID:", network.chainId + ")");
        
        // Get deployer balance
        const balance = await deployer.getBalance();
        console.log("   Balance:", ethers.utils.formatEther(balance), "ETH");
        
        // Check minimum balance
        if (balance.lt(ethers.utils.parseEther("0.01"))) {
            console.log("\n❌ ERROR: Insufficient balance for deployment!");
            console.log("   Please fund your account with at least 0.01 ETH");
            process.exit(1);
        }
        
        console.log("\n⚙️  Compiling contract...");
        await hre.run("compile");
        console.log("   ✅ Contract compiled successfully");
        
        // Deploy contract
        console.log("\n📦 Deploying NeoMarketplace contract...");
        const NeoMarketplace = await ethers.getContractFactory("NeoMarketplace");
        const marketplace = await NeoMarketplace.deploy();
        
        console.log("   ⏳ Waiting for transaction confirmation...");
        await marketplace.deployed();
        
        console.log("   ✅ Contract deployed at:", marketplace.address);
        
        // Get contract info
        const tx = marketplace.deployTransaction;
        console.log("   📝 Transaction hash:", tx.hash);
        console.log("   ⛽ Gas used:", tx.gasLimit.toString());
        
        // Wait for confirmation
        console.log("\n⏳ Waiting for confirmation...");
        await tx.wait(1);
        console.log("   ✅ Deployment confirmed!");
        
        // Save contract artifacts
        console.log("\n💾 Saving contract artifacts...");
        const contractsDir = path.join(__dirname, "..", "public", "contract");
        
        // Create directory if it doesn't exist
        if (!fs.existsSync(contractsDir)) {
            fs.mkdirSync(contractsDir, { recursive: true });
        }
        
        // Get contract artifact with proper ABI
        const artifact = await hre.artifacts.readArtifact("NeoMarketplace");
        
        // Save contract address
        const addressFile = path.join(contractsDir, "contract-address.json");
        fs.writeFileSync(
            addressFile,
            JSON.stringify(
                {
                    NeoMarketplace: marketplace.address,
                    network: network.name,
                    chainId: network.chainId,
                    deployer: deployer.address,
                    deployedAt: new Date().toISOString(),
                    userRoles: {
                        "1": "Buyer",
                        "2": "Seller", 
                        "3": "Both"
                    }
                },
                null,
                2
            )
        );
        console.log("   ✅ Address saved to:", addressFile);
        
        // Save contract ABI with all functions
        const abiFile = path.join(contractsDir, "NeoMarketplace.json");
        fs.writeFileSync(abiFile, JSON.stringify(artifact, null, 2));
        console.log("   ✅ ABI saved to:", abiFile);
        
        // Test the contract
        console.log("\n🧪 Testing contract functions...");
        try {
            // Register test user
            console.log("   Testing user registration...");
            const registerTx = await marketplace.registerUser(
                "admin",
                "admin@neomarketplace.com",
                3 // Both role
            );
            await registerTx.wait();
            console.log("   ✅ Test user registered");
            
            // Test product addition
            console.log("   Testing product addition...");
            const productTx = await marketplace.addProduct(
                "Test Product",
                "This is a test product",
                ethers.utils.parseEther("0.1")
            );
            await productTx.wait();
            console.log("   ✅ Test product added");
            
            // Test get all products
            console.log("   Testing get all products...");
            const products = await marketplace.getAllProducts();
            console.log("   ✅ Products retrieved:", products.length);
            
        } catch (testError) {
            console.log("   ⚠️  Test functions failed (might be expected):", testError.message);
        }
        
        // Display deployment summary
        console.log("\n" + "=".repeat(60));
        console.log("🎉 DEPLOYMENT COMPLETE!");
        console.log("=".repeat(60));
        console.log("\n📊 Deployment Summary:");
        console.log("   Contract: NeoMarketplace (with Authentication)");
        console.log("   Address:  " + marketplace.address);
        console.log("   Network:  " + network.name);
        console.log("   Chain ID: " + network.chainId);
        console.log("   Deployer: " + deployer.address);
        console.log("   Time:     " + new Date().toLocaleString());
        
        console.log("\n🚀 Next Steps:");
        console.log("   1. Open http://localhost:8080 in browser");
        console.log("   2. Connect MetaMask to Hardhat Localhost");
        console.log("   3. Register as a user (Buyer/Seller/Both)");
        console.log("   4. Start using the marketplace!");
        
        console.log("\n👤 Test Credentials:");
        console.log("   - Wallet: " + deployer.address);
        console.log("   - Username: admin");
        console.log("   - Email: admin@neomarketplace.com");
        console.log("   - Role: Both (can buy and sell)");
        
        console.log("\n" + "=".repeat(60));
        
    } catch (error) {
        console.error("\n❌ DEPLOYMENT FAILED!");
        console.error("Error:", error.message);
        
        if (error.message.includes("insufficient funds")) {
            console.log("\n💡 Solution:");
            console.log("   1. Get test ETH from a faucet");
            console.log("   2. Or use localhost: npx hardhat node");
        }
        
        process.exit(1);
    }
}

// Execute main function
main()
    .then(() => process.exit(0))
    .catch((error) => {
        console.error(error);
        process.exit(1);
    });