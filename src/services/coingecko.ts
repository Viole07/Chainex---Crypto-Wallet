import axios from 'axios';

const COINGECKO_API_KEY = 
  process.env.NEXT_PUBLIC_COINGECKO_API_KEY || 
  process.env.COINGECKO_API_KEY || 
  '';

const isPro = COINGECKO_API_KEY && !COINGECKO_API_KEY.startsWith('CG-');
const BASE_URL = COINGECKO_API_KEY
  ? isPro
    ? 'https://pro-api.coingecko.com/api/v3'
    : 'https://api.coingecko.com/api/v3'
  : 'https://api.coingecko.com/api/v3';

// Map chainId to CoinGecko platform ID
const PLATFORM_MAP: Record<number, string> = {
  1: 'ethereum',
  11155111: 'ethereum',
  56: 'binance-smart-chain',
  97: 'binance-smart-chain',
  137: 'polygon-pos',
};

// Map native token symbol to CoinGecko coin ID
const NATIVE_ID_MAP: Record<string, string> = {
  ETH: 'ethereum',
  SEPOLIAETH: 'ethereum',
  BNB: 'binancecoin',
  TBNB: 'binancecoin',
  POL: 'matic-network',
  MATIC: 'matic-network',
};

// Simple in-memory cache to prevent hitting rate limits too fast (5 minute lifetime)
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
 * Gets HTTP headers for CoinGecko API request.
 */
function getHeaders() {
  if (!COINGECKO_API_KEY) return {};
  return {
    [isPro ? 'x-cg-pro-api-key' : 'x-cg-demo-api-key']: COINGECKO_API_KEY,
  };
}

/**
 * Fetches spot price in USD for native currencies.
 */
export async function fetchNativePriceUsd(symbol: string): Promise<number> {
  const coinId = NATIVE_ID_MAP[symbol.toUpperCase()];
  if (!coinId) return 0;

  const cached = getCachedPrice(coinId);
  if (cached !== null) return cached;

  try {
    const response = await axios.get(`${BASE_URL}/simple/price`, {
      params: {
        ids: coinId,
        vs_currencies: 'usd',
      },
      headers: getHeaders(),
    });

    const price = response.data[coinId]?.usd || 0;
    if (price > 0) {
      setCachedPrice(coinId, price);
    }
    return price;
  } catch (error) {
    console.error(`CoinGecko native price fetch error for ${symbol}:`, error);
    // Return mock values if API fails to prevent empty UI
    const fallbacks: Record<string, number> = {
      ETH: 3100.0,
      BNB: 580.0,
      POL: 0.7,
      MATIC: 0.7,
    };
    return fallbacks[symbol.toUpperCase()] || 0;
  }
}

/**
 * Fetches spot price in USD for an ERC20 token by contract address.
 */
export async function fetchTokenPriceUsd(
  contractAddress: string,
  chainId: number
): Promise<number> {
  const platform = PLATFORM_MAP[chainId];
  if (!platform) return 0;

  const addressLower = contractAddress.toLowerCase();
  const cacheKey = `${chainId}-${addressLower}`;
  const cached = getCachedPrice(cacheKey);
  if (cached !== null) return cached;

  try {
    const response = await axios.get(
      `${BASE_URL}/simple/token_price/${platform}`,
      {
        params: {
          contract_addresses: addressLower,
          vs_currencies: 'usd',
        },
        headers: getHeaders(),
      }
    );

    const price = response.data[addressLower]?.usd || 0;
    if (price > 0) {
      setCachedPrice(cacheKey, price);
    }
    return price;
  } catch (error) {
    console.error(`CoinGecko token price error for ${contractAddress} (Chain ${chainId}):`, error);
    return 0;
  }
}
