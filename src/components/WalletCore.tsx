'use client';

import React, { useState } from 'react';
import { useWallet } from '../hooks/useWallet';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Copy, Check, Lock, Unlock, Key, Trash2, Eye, EyeOff, AlertTriangle } from 'lucide-react';

export const WalletCore: React.FC = () => {
  const {
    wallet,
    createWallet,
    importWallet,
    unlockWallet,
    lockWallet,
    clearWallet,
    error: walletError
  } = useWallet();

  const [mode, setMode] = useState<'select' | 'create_password' | 'show_mnemonic' | 'confirm_mnemonic' | 'import'>('select');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [mnemonicInput, setMnemonicInput] = useState('');
  const [generatedMnemonic, setGeneratedMnemonic] = useState('');
  const [copied, setCopied] = useState(false);
  const [hasConfirmedMnemonic, setHasConfirmedMnemonic] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [showSeed, setShowSeed] = useState(false);

  // Copy helper
  const copyToClipboard = (text: string) => {
    navigator.clipboard.writeText(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  // Reset internal states
  const resetLocalState = () => {
    setMode('select');
    setPassword('');
    setConfirmPassword('');
    setMnemonicInput('');
    setGeneratedMnemonic('');
    setError(null);
    setIsLoading(false);
  };

  // Handler: Create wallet password step
  const handleCreatePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }
    if (password !== confirmPassword) {
      setError('Passwords do not match');
      return;
    }

    setIsLoading(true);
    try {
      const phrase = await createWallet(password);
      setGeneratedMnemonic(phrase);
      setMode('show_mnemonic');
    } catch (e: any) {
      setError(e.message || 'Error generating wallet');
    } finally {
      setIsLoading(false);
    }
  };

  // Handler: Import wallet
  const handleImport = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const words = mnemonicInput.trim().split(/\s+/);
    if (words.length !== 12 && words.length !== 24) {
      setError('Recovery phrase must be exactly 12 or 24 words');
      return;
    }

    if (password.length < 8) {
      setError('Password must be at least 8 characters long');
      return;
    }

    setIsLoading(true);
    try {
      await importWallet(mnemonicInput, password);
      resetLocalState();
    } catch (e: any) {
      setError(e.message || 'Failed to import wallet. Ensure mnemonic is valid.');
    } finally {
      setIsLoading(false);
    }
  };

  // Handler: Unlock wallet
  const handleUnlock = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setIsLoading(true);
    try {
      await unlockWallet(password);
      setPassword('');
    } catch (e: any) {
      setError(e.message || 'Invalid password');
    } finally {
      setIsLoading(false);
    }
  };

  // 1. LOCKED WALLET (Needs Unlock)
  if (wallet && wallet.isLocked) {
    return (
      <Card className="border-violet-500/20 shadow-[0_0_25px_rgba(139,92,246,0.1)]">
        <div className="flex flex-col items-center text-center mb-6">
          <div className="p-3 bg-violet-500/10 rounded-2xl border border-violet-500/25 mb-4 text-violet-400">
            <Lock className="w-8 h-8 animate-pulse" />
          </div>
          <h2 className="text-xl font-bold tracking-tight text-white">Wallet Locked</h2>
          <p className="text-zinc-400 text-sm mt-1.5 max-w-xs">
            Enter your password to unlock and decrypt your keys.
          </p>
        </div>

        <form onSubmit={handleUnlock} className="flex flex-col gap-4">
          <Input
            type="password"
            label="Password"
            placeholder="Enter password..."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            error={error || walletError || undefined}
          />

          <Button type="submit" variant="primary" isLoading={isLoading} className="w-full mt-2">
            <Unlock className="w-4 h-4 mr-2" /> Unlock Wallet
          </Button>
        </form>

        <div className="mt-6 pt-5 border-t border-white/5 flex flex-col gap-3">
          <div className="flex items-center gap-2 text-amber-400/80 bg-amber-500/5 p-3 rounded-xl border border-amber-500/10 text-xs">
            <AlertTriangle className="w-4 h-4 shrink-0" />
            <span>Forgot password? You must reset your wallet and import your recovery phrase.</span>
          </div>
          <Button 
            variant="danger" 
            onClick={() => {
              if (confirm('Are you absolutely sure you want to reset? All saved settings, custom tokens, and transaction logs will be cleared! Make sure you have your recovery phrase.')) {
                clearWallet();
                resetLocalState();
              }
            }} 
            className="w-full text-xs py-2"
          >
            <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Reset Wallet
          </Button>
        </div>
      </Card>
    );
  }

  // 2. UNLOCKED WALLET (Dashboard Actions / Status)
  if (wallet && !wallet.isLocked) {
    return (
      <Card className="border-emerald-500/10 shadow-[0_0_20px_rgba(16,185,129,0.05)]">
        <div className="flex items-center justify-between border-b border-white/5 pb-4 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-2.5 h-2.5 bg-emerald-500 rounded-full animate-ping" />
            <span className="text-xs font-semibold text-emerald-400 uppercase tracking-widest">Active Session</span>
          </div>
          <Button variant="secondary" onClick={lockWallet} className="py-1 px-3 text-xs flex gap-1">
            <Lock className="w-3 h-3" /> Lock
          </Button>
        </div>

        <div className="mb-5">
          <label className="text-[10px] font-bold text-zinc-500 uppercase tracking-widest block mb-1">
            Your Wallet Address
          </label>
          <div className="flex items-center justify-between gap-2 bg-slate-950/50 border border-white/5 px-3 py-2 rounded-xl">
            <span className="font-mono text-xs text-zinc-300 truncate">
              {wallet.address}
            </span>
            <button
              onClick={() => copyToClipboard(wallet.address)}
              className="text-zinc-400 hover:text-white p-1 hover:bg-white/5 rounded-lg transition-colors cursor-pointer shrink-0"
              title="Copy Address"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
            </button>
          </div>
        </div>

        {wallet.mnemonic && (
          <div className="mb-4">
            <Button
              variant="secondary"
              className="w-full justify-between text-xs py-2"
              onClick={() => setShowSeed(!showSeed)}
            >
              <div className="flex items-center gap-2">
                <Key className="w-3.5 h-3.5 text-violet-400" />
                <span>Backup Phrase</span>
              </div>
              <span className="text-zinc-500 text-[10px] uppercase font-bold">{showSeed ? 'Hide' : 'Show'}</span>
            </Button>

            {showSeed && (
              <div className="mt-3 p-3 bg-slate-950 border border-white/10 rounded-xl">
                <p className="text-[11px] font-mono text-zinc-300 select-all whitespace-pre-wrap text-center leading-relaxed">
                  {wallet.mnemonic}
                </p>
                <div className="flex justify-center mt-2.5">
                  <Button variant="ghost" className="py-1 px-2.5 text-[10px]" onClick={() => copyToClipboard(wallet.mnemonic!)}>
                    Copy Phrase
                  </Button>
                </div>
              </div>
            )}
          </div>
        )}

        <Button
          variant="danger"
          className="w-full text-xs py-2 mt-2"
          onClick={() => {
            if (confirm('Are you sure you want to reset this wallet? You will lose access to local data unless you have backed up your recovery phrase.')) {
              clearWallet();
              resetLocalState();
            }
          }}
        >
          <Trash2 className="w-3.5 h-3.5 mr-1.5" /> Disconnect Wallet
        </Button>
      </Card>
    );
  }

  // 3. ONBOARDING SELECT (Initial State)
  if (mode === 'select') {
    return (
      <Card className="border-white/5 shadow-xl relative overflow-hidden">
        {/* Glow decorative effect */}
        <div className="absolute -top-16 -right-16 w-32 h-32 bg-violet-600/10 rounded-full blur-2xl pointer-events-none" />
        <div className="absolute -bottom-16 -left-16 w-32 h-32 bg-blue-600/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex flex-col items-center text-center mb-8">
          <h2 className="text-2xl font-bold tracking-tight text-white mb-2 bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
            Welcome to Chainex
          </h2>
          <p className="text-zinc-400 text-sm max-w-xs">
            A secure non-custodial multi-chain crypto manager. Get started below.
          </p>
        </div>

        <div className="flex flex-col gap-4">
          <Button variant="primary" onClick={() => setMode('create_password')} className="w-full py-3">
            Create a New Wallet
          </Button>
          <Button variant="secondary" onClick={() => setMode('import')} className="w-full py-3">
            Import Recovery Phrase
          </Button>
        </div>
      </Card>
    );
  }

  // 4. ONBOARDING: CREATE PASSWORD
  if (mode === 'create_password') {
    return (
      <Card className="border-white/5">
        <h3 className="text-lg font-bold text-white mb-1">Set Password</h3>
        <p className="text-zinc-400 text-xs mb-5 leading-relaxed">
          This password will encrypt your recovery phrase locally on this device. You will need it to unlock your wallet.
        </p>

        <form onSubmit={handleCreatePassword} className="flex flex-col gap-4">
          <Input
            type="password"
            label="Wallet Password"
            placeholder="Min 8 characters..."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            error={error || undefined}
          />
          <Input
            type="password"
            label="Confirm Password"
            placeholder="Confirm password..."
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
          />

          <div className="flex gap-3 mt-2">
            <Button type="button" variant="secondary" onClick={resetLocalState} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isLoading} className="flex-1">
              Generate
            </Button>
          </div>
        </form>
      </Card>
    );
  }

  // 5. ONBOARDING: SHOW GENERATED MNEMONIC
  if (mode === 'show_mnemonic') {
    return (
      <Card className="border-violet-500/20 shadow-[0_0_20px_rgba(139,92,246,0.1)]">
        <div className="flex items-center gap-2 text-amber-400 mb-3">
          <AlertTriangle size={18} />
          <h3 className="text-sm font-bold uppercase tracking-wider">Secret Recovery Phrase</h3>
        </div>
        <p className="text-zinc-400 text-xs mb-4 leading-relaxed">
          Write down these 12 words in order. Never share them. Anyone with this phrase can steal your funds!
        </p>

        <div className="bg-slate-950/80 border border-white/10 p-4 rounded-xl mb-4 relative">
          <div className="grid grid-cols-3 gap-2">
            {generatedMnemonic.split(' ').map((word, idx) => (
              <div key={idx} className="bg-white/5 px-2 py-1.5 rounded-lg border border-white/5 flex items-center gap-1.5">
                <span className="text-[10px] text-zinc-500 font-semibold">{idx + 1}.</span>
                <span className="text-xs font-mono text-white select-all">{word}</span>
              </div>
            ))}
          </div>

          <div className="flex justify-center mt-3">
            <Button
              type="button"
              variant="secondary"
              onClick={() => copyToClipboard(generatedMnemonic)}
              className="py-1 px-3 text-xs flex gap-1 items-center"
            >
              {copied ? (
                <>
                  <Check size={12} className="text-emerald-400" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy size={12} />
                  <span>Copy to Clipboard</span>
                </>
              )}
            </Button>
          </div>
        </div>

        <div className="flex flex-col gap-3">
          <label className="flex items-start gap-2.5 cursor-pointer select-none">
            <input
              type="checkbox"
              checked={hasConfirmedMnemonic}
              onChange={(e) => setHasConfirmedMnemonic(e.target.checked)}
              className="mt-0.5 rounded border-white/20 bg-slate-950 text-violet-600 focus:ring-violet-500 cursor-pointer"
            />
            <span className="text-xs text-zinc-300 leading-normal">
              I have written down my recovery phrase and stored it in a safe place offline.
            </span>
          </label>

          <Button
            type="button"
            variant="primary"
            disabled={!hasConfirmedMnemonic}
            onClick={() => {
              resetLocalState();
            }}
            className="w-full mt-1"
          >
            Go to Dashboard
          </Button>
        </div>
      </Card>
    );
  }

  // 6. ONBOARDING: IMPORT MNEMONIC
  if (mode === 'import') {
    return (
      <Card className="border-white/5">
        <h3 className="text-lg font-bold text-white mb-1">Import Recovery Phrase</h3>
        <p className="text-zinc-400 text-xs mb-5 leading-relaxed">
          Enter your 12 or 24-word recovery phrase, separated by spaces.
        </p>

        <form onSubmit={handleImport} className="flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
              Recovery Phrase
            </label>
            <textarea
              className="glass-input p-3.5 rounded-xl text-sm w-full h-24 text-white placeholder-zinc-500 font-mono resize-none focus:outline-none focus:border-violet-500/50"
              placeholder="word1 word2 word3..."
              value={mnemonicInput}
              onChange={(e) => setMnemonicInput(e.target.value)}
              required
            />
          </div>

          <Input
            type="password"
            label="Encryption Password"
            placeholder="Min 8 characters..."
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            error={error || undefined}
          />

          <div className="flex gap-3 mt-2">
            <Button type="button" variant="secondary" onClick={resetLocalState} className="flex-1">
              Back
            </Button>
            <Button type="submit" variant="primary" isLoading={isLoading} className="flex-1">
              Import
            </Button>
          </div>
        </form>
      </Card>
    );
  }

  return null;
};
