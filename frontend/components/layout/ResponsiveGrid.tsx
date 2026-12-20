import React from 'react';

interface ResponsiveGridProps {
  children: React.ReactNode;
  className?: string;
  cols?: {
    default?: number;
    sm?: number;
    md?: number;
    lg?: number;
    xl?: number;
  };
  gap?: number;
}

/**
 * ResponsiveGrid Component
 * 
 * A responsive grid layout that adapts column count based on screen size.
 * 
 * Features:
 * - Configurable columns per breakpoint
 * - Responsive gap spacing
 * - Mobile-first approach
 * 
 * Requirements: 14.1, 14.4
 */
export default function ResponsiveGrid({
  children,
  className = '',
  cols = { default: 1, sm: 2, md: 3, lg: 4 },
  gap = 4,
}: ResponsiveGridProps) {
  const getGridCols = () => {
    const classes: string[] = [];
    
    if (cols.default) classes.push(`grid-cols-${cols.default}`);
    if (cols.sm) classes.push(`sm:grid-cols-${cols.sm}`);
    if (cols.md) classes.push(`md:grid-cols-${cols.md}`);
    if (cols.lg) classes.push(`lg:grid-cols-${cols.lg}`);
    if (cols.xl) classes.push(`xl:grid-cols-${cols.xl}`);
    
    return classes.join(' ');
  };

  return (
    <div
      className={`
        grid
        ${getGridCols()}
        gap-${gap}
        ${className}
      `}
    >
      {children}
    </div>
  );
}
