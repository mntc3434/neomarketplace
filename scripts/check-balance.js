// scripts/check-balance.js
async function main() {
  const [account] = await ethers.getSigners();
  console.log("Account:", account.address);
  
  const balance = await account.getBalance();
  console.log("Balance:", ethers.utils.formatEther(balance), "ETH");
}

main().catch(console.error);