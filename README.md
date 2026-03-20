# Solana Airdrop Tool 🚀

A powerful and user-friendly web application for creating SPL tokens and performing batch airdrops on the Solana blockchain.

![Solana](https://img.shields.io/badge/Solana-black?style=for-the-badge&logo=solana&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-000000?style=for-the-badge&logo=nextdotjs&logoColor=white)
![TypeScript](https://img.shields.io/badge/TypeScript-007ACC?style=for-the-badge&logo=typescript&logoColor=white)
![License](https://img.shields.io/badge/License-MIT-green.svg?style=for-the-badge)

## ✨ Features

- **SPL Token Creation**: Easily create your own Solana token with custom decimals.
- **Metaplex Metadata**: Add name, symbol, and image to your tokens using the Metaplex standard.
- **Token Minting**: Mint new tokens directly to your wallet.
- **Batch Airdrop Tool**: Send tokens to multiple addresses at once with transaction batching to save on time and complexity.
- **Real-time Progress**: Track your airdrop status with live feedback.
- **Wallet Integration**: Supports popular Solana wallets via `@solana/wallet-adapter`.

## 🛠 Tech Stack

- **Framework**: [Next.js 15+](https://nextjs.org/) (App Router)
- **Blockchain Library**: [`@solana/web3.js`](https://solana-labs.github.io/solana-web3.js/)
- **Token Standard**: [`@solana/spl-token`](https://spl.solana.com/token)
- **Metadata**: [`@metaplex-foundation/umi`](https://github.com/metaplex-foundation/umi) & [`mpl-token-metadata`](https://github.com/metaplex-foundation/mpl-token-metadata)
- **Styling**: Tailwind CSS

## 🚀 Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18 or higher)
- A Solana wallet (e.g., Phantom, Solflare)
- Some SOL for transaction fees (on Devnet or Mainnet)

### Installation

1. **Clone the repository**:
   ```bash
   git clone https://github.com/your-username/solana-airdrop-tool.git
   cd solana-airdrop-tool
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Run the development server**:
   ```bash
   npm run dev
   ```

4. **Open the app**:
   Navigate to [http://localhost:3000](http://localhost:3000) in your browser.

## 📖 Usage

### 1. Connect Wallet
Click the "Connect Wallet" button to link your Solana wallet. Ensure you are on the correct network (Devnet is recommended for testing).

### 2. Create a Token
- Go to the **Create Token** section.
- Specify the number of **decimals**.
- Add metadata (Name, Symbol, Image URL).
- Sign the transaction to create your Mint account and Metadata.

### 3. Mint Tokens
- Enter the Mint address of your token.
- Specify the amount you want to mint.
- Sign the transaction to receive tokens in your wallet.

### 4. Perform an Airdrop
- Enter the list of recipient addresses (one per line).
- Specify the amount of tokens each address should receive.
- Click "Send Airdrop". The tool will automatically batch transactions for efficiency.

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🤝 Contributing

Contributions are welcome! Please feel free to submit a Pull Request.

---

Built with ❤️ for the Solana Community.
