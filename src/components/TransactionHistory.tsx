'use client';

import React, { useState } from 'react';
import { useWallet } from '../hooks/useWallet';
import { Card } from './ui/Card';
import { ArrowUpRight, ArrowDownLeft, ExternalLink, FileText, Check, Copy, AlertCircle } from 'lucide-react';
import { NETWORKS } from '../services/network';

export const TransactionHistory: React.FC = () => {
  const { transactions, wallet } = useWallet();
  const [copiedHash, setCopiedHash] = useState<string | null>(null);

  // Copy hash helper
  const handleCopyHash = (hash: string) => {
    navigator.clipboard.writeText(hash);
    setCopiedHash(hash);
    setTimeout(() => setCopiedHash(null), 2000);
  };

  // Find network name & explorer url
  const getNetworkExplorer = (chainId: number) => {
    const net = NETWORKS.find((n) => n.chainId === chainId);
    return {
      name: net ? net.name : `Chain ${chainId}`,
      explorer: net ? net.explorerUrl : 'https://etherscan.io',
    };
  };

  // 1. DISCONNECTED OR LOCKED WALLET STATE
  if (!wallet || wallet.isLocked) {
    return (
      <Card className="flex flex-col items-center justify-center text-center py-12 border-white/5 bg-slate-900/10">
        <FileText className="w-10 h-10 text-zinc-600 mb-3" />
        <h3 className="text-sm font-bold text-white mb-1">Transaction History Locked</h3>
        <p className="text-zinc-500 text-xs px-4">
          Unlock your wallet session to view past transactions, receipts, and status logs.
        </p>
      </Card>
    );
  }

  const walletAddressLower = wallet.address.toLowerCase();
  const filteredTxs = transactions.filter(
    (tx) =>
      tx.from.toLowerCase() === walletAddressLower ||
      tx.to.toLowerCase() === walletAddressLower
  );

  return (
    <Card className="border-white/5 shadow-xl">
      <div className="flex items-center gap-2 mb-5">
        <FileText className="w-4 h-4 text-violet-400" />
        <h3 className="text-sm font-bold uppercase tracking-wider text-white">Transaction Logs</h3>
      </div>

      <div className="flex flex-col gap-3">
        {filteredTxs.map((tx) => {
          const { name: chainName, explorer } = getNetworkExplorer(tx.chainId);
          const isSend = tx.type === 'send';
          
          return (
            <div
              key={tx.hash}
              className="group flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 p-3.5 bg-slate-950/40 border border-white/5 hover:border-white/10 rounded-2xl transition-all duration-200"
            >
              {/* Type, Icon and details */}
              <div className="flex items-center gap-3.5 w-full sm:w-auto">
                <div
                  className={`w-9 h-9 rounded-xl flex items-center justify-center border shrink-0 ${
                    isSend
                      ? 'bg-blue-950/40 border-blue-500/20 text-blue-400'
                      : 'bg-emerald-950/40 border-emerald-500/20 text-emerald-400'
                  }`}
                >
                  {isSend ? <ArrowUpRight size={18} /> : <ArrowDownLeft size={18} />}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <span className="font-semibold text-sm text-white">
                      {isSend ? 'Transfer Out' : 'Receive'}
                    </span>
                    <span className="text-[9px] font-bold text-zinc-500 bg-white/5 border border-white/5 px-1.5 py-0.5 rounded uppercase tracking-wider">
                      {chainName}
                    </span>
                  </div>
                  
                  {/* Truncated Hash and Date */}
                  <div className="flex items-center gap-2 mt-0.5 text-xs text-zinc-500">
                    <span className="font-mono text-zinc-400 truncate max-w-[100px] sm:max-w-none">
                      {tx.hash.slice(0, 8)}...{tx.hash.slice(-6)}
                    </span>
                    <button
                      onClick={() => handleCopyHash(tx.hash)}
                      className="text-zinc-500 hover:text-white p-0.5 rounded transition-colors cursor-pointer"
                      title="Copy TX Hash"
                    >
                      {copiedHash === tx.hash ? (
                        <Check size={11} className="text-emerald-400" />
                      ) : (
                        <Copy size={11} />
                      )}
                    </button>
                    <span>•</span>
                    <span className="text-[10px]">
                      {new Date(tx.timestamp).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}{' '}
                      {new Date(tx.timestamp).toLocaleDateString([], { month: 'short', day: 'numeric' })}
                    </span>
                  </div>
                </div>
              </div>

              {/* Status Badge, Value, and Explorer Link */}
              <div className="flex sm:flex-col items-center sm:items-end justify-between w-full sm:w-auto border-t sm:border-t-0 border-white/5 pt-2 sm:pt-0 shrink-0">
                {/* Amount */}
                <div className="font-mono font-bold text-sm text-white flex items-center gap-1">
                  {isSend ? '-' : '+'}{Number(tx.amount).toLocaleString(undefined, { maximumFractionDigits: 6 })}
                  <span className="text-zinc-400 text-xs font-sans font-semibold">{tx.symbol}</span>
                </div>

                {/* Status and Link row */}
                <div className="flex items-center gap-2.5 mt-1">
                  {/* Status Badge */}
                  <span
                    className={`text-[9px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full border ${
                      tx.status === 'success'
                        ? 'bg-emerald-500/10 text-emerald-400 border-emerald-500/20'
                        : tx.status === 'pending'
                        ? 'bg-amber-500/10 text-amber-400 border-amber-500/20 animate-pulse'
                        : 'bg-red-500/10 text-red-400 border-red-500/20'
                    }`}
                  >
                    {tx.status}
                  </span>

                  {/* Explorer Link */}
                  {tx.hash.startsWith('0x') && !tx.hash.includes('mock') && (
                    <a
                      href={`${explorer}/tx/${tx.hash}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-zinc-500 hover:text-violet-400 transition-colors p-1 hover:bg-white/5 rounded-lg"
                      title="View on Explorer"
                    >
                      <ExternalLink size={12} />
                    </a>
                  )}
                </div>
              </div>
            </div>
          );
        })}

        {filteredTxs.length === 0 && (
          <div className="flex flex-col items-center justify-center py-10 text-center gap-2.5 bg-slate-950/10 border border-dashed border-white/5 rounded-2xl">
            <AlertCircle size={20} className="text-zinc-600" />
            <span className="text-zinc-500 text-xs font-medium">No transactions recorded yet.</span>
          </div>
        )}
      </div>
    </Card>
  );
};
