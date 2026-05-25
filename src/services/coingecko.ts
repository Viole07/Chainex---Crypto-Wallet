import axios from 'axios';

// Map native token symbol to CoinGecko coin ID (used for caching keys/symbols)
const NATIVE_ID_MAP: Record<string, string> = {
  ETH: 'ethereum',
  SEPOLIAETH: 'ethereum',
  BNB: 'binancecoin',
  TBNB: 'binancecoin',
  POL: 'matic-network',
  MATIC: 'matic-network',
};

// In-memory cache to prevent spamming the backend (5 minute lifetime)
const cache: Record<string, { price: number; timestamp: number }> = {};
const CACHE_DURATION_MS = 5 * 60 * 1000;

function getCachedPrice(key: string): number | null {
  const cached = cache[key];
  if (cached && Date.now() - cached.timestamp < CACHE_DURATION_MS) {
    return cached.price;
  }
  return null;
}

function setCachedPrice(key: string, price: number) {
  cache[key] = { price, timestamp: Date.now() };
}

/**
 * Fetches spot price in USD for native currencies via our FastAPI proxy.
 */
export async function fetchNativePriceUsd(symbol: string): Promise<number> {
  const coinId = NATIVE_ID_MAP[symbol.toUpperCase()];
  if (!coinId) return 0;

  const cached = getCachedPrice(coinId);
  if (cached !== null) return cached;

  try {
    // Call our Python backend proxy endpoint
    const response = await axios.get('/api/prices/native', {
      params: { symbol: symbol.toUpperCase() }
    });

    const price = response.data?.price || 0;
    if (price > 0) {
      setCachedPrice(coinId, price);
    }
    return price;
  } catch (error) {
    console.error(`Local proxy native price fetch error for ${symbol}:`, error);
    const fallbacks: Record<string, number> = {
      ETH: 3100.0,
      SEPOLIAETH: 3100.0,
      BNB: 580.0,
      TBNB: 580.0,
      POL: 0.7,
      MATIC: 0.7,
    };
    return fallbacks[symbol.toUpperCase()] || 0;
  }
}

/**
 * Fetches spot price in USD for an ERC20 token by contract address via our FastAPI proxy.
 */
export async function fetchTokenPriceUsd(
  contractAddress: string,
  chainId: number
): Promise<number> {
  const addressLower = contractAddress.toLowerCase();
  const cacheKey = `${chainId}-${addressLower}`;
  const cached = getCachedPrice(cacheKey);
  if (cached !== null) return cached;

  try {
    // Call our Python backend proxy endpoint
    const response = await axios.get('/api/prices/tokens', {
      params: {
        contract_addresses: addressLower,
        chain_id: chainId
      }
    });

    const price = response.data?.[addressLower]?.usd || 0;
    if (price > 0) {
      setCachedPrice(cacheKey, price);
    }
    return price;
  } catch (error) {
    console.error(`Local proxy token price error for ${contractAddress} (Chain ${chainId}):`, error);
    return 0;
  }
}
