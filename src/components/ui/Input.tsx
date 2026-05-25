import React, { forwardRef } from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
}

export const Input = forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, className = '', ...props }, ref) => {
    return (
      <div className="flex flex-col gap-1.5 w-full">
        {label && (
          <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            {label}
          </label>
        )}
        <input
          ref={ref}
          className={`glass-input px-4 py-2.5 rounded-xl text-sm w-full text-white placeholder-zinc-500 disabled:opacity-50 disabled:cursor-not-allowed ${
            error ? 'border-red-500/50 focus:border-red-500/80 focus:shadow-[0_0_12px_rgba(239,68,68,0.2)]' : ''
          } ${className}`}
          {...props}
        />
        {error && <span className="text-xs text-red-400 font-medium mt-0.5">{error}</span>}
      </div>
    );
  }
);

Input.displayName = 'Input';
