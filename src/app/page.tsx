'use client';

import React from 'react';
import { NetworkSwitcher } from '@/components/NetworkSwitcher';
import { WalletCore } from '@/components/WalletCore';
import { AssetList } from '@/components/AssetList';
import { SendTransaction } from '@/components/SendTransaction';
import { TransactionHistory } from '@/components/TransactionHistory';
import { Sparkles, HelpCircle } from 'lucide-react';

export default function Home() {
  return (
    <div className="relative min-h-screen flex flex-col overflow-hidden pb-12">
      {/* Dynamic Glowing background Orbs */}
      <div 
        className="glow-orb w-[500px] h-[500px] bg-violet-600/10 top-[-250px] left-[10%]"
        style={{ animationDelay: '0s' }}
      />
      <div 
        className="glow-orb w-[600px] h-[600px] bg-blue-600/5 bottom-[-200px] right-[5%]"
        style={{ animationDelay: '3s' }}
      />
      <div 
        className="glow-orb w-[400px] h-[400px] bg-pink-600/5 top-[30%] right-[15%]"
        style={{ animationDelay: '6s' }}
      />

      {/* Main Header */}
      <header className="sticky top-0 z-40 w-full border-b border-white/5 bg-[#030014]/65 backdrop-blur-md">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          {/* Brand/Logo */}
          <div className="flex items-center gap-2.5 cursor-pointer group">
            <div className="w-9 h-9 rounded-xl bg-gradient-to-tr from-blue-500 via-violet-500 to-pink-500 flex items-center justify-center shadow-[0_0_15px_rgba(139,92,246,0.3)] group-hover:scale-105 transition-transform duration-200">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <span className="text-lg font-bold text-white tracking-wider font-sans group-hover:text-violet-300 transition-colors">
                CHAINEX
              </span>
              <span className="text-[9px] font-bold text-zinc-500 block leading-none">
                WALLET & PORTFOLIO
              </span>
            </div>
          </div>

          {/* Network Switcher & Status */}
          <NetworkSwitcher />
        </div>
      </header>

      {/* Dashboard Main Grid Content */}
      <main className="flex-1 max-w-7xl mx-auto w-full px-4 sm:px-6 lg:px-8 pt-8">
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 items-start">
          
          {/* Left / Main Column (2/3 width on desktop) */}
          <div className="lg:col-span-2 flex flex-col gap-6">
            {/* Balance Summary & Asset Table */}
            <AssetList />
            
            {/* Transaction Logs */}
            <TransactionHistory />
          </div>

          {/* Right / Operations Column (1/3 width on desktop) */}
          <div className="flex flex-col gap-6">
            {/* Wallet Key Controller / Onboarding */}
            <div>
              <div className="flex items-center gap-1.5 mb-2.5 pl-1">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">
                  Key Management
                </span>
                <span title="Generate mnemonic seed phrases, decrypt with password inputs or reset browser storage">
                  <HelpCircle size={13} className="text-zinc-500 cursor-help" />
                </span>
              </div>
              <WalletCore />
            </div>

            {/* Transaction Broadcaster Panel */}
            <div>
              <div className="flex items-center gap-1.5 mb-2.5 pl-1">
                <span className="text-xs font-semibold text-zinc-400 uppercase tracking-widest">
                  Operations
                </span>
              </div>
              <SendTransaction />
            </div>
          </div>

        </div>
      </main>
    </div>
  );
}
