import { TokenInfo } from "../types";
import { PRELOADED_TOKENS } from "../constants/tokens";

const STORAGE_KEY_PREFIX = "chainex_custom_tokens_";

/**
 * Retrieves the custom tokens added by the user for a specific chainId from LocalStorage.
 * Handles SSR environments where localStorage is not defined.
 *
 * @param chainId - The active chain's ID
 */
export function getCustomTokens(chainId: number): TokenInfo[] {
  if (typeof window === "undefined") {
    return [];
  }
  
  try {
    const key = `${STORAGE_KEY_PREFIX}${chainId}`;
    const data = localStorage.getItem(key);
    if (!data) {
      return [];
    }

    const parsed = JSON.parse(data);
    if (Array.isArray(parsed)) {
      return parsed.map((token: any) => ({
        ...token,
        isCustom: true,
      }));
    }
  } catch (error) {
    console.error(`Failed to parse custom tokens for chain ${chainId} from localStorage:`, error);
  }
  
  return [];
}

/**
 * Saves a new or updates an existing custom token in LocalStorage for a specific chainId.
 * Normalizes token address, checks for duplicates, and marks it as isCustom.
 *
 * @param chainId - The active chain's ID
 * @param token - Token details to be saved
 */
export function saveCustomToken(chainId: number, token: TokenInfo): void {
  if (typeof window === "undefined") {
    return;
  }

  try {
    const key = `${STORAGE_KEY_PREFIX}${chainId}`;
    const customTokens = getCustomTokens(chainId);

    // Normalize addresses
    const inputAddress = token.address.toLowerCase();

    // Check if token is already in the preloaded list
    const preloadedList = PRELOADED_TOKENS[chainId] || [];
    const isPreloaded = preloadedList.some((t) => t.address.toLowerCase() === inputAddress);
    if (isPreloaded) {
      console.warn(`Token with address ${token.address} is already a preloaded token for chain ${chainId}.`);
      return;
    }

    // Check if token already exists in custom tokens
    const existingIndex = customTokens.findIndex((t) => t.address.toLowerCase() === inputAddress);

    const tokenToSave: TokenInfo = {
      ...token,
      isCustom: true,
    };

    if (existingIndex !== -1) {
      // Update token details
      customTokens[existingIndex] = tokenToSave;
    } else {
      // Add new custom token
      customTokens.push(tokenToSave);
    }

    localStorage.setItem(key, JSON.stringify(customTokens));
  } catch (error) {
    console.error(`Failed to save custom token for chain ${chainId} to localStorage:`, error);
  }
}

/**
 * Gets the combined list of preloaded standard tokens and user-saved custom tokens for a specific chainId.
 *
 * @param chainId - The active chain's ID
 */
export function getAllTokensForChain(chainId: number): TokenInfo[] {
  const preloaded = PRELOADED_TOKENS[chainId] || [];
  const custom = getCustomTokens(chainId);
  return [...preloaded, ...custom];
}
