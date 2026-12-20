import React from 'react';

interface ButtonProps extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: 'primary' | 'secondary';
  children: React.ReactNode;
  isLoading?: boolean;
}

export default function Button({ 
  variant = 'primary', 
  children, 
  className = '',
  isLoading = false,
  disabled,
  ...props 
}: ButtonProps) {
  const baseStyles = 'px-6 py-3 rounded-lg font-medium transition-smooth focus:outline-none focus:ring-2 focus:ring-offset-2 focus:ring-offset-navy-black disabled:opacity-50 disabled:cursor-not-allowed min-h-[44px] min-w-[44px]';
  
  const variantStyles = {
    primary: 'bg-royal-blue text-white hover:bg-primary-hover focus:ring-royal-blue',
    secondary: 'glass text-white hover:glass-strong focus:ring-soft-gray'
  };

  return (
    <button
      className={`${baseStyles} ${variantStyles[variant]} ${className}`}
      disabled={disabled || isLoading}
      {...props}
    >
      {isLoading ? (
        <span className="flex items-center justify-center gap-2">
          <span className="inline-block w-4 h-4 border-2 border-white border-t-transparent rounded-full animate-spin" />
          Loading...
        </span>
      ) : (
        children
      )}
    </button>
  );
}
