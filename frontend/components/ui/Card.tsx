import React from 'react';

interface CardProps {
  children: React.ReactNode;
  className?: string;
  variant?: 'default' | 'strong';
  hover?: boolean;
  role?: string;
  'aria-label'?: string;
}

export default function Card({ 
  children, 
  className = '',
  variant = 'default',
  hover = false,
  role,
  'aria-label': ariaLabel,
}: CardProps) {
  const baseStyles = 'rounded-lg p-6 transition-smooth';
  
  const variantStyles = {
    default: 'glass',
    strong: 'glass-strong'
  };

  const hoverStyles = hover ? 'hover:glass-strong hover:scale-[1.02] cursor-pointer' : '';

  return (
    <div 
      className={`${baseStyles} ${variantStyles[variant]} ${hoverStyles} ${className}`}
      role={role}
      aria-label={ariaLabel}
    >
      {children}
    </div>
  );
}
