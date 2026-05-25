'use client';

import React from 'react';
import { useWallet } from '../hooks/useWallet';
import { NETWORKS } from '../services/network';
import { Globe, ShieldCheck } from 'lucide-react';

export const NetworkSwitcher: React.FC = () => {
  const { activeNetwork, switchNetwork, wallet } = useWallet();

  const handleNetworkChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    switchNetwork(Number(e.target.value));
  };

  const getStatusColor = () => {
    if (!wallet) return 'text-zinc-500';
    return wallet.isLocked ? 'text-amber-500' : 'text-emerald-500';
  };

  return (
    <div className="flex items-center gap-3.5 bg-slate-950/40 border border-white/5 px-4 py-2 rounded-2xl backdrop-blur-md">
      {/* Network Icon Indicator */}
      <div className="flex items-center gap-2">
        <Globe className="w-4 h-4 text-violet-400" />
        <span className="text-xs font-semibold text-zinc-400 uppercase tracking-widest hidden sm:inline">
          Network:
        </span>
      </div>

      {/* Select Switcher */}
      <div className="relative">
        <select
          value={activeNetwork.chainId}
          onChange={handleNetworkChange}
          className="bg-transparent text-sm font-semibold text-white cursor-pointer pr-5 outline-none appearance-none select-none hover:text-violet-300 transition-colors"
        >
          {NETWORKS.map((net) => (
            <option key={net.chainId} value={net.chainId} className="bg-slate-950 text-white">
              {net.name}
            </option>
          ))}
        </select>
        <div className="pointer-events-none absolute inset-y-0 right-0 flex items-center text-zinc-400">
          <svg className="h-3 w-3" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" />
          </svg>
        </div>
      </div>

      {/* Wallet Connection Status */}
      <div className="border-l border-white/10 pl-3.5 flex items-center gap-2" title={wallet ? (wallet.isLocked ? 'Wallet is locked' : 'Wallet connected & unlocked') : 'No wallet loaded'}>
        <ShieldCheck className={`w-4 h-4 ${getStatusColor()}`} />
        <span className="text-[11px] font-bold text-zinc-400 uppercase tracking-wider hidden md:inline">
          {!wallet ? 'Disconnected' : wallet.isLocked ? 'Locked' : 'Secure'}
        </span>
      </div>
    </div>
  );
};
