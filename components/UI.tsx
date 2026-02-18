
import React from 'react';

export const Card: React.FC<{ children: React.ReactNode; className?: string }> = ({ children, className }) => (
  <div className={`bg-slate-900/50 border border-slate-800 rounded-3xl p-5 ${className}`}>
    {children}
  </div>
);

export const Button: React.FC<{ 
  onClick?: () => void; 
  children: React.ReactNode; 
  variant?: 'primary' | 'secondary' | 'danger' | 'ghost';
  full?: boolean;
  disabled?: boolean;
}> = ({ onClick, children, variant = 'primary', full, disabled }) => {
  const variants = {
    primary: 'bg-emerald-600 hover:bg-emerald-500 text-white',
    secondary: 'bg-slate-800 hover:bg-slate-700 text-slate-200',
    danger: 'bg-red-900/20 text-red-500 border border-red-900/50',
    ghost: 'bg-transparent text-slate-400'
  };

  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`py-3.5 px-6 rounded-2xl font-semibold transition-all active:scale-95 disabled:opacity-50 disabled:active:scale-100 ${full ? 'w-full' : ''} ${variants[variant]}`}
    >
      {children}
    </button>
  );
};
