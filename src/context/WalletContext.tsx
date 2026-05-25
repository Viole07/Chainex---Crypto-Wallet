'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { NetworkConfig, TokenInfo, AssetBalance, WalletState, TransactionRecord } from '../types';
import { NETWORKS, fetchNativeBalance, fetchERC20Balance, fetchERC20Metadata, fetchTransactionHistory } from '../services/network';
import { fetchNativePriceUsd, fetchTokenPriceUsd } from '../services/coingecko';
import { 
  generateMnemonic as cryptoGenerateMnemonic,
  encryptPayload,
  decryptPayload,
  deriveWalletFromMnemonic
} from '../services/crypto';

export interface WalletContextType {
  wallet: WalletState | null;
  activeNetwork: NetworkConfig;
  balances: AssetBalance[];
  transactions: TransactionRecord[];
  isLoadingBalances: boolean;
  error: string | null;
  createWallet: (password: string) => Promise<string>;
  importWallet: (mnemonic: string, password: string) => Promise<void>;
  unlockWallet: (password: string) => Promise<void>;
  lockWallet: () => void;
  switchNetwork: (chainId: number) => void;
  addCustomToken: (address: string) => Promise<void>;
  addTransaction: (tx: Omit<TransactionRecord, 'timestamp'>) => void;
  updateTransactionStatus: (hash: string, status: 'success' | 'failed') => void;
  refreshBalances: () => Promise<void>;
  clearWallet: () => void; // For reset
}

const WalletContext = createContext<WalletContextType | undefined>(undefined);

const DEFAULT_TOKENS: Record<number, TokenInfo[]> = {
  1: [
    { address: '0xA0b86991c6218b36c1d19D4a2e9Eb0cE3606eB48', symbol: 'USDC', name: 'USD Coin', decimals: 6 },
    { address: '0xdAC17F958D2ee523a2206206994597C13D831ec7', symbol: 'USDT', name: 'Tether USD', decimals: 6 }
  ],
  11155111: [
    { address: '0x779877A7B0D9E8603169DdbD7836e478b4624789', symbol: 'LINK', name: 'ChainLink Token', decimals: 18 }
  ],
  56: [
    { address: '0x55d398326f99059fF775485246999027B3197955', symbol: 'USDT', name: 'Tether USD', decimals: 18 },
    { address: '0x8AC76a51cc950d9822D68b83fE1Ad97B32CD580d', symbol: 'USDC', name: 'USD Coin', decimals: 18 }
  ],
  97: [
    { address: '0x337610d27c682E347C9cD60BD4b3b107C9d34dDd', symbol: 'USDT', name: 'Tether USD', decimals: 18 }
  ],
  137: [
    { address: '0x3c499c542cEF5E3811e1192ce70d8cC03d5c3359', symbol: 'USDC', name: 'USD Coin', decimals: 6 },
    { address: '0xc2132D05D31c914a87C6611C10748AEb04B58e8F', symbol: 'USDT', name: 'Tether USD', decimals: 6 }
  ]
};

export const WalletProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [wallet, setWallet] = useState<WalletState | null>(null);
  const [activeNetwork, setActiveNetwork] = useState<NetworkConfig>(NETWORKS[0]);
  const [balances, setBalances] = useState<AssetBalance[]>([]);
  const [transactions, setTransactions] = useState<TransactionRecord[]>([]);
  const [customTokens, setCustomTokens] = useState<Record<number, TokenInfo[]>>({});
  const [isLoadingBalances, setIsLoadingBalances] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  // Load basic configurations from localStorage on mount
  useEffect(() => {
    const encrypted = localStorage.getItem('chainex_encrypted_wallet');
    const address = localStorage.getItem('chainex_address');
    if (encrypted && address) {
      setWallet({
        address,
        isLocked: true
      });
    }

    const savedTokens = localStorage.getItem('chainex_custom_tokens');
    if (savedTokens) {
      try {
        setCustomTokens(JSON.parse(savedTokens));
      } catch (e) {
        console.error('Failed to parse custom tokens from local storage', e);
      }
    }

    const savedTxs = localStorage.getItem('chainex_transactions');
    if (savedTxs) {
      try {
        setTransactions(JSON.parse(savedTxs));
      } catch (e) {
        console.error('Failed to parse transactions from local storage', e);
      }
    }

    const savedNetwork = localStorage.getItem('chainex_active_network');
    if (savedNetwork) {
      const net = NETWORKS.find(n => n.id === savedNetwork || n.chainId.toString() === savedNetwork);
      if (net) setActiveNetwork(net);
    }
  }, []);

  // Fetch balances for active network & active wallet address
  const refreshBalances = useCallback(async () => {
    if (!wallet || !wallet.address) return;
    setIsLoadingBalances(true);
    setError(null);
    try {
      const address = wallet.address;
      const chainId = activeNetwork.chainId;

      // 1. Fetch native balance and price
      let nativeBal = '0';
      let nativePrice = 0;
      try {
        const [bal, price] = await Promise.all([
          fetchNativeBalance(address, chainId),
          fetchNativePriceUsd(activeNetwork.nativeCurrency.symbol)
        ]);
        nativeBal = bal || '0';
        nativePrice = price || 0;
      } catch (err) {
        console.warn(`Failed to fetch native balance or price for chain ${chainId}:`, err);
      }

      const nativeAsset: AssetBalance = {
        token: {
          address: 'native',
          symbol: activeNetwork.nativeCurrency.symbol,
          name: activeNetwork.nativeCurrency.name,
          decimals: activeNetwork.nativeCurrency.decimals
        },
        balance: nativeBal,
        priceUsd: nativePrice,
        balanceUsd: (Number(nativeBal) * nativePrice)
      };

      // 2. Fetch token balances (default + custom)
      const tokenList = [
        ...(DEFAULT_TOKENS[chainId] || []),
        ...(customTokens[chainId] || [])
      ];

      const tokenBalancesPromises = tokenList.map(async (token) => {
        let bal = '0';
        let price = 0;
        try {
          const [tokenBal, tokenPrice] = await Promise.all([
            fetchERC20Balance(address, token.address, chainId),
            fetchTokenPriceUsd(token.address, chainId)
          ]);
          bal = tokenBal || '0';
          price = tokenPrice || 0;
        } catch (e) {
          console.warn(`Error loading balance for token ${token.symbol}:`, e);
        }

        return {
          token,
          balance: bal,
          priceUsd: price,
          balanceUsd: (Number(bal) * price)
        };
      });

      const resolvedTokens = await Promise.all(tokenBalancesPromises);
      setBalances([nativeAsset, ...resolvedTokens]);

      // 3. Fetch transaction history from block explorer API
      try {
        const history = await fetchTransactionHistory(address, chainId);
        if (history && history.length > 0) {
          setTransactions(prev => {
            // Keep locally-initiated pending transactions
            const localPending = prev.filter(tx => tx.status === 'pending' && tx.chainId === chainId);
            const combined = [...localPending, ...history];
            
            // Deduplicate by transaction hash
            const unique = combined.filter((tx, index, self) => 
              self.findIndex(t => t.hash === tx.hash) === index
            );
            return unique;
          });
        }
      } catch (err) {
        console.warn('Failed to load transaction history from explorer:', err);
      }
    } catch (e: any) {
      setError(e.message || 'Failed to fetch portfolio balances');
    } finally {
      setIsLoadingBalances(false);
    }
  }, [wallet?.address, activeNetwork, customTokens]);

  // Refresh balances whenever wallet address or network changes
  useEffect(() => {
    if (wallet && !wallet.isLocked && wallet.address) {
      refreshBalances();
    } else {
      setBalances([]);
    }
  }, [wallet?.address, wallet?.isLocked, activeNetwork, refreshBalances]);

  // Onboarding: Create wallet
  const createWallet = async (password: string): Promise<string> => {
    setError(null);
    try {
      const mnemonic = cryptoGenerateMnemonic();
      const derived = deriveWalletFromMnemonic(mnemonic);
      
      const encrypted = encryptPayload(mnemonic, password);
      localStorage.setItem('chainex_encrypted_wallet', encrypted);
      localStorage.setItem('chainex_address', derived.address);
      
      setWallet({
        address: derived.address,
        isLocked: false,
        mnemonic,
        privateKey: derived.privateKey
      });

      return mnemonic;
    } catch (e: any) {
      setError(e.message || 'Failed to create wallet');
      throw e;
    }
  };

  // Onboarding: Import wallet from mnemonic
  const importWallet = async (mnemonic: string, password: string): Promise<void> => {
    setError(null);
    try {
      const derived = deriveWalletFromMnemonic(mnemonic);
      
      const encrypted = encryptPayload(mnemonic.trim(), password);
      localStorage.setItem('chainex_encrypted_wallet', encrypted);
      localStorage.setItem('chainex_address', derived.address);
      
      setWallet({
        address: derived.address,
        isLocked: false,
        mnemonic: mnemonic.trim(),
        privateKey: derived.privateKey
      });
    } catch (e: any) {
      setError(e.message || 'Failed to import wallet. Ensure mnemonic is correct.');
      throw e;
    }
  };

  // Unlock Wallet
  const unlockWallet = async (password: string): Promise<void> => {
    setError(null);
    try {
      const encrypted = localStorage.getItem('chainex_encrypted_wallet');
      if (!encrypted) throw new Error('No encrypted wallet payload found in local storage');
      
      const mnemonic = decryptPayload(encrypted, password);
      const derived = deriveWalletFromMnemonic(mnemonic);

      setWallet({
        address: derived.address,
        isLocked: false,
        mnemonic,
        privateKey: derived.privateKey
      });
    } catch (e: any) {
      setError('Invalid password. Please try again.');
      throw e;
    }
  };

  // Lock Wallet
  const lockWallet = () => {
    if (wallet) {
      setWallet({
        address: wallet.address,
        isLocked: true
      });
    }
  };

  // Switch Active Network
  const switchNetwork = (chainId: number) => {
    const net = NETWORKS.find(n => n.chainId === chainId);
    if (net) {
      setActiveNetwork(net);
      localStorage.setItem('chainex_active_network', net.id);
    }
  };

  // Add Custom Token
  const addCustomToken = async (address: string): Promise<void> => {
    if (!ethers.isAddress(address)) {
      throw new Error('Invalid contract address format');
    }
    
    setError(null);
    const chainId = activeNetwork.chainId;
    
    // Check if token already exists in defaults or custom
    const existing = [
      ...(DEFAULT_TOKENS[chainId] || []),
      ...(customTokens[chainId] || [])
    ].find(t => t.address.toLowerCase() === address.toLowerCase());

    if (existing) {
      throw new Error('Token already added');
    }

    try {
      const metadata = await fetchERC20Metadata(address, chainId);
      const newToken: TokenInfo = {
        address,
        symbol: metadata.symbol,
        name: metadata.name,
        decimals: metadata.decimals,
        isCustom: true
      };

      const updatedCustom = {
        ...customTokens,
        [chainId]: [...(customTokens[chainId] || []), newToken]
      };

      setCustomTokens(updatedCustom);
      localStorage.setItem('chainex_custom_tokens', JSON.stringify(updatedCustom));
      
      // Refresh balances immediately to fetch the new token balance
      setTimeout(() => {
        refreshBalances();
      }, 200);
    } catch (e: any) {
      throw new Error('Failed to query token metadata. Is the address correct on this network?');
    }
  };

  // Add Transaction to Log
  const addTransaction = (tx: Omit<TransactionRecord, 'timestamp'>) => {
    const newTx: TransactionRecord = {
      ...tx,
      timestamp: Date.now()
    };
    const updated = [newTx, ...transactions];
    setTransactions(updated);
    localStorage.setItem('chainex_transactions', JSON.stringify(updated));
  };

  // Update transaction status
  const updateTransactionStatus = (hash: string, status: 'success' | 'failed') => {
    const updated = transactions.map(tx => tx.hash === hash ? { ...tx, status } : tx);
    setTransactions(updated);
    localStorage.setItem('chainex_transactions', JSON.stringify(updated));
  };

  // Reset wallet completely
  const clearWallet = () => {
    localStorage.removeItem('chainex_encrypted_wallet');
    localStorage.removeItem('chainex_address');
    localStorage.removeItem('chainex_transactions');
    localStorage.removeItem('chainex_custom_tokens');
    setWallet(null);
    setBalances([]);
    setTransactions([]);
    setCustomTokens({});
    setError(null);
  };

  return (
    <WalletContext.Provider
      value={{
        wallet,
        activeNetwork,
        balances,
        transactions,
        isLoadingBalances,
        error,
        createWallet,
        importWallet,
        unlockWallet,
        lockWallet,
        switchNetwork,
        addCustomToken,
        addTransaction,
        updateTransactionStatus,
        refreshBalances,
        clearWallet
      }}
    >
      {children}
    </WalletContext.Provider>
  );
};

export const useWallet = () => {
  const context = useContext(WalletContext);
  if (context === undefined) {
    throw new Error('useWallet must be used within a WalletProvider');
  }
  return context;
};
