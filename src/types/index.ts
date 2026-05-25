export interface NetworkConfig {
  id: string;
  name: string;
  chainId: number;
  rpcUrls: string[];
  explorerUrl: string;
  nativeCurrency: {
    name: string;
    symbol: string;
    decimals: number;
  };
}

export interface TokenInfo {
  address: string;
  symbol: string;
  name: string;
  decimals: number;
  logoUrl?: string;
  isCustom?: boolean;
}

export interface AssetBalance {
  token: TokenInfo;
  balance: string; // Formatted display balance
  priceUsd: number | null;
  balanceUsd: number | null;
}

export interface WalletState {
  address: string;
  isLocked: boolean;
  mnemonic?: string;
  privateKey?: string;
}

export interface TransactionRecord {
  hash: string;
  from: string;
  to: string;
  amount: string;
  symbol: string;
  timestamp: number;
  status: 'pending' | 'success' | 'failed';
  type: 'send' | 'receive';
  chainId: number;
}
