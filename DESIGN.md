# Chainex System Design Document

This document outlines the software architecture, folder structure, component hierarchy, and multi-chain execution architecture for **Chainex**, a secure, non-custodial multi-chain wallet and portfolio manager.

---

## 1. Folder Structure

```
/ (Project Root)
├── DESIGN.md (This file)
├── .env.local (CoinGecko API configurations)
├── package.json
├── tsconfig.json
├── tailwind.config.ts
└── src/
    ├── app/
    │   ├── layout.tsx (Root layout with providers)
    │   └── page.tsx (Dashboard Home Page)
    ├── components/
    │   ├── ui/
    │   │   ├── Button.tsx (Glassmorphic Button)
    │   │   ├── Card.tsx (Glassmorphic Card)
    │   │   ├── Input.tsx (Glassmorphic Input field)
    │   │   ├── Select.tsx (Glassmorphic Select/Dropdown)
    │   │   └── Modal.tsx (Interactive glassmorphic overlay)
    │   ├── WalletCore.tsx (Creation, restoration, and AES encryption prompts)
    │   ├── NetworkSwitcher.tsx (Active network manager)
    │   ├── AssetList.tsx (Native & ERC-20 asset table + add custom token)
    │   ├── SendTransaction.tsx (Interactive sender panel + gas checker)
    │   └── TransactionHistory.tsx (Transaction log with explorer links)
    ├── services/
    │   ├── crypto.ts (Mnemonic generation, BIP44 key derivation via Ethers, AES-256)
    │   ├── network.ts (Ethers Provider interface with RPC fallbacks, token balances, gas estimation)
    │   └── coingecko.ts (Token spot price fetcher with custom API key headers)
    ├── context/
    │   └── WalletContext.tsx (React state context holding in-memory wallet details and network configs)
    ├── hooks/
    │   └── useWallet.ts (React Hook to consume WalletContext)
    └── types/
        └── index.ts (TypeScript interface declarations for Wallets, Transactions, and Networks)
```

---

## 2. Component Hierarchy

```
Root Layout (layout.tsx)
 └── WalletProvider (WalletContext.tsx)
      └── QueryClientProvider (react-query)
           └── Dashboard Layout (page.tsx)
                ├── Header
                │    ├── Logo / Brand (Chainex)
                │    └── NetworkSwitcher (Select network, connect state indicator)
                ├── Main Content Grid (Grid: Left 2/3 - portfolio; Right 1/3 - operations)
                │    ├── Left Pane
                │    │    ├── BalanceSummaryCard (Aggregate USD value + portfolio breakdowns)
                │    │    ├── AssetList (Native balance, preloaded tokens, custom token addition modal)
                │    │    └── TransactionHistory (Date, type, amount, block explorer link)
                │    └── Right Pane
                │         ├── WalletCore (Mnemonic generation / Import Wallet / AES Password Unlock)
                │         └── SendTransaction (Recipient address, amount, asset selector, validation warnings)
```

---

## 3. Multi-Chain Execution Architecture

### 3.1 Network Details
We support three EVM-compatible networks with fallback RPCs:
1. **Ethereum Mainnet** (Chain ID: `1`)
   - Primary RPC: `https://cloudflare-eth.com`
   - Backup RPCs: `https://rpc.ankr.com/eth`, `https://eth.llamarpc.com`
   - Currency Symbol: `ETH`
   - Explorer: `https://etherscan.io`
2. **BNB Chain** (Chain ID: `56`)
   - Primary RPC: `https://bsc-dataseed.binance.org`
   - Backup RPCs: `https://rpc.ankr.com/bsc`, `https://binance.llamarpc.com`
   - Currency Symbol: `BNB`
   - Explorer: `https://bscscan.com`
3. **Polygon Mainnet** (Chain ID: `137`)
   - Primary RPC: `https://polygon-rpc.com`
   - Backup RPCs: `https://rpc.ankr.com/polygon`, `https://polygon.llamarpc.com`
   - Currency Symbol: `MATIC`
   - Explorer: `https://polygonscan.com`

### 3.2 State Management Flow
A custom React Context (`WalletContext`) will act as the single source of truth for the entire client lifecycle:
- **Active Network**: Tracks the active network selection. When updated, it initializes a new JSON-RPC provider.
- **Provider Instance**: `ethers.FallbackProvider` or a custom failover `ethers.JsonRpcProvider` instantiated using the current network's RPC URLs.
- **Decrypted Wallet Instance**: In-memory `ethers.HDNodeWallet` or `ethers.Wallet`. If locked, this is `null`.
- **Encrypted Local Storage Key**: Stores `encryptedWallet` payload. Never plain text.
- **Balances State**: A dictionary tracking native and token balances.

### 3.3 Transaction Validation Flow

```
User enters Recipient & Amount 
       ↓
Validate Recipient EVM address (ethers.isAddress)
       ↓
Select asset (Native or ERC-20)
       ↓
Query native balance (for gas payment) & target asset balance
       ↓
Estimate gas limit & retrieve current gas price (provider.getFeeData)
       ↓
Calculate transaction cost:
   - For Native: cost = sending_amount + gas_fee
   - For Token: cost = gas_fee (native) AND token_balance >= sending_amount
       ↓
If native balance < gas_fee OR token_balance < sending_amount:
   Display Error/Block Send
Else:
   Enable "Confirm Send" Button (Triggers sign and broadcast)
```

### 3.4 Key Security & Cryptography Workflow

```
[Create Wallet]
Generate 12-Word Mnemonic (using ethers.Mnemonic.entropyToPhrase)
       ↓
Prompt user for password
       ↓
Encrypt Mnemonic using AES-256 (crypto-js) with user password
       ↓
Save Encrypted Payload to LocalStorage

[Unlock Wallet]
Retrieve Encrypted Payload from LocalStorage
       ↓
Prompt user for password
       ↓
Decrypt Mnemonic (crypto-js)
       ↓
Derive HDWallet Node (path: m/44'/60'/0'/0/0 via ethers.HDNodeWallet.fromMnemonic)
       ↓
Store Wallet Instance in Context Memory (Session State only)
```
