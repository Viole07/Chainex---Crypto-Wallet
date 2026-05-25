import { 
  generateMnemonic, 
  validateMnemonic, 
  deriveWalletFromMnemonic, 
  encryptPayload, 
  decryptPayload,
  saveEncryptedWallet,
  getEncryptedWallet,
  clearEncryptedWallet
} from './src/services/crypto';

async function runTests() {
  console.log('--- Starting Chainex Crypto Module Tests ---');

  // Test 1: Generate Mnemonic
  console.log('\nTest 1: Generating Mnemonic...');
  const mnemonic = generateMnemonic();
  console.log('Generated Mnemonic:', mnemonic);
  const words = mnemonic.split(' ');
  console.log('Word count:', words.length);
  if (words.length !== 12) {
    throw new Error('Generated mnemonic should have exactly 12 words');
  }

  // Test 2: Validate Mnemonic
  console.log('\nTest 2: Validating Mnemonic...');
  const isValidSelf = validateMnemonic(mnemonic);
  console.log('Is self generated valid?', isValidSelf);
  if (!isValidSelf) {
    throw new Error('Generated mnemonic is invalid');
  }

  const isValidInvalid = validateMnemonic('invalid words here that do not make a mnemonic');
  console.log('Is random phrase valid?', isValidInvalid);
  if (isValidInvalid) {
    throw new Error('Invalid mnemonic was validated as true');
  }

  // Test 3: Derive Wallet
  console.log('\nTest 3: Deriving Wallet...');
  const wallet = deriveWalletFromMnemonic(mnemonic);
  console.log('Derived Address:', wallet.address);
  console.log('Derived Private Key:', wallet.privateKey ? `${wallet.privateKey.substring(0, 10)}...` : 'undefined');
  console.log('Derived Public Key:', wallet.publicKey ? `${wallet.publicKey.substring(0, 20)}...` : 'undefined');
  
  if (!wallet.address || !wallet.privateKey || !wallet.publicKey) {
    throw new Error('Wallet derivation missing address, privateKey or publicKey');
  }

  // Test 4: Encryption and Decryption
  console.log('\nTest 4: Encrypting and Decrypting Mnemonic...');
  const password = 'SecurePassword123!';
  const encryptedMnemonic = encryptPayload(mnemonic, password);
  console.log('Encrypted payload:', `${encryptedMnemonic.substring(0, 30)}...`);

  const decryptedMnemonic = decryptPayload(encryptedMnemonic, password);
  console.log('Decrypted phrase matches original?', decryptedMnemonic === mnemonic);
  if (decryptedMnemonic !== mnemonic) {
    throw new Error('Decrypted mnemonic does not match original');
  }

  // Test 4b: Wrong Password check
  try {
    decryptPayload(encryptedMnemonic, 'WrongPassword');
    throw new Error('Should have failed decryption with wrong password');
  } catch (e: any) {
    console.log('Wrong password decryption failed as expected:', e.message);
  }

  // Test 5: LocalStorage Helpers Mocking / Checking
  console.log('\nTest 5: Checking LocalStorage helpers...');
  // Since we are running in Node, window.localStorage is undefined.
  // Let's mock it to test the functions!
  const mockStorage: Record<string, string> = {};
  (global as any).window = {
    localStorage: {
      setItem: (key: string, value: string) => { mockStorage[key] = value; },
      getItem: (key: string) => mockStorage[key] || null,
      removeItem: (key: string) => { delete mockStorage[key]; }
    }
  };

  saveEncryptedWallet(encryptedMnemonic, wallet.address);
  console.log('Saved to mock LocalStorage.');
  
  const retrieved = getEncryptedWallet();
  console.log('Retrieved wallet data:', retrieved);
  if (!retrieved || retrieved.encryptedMnemonic !== encryptedMnemonic || retrieved.address !== wallet.address) {
    throw new Error('Retrieved data does not match saved data');
  }

  clearEncryptedWallet();
  console.log('Cleared mock LocalStorage.');
  const retrievedAfterClear = getEncryptedWallet();
  console.log('Retrieved after clear:', retrievedAfterClear);
  if (retrievedAfterClear !== null) {
    throw new Error('Retrieved data should be null after clear');
  }

  console.log('\n--- All Crypto Module Tests Passed Successfully! ---');
}

runTests().catch(err => {
  console.error('Test run failed:', err);
  process.exit(1);
});
