'use client';

import React, { useState, useMemo } from 'react';
import { useWallet } from '../hooks/useWallet';
import { Card } from './ui/Card';
import { Button } from './ui/Button';
import { Input } from './ui/Input';
import { Modal } from './ui/Modal';
import { Plus, Coins, TrendingUp, RefreshCw, AlertCircle, Sparkles } from 'lucide-react';
import { ethers } from 'ethers';

export const AssetList: React.FC = () => {
  const {
    balances,
    isLoadingBalances,
    addCustomToken,
    refreshBalances,
    activeNetwork,
    wallet,
    error: walletError
  } = useWallet();

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [tokenAddress, setTokenAddress] = useState('');
  const [modalError, setModalError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isRefreshed, setIsRefreshed] = useState(false);

  // Calculate total USD value
  const totalValueUsd = useMemo(() => {
    return balances.reduce((sum, asset) => sum + (asset.balanceUsd || 0), 0);
  }, [balances]);

  // Handle adding custom token
  const handleAddTokenSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setModalError(null);
    setIsSubmitting(true);

    const cleanAddress = tokenAddress.trim();

    if (!ethers.isAddress(cleanAddress)) {
      setModalError('Invalid Ethereum contract address format.');
      setIsSubmitting(false);
      return;
    }

    try {
      await addCustomToken(cleanAddress);
      setIsModalOpen(false);
      setTokenAddress('');
    } catch (err: any) {
      setModalError(err.message || 'Failed to resolve token. Check network or address.');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleRefresh = async () => {
    setIsRefreshed(true);
    await refreshBalances();
    setTimeout(() => setIsRefreshed(false), 1000);
  };

  // 1. NOT ONBOARDED OR LOCKED STATE VIEW
  if (!wallet || wallet.isLocked) {
    return (
      <Card className="flex flex-col items-center justify-center text-center py-16 border-white/5 bg-slate-900/10">
        <Coins className="w-12 h-12 text-zinc-600 mb-4 animate-bounce" />
        <h3 className="text-lg font-bold text-white mb-1">Portfolio Locked</h3>
        <p className="text-zinc-500 text-sm max-w-sm px-6">
          Unlock your wallet or create a session using the control panel to view your asset balances, custom tokens, and portfolio value.
        </p>
      </Card>
    );
  }

  return (
    <div className="flex flex-col gap-6">
      {/* Portfolio Aggregator Card */}
      <Card className="relative overflow-hidden border-violet-500/15 shadow-[0_0_30px_rgba(139,92,246,0.08)]">
        {/* Abstract background gradient orb */}
        <div className="absolute top-0 right-0 w-44 h-44 bg-violet-600/15 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute bottom-0 left-0 w-32 h-32 bg-blue-600/10 rounded-full blur-2xl pointer-events-none" />

        <div className="flex justify-between items-start">
          <div>
            <span className="text-[10px] font-bold text-zinc-400 uppercase tracking-widest block mb-1">
              Estimated Total Balance
            </span>
            <h1 className="text-3xl font-extrabold text-white tracking-tight bg-gradient-to-r from-white via-zinc-100 to-zinc-400 bg-clip-text text-transparent flex items-baseline gap-1.5">
              ${totalValueUsd.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
              <span className="text-sm font-semibold text-zinc-500">USD</span>
            </h1>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handleRefresh}
              disabled={isLoadingBalances}
              className="p-2.5 rounded-xl border border-white/5 bg-white/5 hover:bg-white/10 text-zinc-400 hover:text-white transition-all duration-200 cursor-pointer disabled:opacity-50"
              title="Refresh Portfolio"
            >
              <RefreshCw size={16} className={isLoadingBalances || isRefreshed ? 'animate-spin' : ''} />
            </button>
            <Button
              variant="secondary"
              onClick={() => setIsModalOpen(true)}
              className="py-2 px-3 text-xs flex gap-1.5 items-center font-semibold"
            >
              <Plus size={14} />
              <span>Import Token</span>
            </Button>
          </div>
        </div>

        {walletError && (
          <div className="mt-4 p-3 bg-red-950/40 border border-red-500/20 text-red-200 rounded-xl text-xs flex gap-2 items-center">
            <AlertCircle size={14} className="shrink-0" />
            <span>{walletError}</span>
          </div>
        )}
      </Card>

      {/* Asset Table Card */}
      <Card className="border-white/5">
        <div className="flex items-center gap-2 mb-4">
          <Sparkles className="w-4 h-4 text-violet-400" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-white">Your Assets</h3>
        </div>

        {isLoadingBalances && balances.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-12 gap-3">
            <RefreshCw className="w-8 h-8 text-violet-400 animate-spin" />
            <span className="text-zinc-500 text-xs font-medium">Fetching multi-chain data...</span>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-white/5 text-[10px] uppercase tracking-wider text-zinc-500 font-bold">
                  <th className="pb-3 pl-2">Asset</th>
                  <th className="pb-3 text-right">Balance</th>
                  <th className="pb-3 text-right">Price</th>
                  <th className="pb-3 text-right pr-2">USD Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-sm">
                {balances.map((asset, index) => {
                  const isNative = asset.token.address === 'native';
                  return (
                    <tr
                      key={`${asset.token.address}-${index}`}
                      className="group hover:bg-white/2 transition-colors duration-150"
                    >
                      {/* Name Column */}
                      <td className="py-4 pl-2">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-xl flex items-center justify-center font-bold text-xs select-none border ${
                            isNative
                              ? 'bg-violet-950/40 border-violet-500/30 text-violet-300'
                              : 'bg-blue-950/40 border-blue-500/30 text-blue-300'
                          }`}>
                            {asset.token.symbol.slice(0, 3)}
                          </div>
                          <div>
                            <div className="font-semibold text-white group-hover:text-violet-300 transition-colors">
                              {asset.token.name}
                            </div>
                            <div className="text-[10px] text-zinc-500 font-mono tracking-tighter truncate max-w-[120px] sm:max-w-none">
                              {isNative ? 'Native Asset' : asset.token.address}
                            </div>
                          </div>
                        </div>
                      </td>

                      {/* Balance Column */}
                      <td className="py-4 text-right font-mono text-zinc-100 font-medium">
                        {Number(asset.balance).toLocaleString(undefined, {
                          minimumFractionDigits: 0,
                          maximumFractionDigits: 6,
                        })}{' '}
                        <span className="text-zinc-500 font-sans text-xs font-semibold">
                          {asset.token.symbol}
                        </span>
                      </td>

                      {/* Price Column */}
                      <td className="py-4 text-right font-mono text-zinc-400">
                        {asset.priceUsd
                          ? `$${asset.priceUsd.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 4,
                            })}`
                          : '$0.00'}
                      </td>

                      {/* USD Value Column */}
                      <td className="py-4 text-right font-mono text-white font-semibold pr-2">
                        {asset.balanceUsd
                          ? `$${asset.balanceUsd.toLocaleString(undefined, {
                              minimumFractionDigits: 2,
                              maximumFractionDigits: 2,
                            })}`
                          : '$0.00'}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>

            {balances.length === 0 && (
              <div className="text-center py-8 text-zinc-500 text-xs">No assets loaded.</div>
            )}
          </div>
        )}
      </Card>

      {/* Add Custom Token Modal */}
      <Modal isOpen={isModalOpen} onClose={() => setIsModalOpen(false)} title="Import Custom ERC-20 Token">
        <form onSubmit={handleAddTokenSubmit} className="flex flex-col gap-4">
          <p className="text-zinc-400 text-xs leading-relaxed">
            Enter the ERC-20 token address. We will query the active RPC network (
            <span className="text-violet-400 font-semibold">{activeNetwork.name}</span>
            ) to fetch metadata.
          </p>

          <Input
            type="text"
            label="Token Contract Address"
            placeholder="0x..."
            value={tokenAddress}
            onChange={(e) => setTokenAddress(e.target.value)}
            required
            error={modalError || undefined}
          />

          <div className="flex gap-3 mt-2 border-t border-white/5 pt-4">
            <Button type="button" variant="secondary" onClick={() => setIsModalOpen(false)} className="flex-1">
              Cancel
            </Button>
            <Button type="submit" variant="primary" isLoading={isSubmitting} className="flex-1">
              Import Token
            </Button>
          </div>
        </form>
      </Modal>
    </div>
  );
};
