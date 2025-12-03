require("@nomiclabs/hardhat-waffle");
require("@nomiclabs/hardhat-ethers");
require("dotenv").config();

module.exports = {
  solidity: {
    version: "0.8.19",
    settings: {
      optimizer: {
        enabled: true,
        runs: 200
      }
    }
  },
  
  networks: {
    // Hardhat local network (for testing)
    hardhat: {
      chainId: 31337,
      // Give test accounts some ETH
      accounts: {
        mnemonic: "test test test test test test test test test test test junk",
        initialIndex: 0,
        accountsBalance: "10000000000000000000000" // 10000 ETH each
      }
    },
    
    // Localhost network
    localhost: {
      url: "http://127.0.0.1:8545",
      chainId: 31337
    },
    
    // Sepolia Testnet - CORRECTED URL
    sepolia: {
      url: "https://sepolia.infura.io/v3/2160f67293e745118d8a8cd7472afeef", // Fixed Sepolia URL
      accounts: ["632f15cf91d5df45198693afd1d06b7c082fb6c5e511b6b3927db63ceb4ea24a"],
      chainId: 11155111,
      gasPrice: 20000000000, // 20 gwei
    },
    
    // Mainnet (using your current URL)
    mainnet: {
      url: "https://mainnet.infura.io/v3/2160f67293e745118d8a8cd7472afeef",
      accounts: ["632f15cf91d5df45198693afd1d06b7c082fb6c5e511b6b3927db63ceb4ea24a"],
      chainId: 1,
      gasPrice: 50000000000, // 50 gwei for mainnet
    }
  },
  
  // Etherscan verification
  etherscan: {
    apiKey: "AMZKXBBIEVWBE52TZV695G461A9V6SUBHM"
  },
  
  // Gas reporter (optional)
  gasReporter: {
    enabled: true,
    currency: "USD",
    coinmarketcap: process.env.COINMARKETCAP_API_KEY || "",
    token: "ETH",
  },
  
  // Path configurations
  paths: {
    sources: "./contracts",
    tests: "./test",
    cache: "./cache",
    artifacts: "./artifacts",
  },
  
  // Mocha testing configuration
  mocha: {
    timeout: 40000
  }
};