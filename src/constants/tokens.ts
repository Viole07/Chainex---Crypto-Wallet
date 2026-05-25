import { TokenInfo } from "../types";

export const PRELOADED_TOKENS: Record<number, TokenInfo[]> = {
  // Ethereum Mainnet
  1: [
    {
      address: "0xdAC17F958D2ee523a2206206994597C13D831ec7",
      symbol: "USDT",
      name: "Tether USD",
      decimals: 6,
      logoUrl: "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xdAC17F958D2ee523a2206206994597C13D831ec7/logo.png",
      isCustom: false,
    },
    {
      address: "0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48",
      symbol: "USDC",
      name: "USD Coin",
      decimals: 6,
      logoUrl: "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48/logo.png",
      isCustom: false,
    },
    {
      address: "0x514910771AF9Ca656af840dff83E8264EcF986CA",
      symbol: "LINK",
      name: "Chainlink",
      decimals: 18,
      logoUrl: "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/ethereum/assets/0x514910771AF9Ca656af840dff83E8264EcF986CA/logo.png",
      isCustom: false,
    },
  ],
  // BNB Chain
  56: [
    {
      address: "0x55d398326f99059fF775485246999027B3197955",
      symbol: "USDT",
      name: "Tether USD",
      decimals: 18,
      logoUrl: "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/smartchain/assets/0x55d398326f99059fF775485246999027B3197955/logo.png",
      isCustom: false,
    },
    {
      address: "0x8AC76a51cc950d9822D68b83fE1Ad97B32CD580d",
      symbol: "USDC",
      name: "USD Coin",
      decimals: 18,
      logoUrl: "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/smartchain/assets/0x8AC76a51cc950d9822D68b83fE1Ad97B32CD580d/logo.png",
      isCustom: false,
    },
    {
      address: "0x40af3827F39D0EAcBF4A168F8D4ee52b13684cd6",
      symbol: "LINK",
      name: "Chainlink",
      decimals: 18,
      logoUrl: "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/smartchain/assets/0x40af3827F39D0EAcBF4A168F8D4ee52b13684cd6/logo.png",
      isCustom: false,
    },
  ],
  // Polygon Mainnet
  137: [
    {
      address: "0xc2132D05D31c914a87C6611C10748AEb04B58e8F",
      symbol: "USDT",
      name: "Tether USD",
      decimals: 6,
      logoUrl: "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/polygon/assets/0xc2132D05D31c914a87C6611C10748AEb04B58e8F/logo.png",
      isCustom: false,
    },
    {
      address: "0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359",
      symbol: "USDC",
      name: "USD Coin",
      decimals: 6,
      logoUrl: "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/polygon/assets/0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359/logo.png",
      isCustom: false,
    },
    {
      address: "0x53E0bca35eCE356BD5ddDFebb17C37890dd1e4a7",
      symbol: "LINK",
      name: "Chainlink",
      decimals: 18,
      logoUrl: "https://raw.githubusercontent.com/trustwallet/assets/master/blockchains/polygon/assets/0x53E0bca35eCE356BD5ddDFebb17C37890dd1e4a7/logo.png",
      isCustom: false,
    },
  ],
};
