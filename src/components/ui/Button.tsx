import React from 'react';

export interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  isLoading?: boolean;
}

export const Button: React.FC<ButtonProps> = ({
  children,
  variant = 'primary',
  className = '',
  isLoading,
  disabled,
  ...props
}) => {
  const baseStyles = 'px-4 py-2.5 rounded-xl font-medium transition-all duration-200 flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed select-none text-sm';
  
  const variants = {
    primary: 'glass-button-primary text-white',
    secondary: 'glass-button-secondary text-zinc-300 hover:text-white',
    danger: 'bg-red-950/40 border border-red-500/30 text-red-200 hover:bg-red-900/50 hover:border-red-500/50 hover:shadow-[0_0_15px_rgba(239,68,68,0.25)]',
    ghost: 'bg-transparent border border-transparent text-zinc-400 hover:text-zinc-200 hover:bg-white/5',
  };

  return (
    <button
      className={`${baseStyles} ${variants[variant]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading && (
        <svg className="animate-spin h-4 w-4 text-white" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
      )}
      {children}
    </button>
  );
};
