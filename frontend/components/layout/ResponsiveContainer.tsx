import React from 'react';

interface ResponsiveContainerProps {
  children: React.ReactNode;
  className?: string;
  maxWidth?: 'sm' | 'md' | 'lg' | 'xl' | '2xl' | 'full';
  padding?: boolean;
}

/**
 * ResponsiveContainer Component
 * 
 * A responsive container that adapts to different screen sizes with proper padding
 * and max-width constraints.
 * 
 * Features:
 * - Responsive padding (16px mobile, 24px tablet, 32px desktop)
 * - Configurable max-width breakpoints
 * - Centered content
 * - Supports custom className for additional styling
 * 
 * Requirements: 14.1, 14.4
 */
export default function ResponsiveContainer({
  children,
  className = '',
  maxWidth = 'xl',
  padding = true,
}: ResponsiveContainerProps) {
  const maxWidthClasses = {
    sm: 'max-w-screen-sm',   // 640px
    md: 'max-w-screen-md',   // 768px
    lg: 'max-w-screen-lg',   // 1024px
    xl: 'max-w-screen-xl',   // 1280px
    '2xl': 'max-w-screen-2xl', // 1536px
    full: 'max-w-full',
  };

  const paddingClasses = padding
    ? 'px-4 sm:px-6 lg:px-8'
    : '';

  return (
    <div
      className={`
        w-full mx-auto
        ${maxWidthClasses[maxWidth]}
        ${paddingClasses}
        ${className}
      `}
    >
      {children}
    </div>
  );
}
