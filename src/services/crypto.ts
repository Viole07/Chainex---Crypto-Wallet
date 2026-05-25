import { ethers } from 'ethers';
import CryptoJS from 'crypto-js';

export interface DerivedWallet {
  address: string;
  privateKey: string;
  publicKey: string;
}

export interface EncryptedWalletData {
  encryptedMnemonic: string;
  address: string;
}

const LOCAL_STORAGE_KEY = 'chainex_encrypted_wallet';

/**
 * Generates a random 12-word mnemonic phrase.
 * Uses Ethers v6 native capabilities: ethers.Mnemonic.entropyToPhrase(ethers.randomBytes(16))
 */
export function generateMnemonic(): string {
  const entropy = ethers.randomBytes(16);
  return ethers.Mnemonic.entropyToPhrase(entropy);
}

/**
 * Validates whether a given mnemonic phrase is a valid 12-word EVM mnemonic.
 * Uses Ethers v6 native capabilities: ethers.Mnemonic.isValidMnemonic
 */
export function validateMnemonic(phrase: string): boolean {
  if (!phrase) return false;
  const cleanPhrase = phrase.trim().replace(/\s+/g, ' ');
  return ethers.Mnemonic.isValidMnemonic(cleanPhrase);
}

/**
 * Derives a standard EVM wallet (address, private key, public key) from a mnemonic phrase
 * using the standard path m/44'/60'/0'/0/0.
 */
export function deriveWalletFromMnemonic(phrase: string): DerivedWallet {
  const cleanPhrase = phrase.trim().replace(/\s+/g, ' ');
  const mnemonicInstance = ethers.Mnemonic.fromPhrase(cleanPhrase);
  const wallet = ethers.HDNodeWallet.fromMnemonic(mnemonicInstance, "m/44'/60'/0'/0/0");
  
  return {
    address: wallet.address,
    privateKey: wallet.privateKey,
    publicKey: wallet.publicKey,
  };
}

/**
 * Encrypts a plaintext payload (mnemonic or private key) using AES-256 (crypto-js)
 * and a user-provided password.
 */
export function encryptPayload(payload: string, password: string): string {
  if (!payload || !password) {
    throw new Error('Payload and password are required for encryption');
  }
  return CryptoJS.AES.encrypt(payload.trim(), password).toString();
}

/**
 * Decrypts an AES-256 ciphertext payload using a user-provided password.
 */
export function decryptPayload(encryptedPayload: string, password: string): string {
  if (!encryptedPayload || !password) {
    throw new Error('Encrypted payload and password are required for decryption');
  }
  const bytes = CryptoJS.AES.decrypt(encryptedPayload, password);
  const decrypted = bytes.toString(CryptoJS.enc.Utf8);
  if (!decrypted) {
    throw new Error('Invalid password or corrupted data');
  }
  return decrypted;
}

/**
 * Saves the encrypted mnemonic and public address to LocalStorage under 'chainex_encrypted_wallet'.
 */
export function saveEncryptedWallet(encryptedMnemonic: string, address: string): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    const data: EncryptedWalletData = { encryptedMnemonic, address };
    window.localStorage.setItem(LOCAL_STORAGE_KEY, JSON.stringify(data));
  }
}

/**
 * Retrieves the saved encrypted wallet data from LocalStorage.
 * Returns null if not found.
 */
export function getEncryptedWallet(): EncryptedWalletData | null {
  if (typeof window !== 'undefined' && window.localStorage) {
    const dataStr = window.localStorage.getItem(LOCAL_STORAGE_KEY);
    if (!dataStr) return null;
    try {
      return JSON.parse(dataStr) as EncryptedWalletData;
    } catch (e) {
      console.error('Failed to parse encrypted wallet data from LocalStorage:', e);
      return null;
    }
  }
  return null;
}

/**
 * Removes the saved encrypted wallet data from LocalStorage.
 */
export function clearEncryptedWallet(): void {
  if (typeof window !== 'undefined' && window.localStorage) {
    window.localStorage.removeItem(LOCAL_STORAGE_KEY);
  }
}
