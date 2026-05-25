import { ethers } from 'ethers';
import { NetworkConfig, TokenInfo, TransactionRecord } from '../types';
import axios from 'axios';

export const NETWORKS: NetworkConfig[] = [
  {
    id: 'ethereum',
    name: 'Ethereum Mainnet',
    chainId: 1,
    rpcUrls: ['https://rpc.ankr.com/eth', 'https://eth.llamarpc.com', 'https://cloudflare-eth.com'],
    explorerUrl: 'https://etherscan.io',
    nativeCurrency: { name: 'Ether', symbol: 'ETH', decimals: 18 }
  },
  {
    id: 'sepolia',
    name: 'Sepolia Testnet',
    chainId: 11155111,
    rpcUrls: ['https://ethereum-sepolia-rpc.publicnode.com', 'https://rpc.ankr.com/eth_sepolia', 'https://gateway.tenderly.co/public/sepolia'],
    explorerUrl: 'https://sepolia.etherscan.io',
    nativeCurrency: { name: 'Sepolia Ether', symbol: 'SepoliaETH', decimals: 18 }
  },
  {
    id: 'bsc',
    name: 'BNB Smart Chain',
    chainId: 56,
    rpcUrls: ['https://bsc-dataseed.binance.org', 'https://rpc.ankr.com/bsc', 'https://binance.llamarpc.com'],
    explorerUrl: 'https://bscscan.com',
    nativeCurrency: { name: 'BNB', symbol: 'BNB', decimals: 18 }
  },
  {
    id: 'bsc-testnet',
    name: 'BSC Testnet',
    chainId: 97,
    rpcUrls: ['https://bsc-testnet-dataseed.binance.org', 'https://bsc-testnet.publicnode.com', 'https://rpc.ankr.com/bsc_testnet'],
    explorerUrl: 'https://testnet.bscscan.com',
    nativeCurrency: { name: 'Test BNB', symbol: 'tBNB', decimals: 18 }
  },
  {
    id: 'polygon',
    name: 'Polygon Mainnet',
    chainId: 137,
    rpcUrls: ['https://polygon-rpc.com', 'https://rpc.ankr.com/polygon', 'https://polygon.llamarpc.com'],
    explorerUrl: 'https://polygonscan.com',
    nativeCurrency: { name: 'POL', symbol: 'POL', decimals: 18 }
  }
];

const ERC20_ABI = [
  'function balanceOf(address owner) view returns (uint256)',
  'function decimals() view returns (uint8)',
  'function symbol() view returns (string)',
  'function name() view returns (string)',
  'function transfer(address to, uint256 value) returns (bool)'
];

const EXPLORER_API_URLS: Record<number, string> = {
  1: 'https://eth.blockscout.com/api',
  11155111: 'https://eth-sepolia.blockscout.com/api',
  56: 'https://bsc.blockscout.com/api',
  97: 'https://bsc-testnet.blockscout.com/api',
  137: 'https://polygon.blockscout.com/api'
};

/**
 * Returns a working JsonRpcProvider by testing primary and backup RPC URLs.
 */
export async function getProvider(chainId: number): Promise<ethers.JsonRpcProvider> {
  const network = NETWORKS.find((n) => n.chainId === chainId);
  if (!network) throw new Error(`Unsupported chain ID: ${chainId}`);

  for (const url of network.rpcUrls) {
    try {
      const provider = new ethers.JsonRpcProvider(url, undefined, { staticNetwork: true });
      // Fast check if RPC works
      await provider.getBlockNumber();
      return provider;
    } catch (e) {
      console.warn(`Failed connection to RPC ${url}:`, e);
    }
  }
  throw new Error(`All RPC endpoints failed for chain ${chainId}`);
}

/**
 * Fetches native currency balance for an address on a specific chain.
 */
export async function fetchNativeBalance(address: string, chainId: number): Promise<string> {
  try {
    const provider = await getProvider(chainId);
    const balance = await provider.getBalance(address);
    return ethers.formatEther(balance);
  } catch (error) {
    console.warn(`Failed to fetch native balance for chain ${chainId}, falling back to '0'. Error:`, error);
    return '0';
  }
}

/**
 * Fetches ERC20 token balance for an address.
 */
export async function fetchERC20Balance(
  address: string,
  tokenAddress: string,
  chainId: number
): Promise<string> {
  try {
    const provider = await getProvider(chainId);
    const contract = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
    const [balance, decimals] = await Promise.all([
      contract.balanceOf(address),
      contract.decimals()
    ]);
    return ethers.formatUnits(balance, decimals);
  } catch (error) {
    console.warn(`Failed to fetch ERC20 balance for ${tokenAddress} on chain ${chainId}, falling back to '0'. Error:`, error);
    return '0';
  }
}

/**
 * Queries and validates ERC20 token metadata.
 */
export async function fetchERC20Metadata(
  tokenAddress: string,
  chainId: number
): Promise<{ name: string; symbol: string; decimals: number }> {
  const provider = await getProvider(chainId);
  const contract = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
  const [name, symbol, decimals] = await Promise.all([
    contract.name(),
    contract.symbol(),
    contract.decimals()
  ]);
  return {
    name,
    symbol,
    decimals: Number(decimals)
  };
}

/**
 * Estimates gas for a native or token transaction.
 */
export async function estimateGasFee(
  chainId: number,
  tx: ethers.TransactionRequest
): Promise<{ gasLimit: bigint; gasPrice: bigint; totalGasFeeEth: string }> {
  try {
    const provider = await getProvider(chainId);
    const [gasLimitEstimate, feeData] = await Promise.all([
      provider.estimateGas(tx).catch(() => 21000n), // Default native gas limit fallback
      provider.getFeeData()
    ]);

    // Use gasPrice or maxFeePerGas if EIP-1559 is active, fallback to reasonable defaults
    const gasPrice = feeData.gasPrice || feeData.maxFeePerGas || ethers.parseUnits('30', 'gwei');
    const gasLimit = gasLimitEstimate + (gasLimitEstimate * 20n) / 100n; // Add 20% buffer for safety
    const totalGasFee = gasLimit * gasPrice;

    return {
      gasLimit,
      gasPrice,
      totalGasFeeEth: ethers.formatEther(totalGasFee)
    };
  } catch (error) {
    console.error('Error estimating gas:', error);
    // Safe fallback estimates
    const fallbackGasLimit = tx.data && tx.data !== '0x' ? 65000n : 21000n;
    const fallbackGasPrice = ethers.parseUnits('30', 'gwei');
    const totalGasFee = fallbackGasLimit * fallbackGasPrice;
    return {
      gasLimit: fallbackGasLimit,
      gasPrice: fallbackGasPrice,
      totalGasFeeEth: ethers.formatEther(totalGasFee)
    };
  }
}

/**
 * Returns a provider configured with RPC fallbacks.
 * Uses ethers.FallbackProvider for resilience.
 */
export function getFallbackProvider(rpcUrls: string[]): ethers.JsonRpcProvider | ethers.FallbackProvider {
  if (!rpcUrls || rpcUrls.length === 0) {
    throw new Error('No RPC URLs provided');
  }

  const configs = rpcUrls.map((url, index) => {
    const provider = new ethers.JsonRpcProvider(url, undefined, {
      staticNetwork: true,
    });
    return {
      provider,
      priority: index + 1,
      stallTimeout: 1500,
      weight: 1
    };
  });

  if (configs.length === 1) {
    return configs[0].provider;
  }

  return new ethers.FallbackProvider(configs);
}

/**
 * Queries and returns the formatted native token balance.
 */
export async function getNativeBalance(
  provider: ethers.Provider,
  address: string
): Promise<string> {
  try {
    const balance = await provider.getBalance(address);
    return ethers.formatEther(balance);
  } catch (error) {
    console.warn('Failed to get native balance, falling back to 0. Error:', error);
    return '0';
  }
}

/**
 * Queries balance of an ERC-20 token and formats it using token decimals.
 */
export async function getERC20Balance(
  provider: ethers.Provider,
  tokenAddress: string,
  walletAddress: string
): Promise<string> {
  try {
    const contract = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
    const [balance, decimals] = await Promise.all([
      contract.balanceOf(walletAddress) as Promise<bigint>,
      contract.decimals() as Promise<bigint | number>
    ]);
    return ethers.formatUnits(balance, Number(decimals));
  } catch (error) {
    console.warn(`Failed to get ERC20 balance for ${tokenAddress}, falling back to 0. Error:`, error);
    return '0';
  }
}

/**
 * Reads name, symbol, decimals of a token using standard ERC-20 ABI.
 */
export async function getTokenMetadata(
  provider: ethers.Provider,
  tokenAddress: string
): Promise<{ name: string; symbol: string; decimals: number }> {
  const contract = new ethers.Contract(tokenAddress, ERC20_ABI, provider);
  const [name, symbol, decimals] = await Promise.all([
    contract.name() as Promise<string>,
    contract.symbol() as Promise<string>,
    contract.decimals() as Promise<bigint | number>
  ]);
  return {
    name,
    symbol,
    decimals: Number(decimals)
  };
}

/**
 * Fetches transaction logs from block explorer for an address.
 */
export async function fetchTransactionHistory(
  address: string,
  chainId: number
): Promise<TransactionRecord[]> {
  const baseUrl = EXPLORER_API_URLS[chainId];
  if (!baseUrl) return [];

  try {
    const response = await axios.get(baseUrl, {
      params: {
        module: 'account',
        action: 'txlist',
        address,
        startblock: 0,
        endblock: 99999999,
        sort: 'desc',
        apikey: '' // Public fallback rate limits apply, but it works
      }
    });

    if (response.data.status !== '1' || !Array.isArray(response.data.result)) {
      return [];
    }

    const txs = response.data.result.slice(0, 15); // Get top 15 txs
    const currentNetwork = NETWORKS.find(n => n.chainId === chainId);
    const nativeSymbol = currentNetwork?.nativeCurrency.symbol || 'ETH';

    return txs.map((tx: any) => {
      const isSend = tx.from.toLowerCase() === address.toLowerCase();
      const status = tx.isError === '1' ? 'failed' : tx.txreceipt_status === '0' ? 'failed' : 'success';
      return {
        hash: tx.hash,
        from: tx.from,
        to: tx.to,
        amount: ethers.formatEther(tx.value),
        symbol: nativeSymbol,
        timestamp: Number(tx.timeStamp) * 1000,
        status,
        type: isSend ? 'send' : 'receive',
        chainId
      };
    });
  } catch (error) {
    console.warn(`Failed to fetch explorer transactions for chain ${chainId}:`, error);
    return [];
  }
}


