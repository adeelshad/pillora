import type { HTMLAttributes, ReactNode } from 'react';

export interface CardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  highlighted?: boolean;
}

export function Card({
  children,
  highlighted = false,
  className = '',
  ...props
}: CardProps) {
  return (
    <div
      className={`rounded-2xl bg-white p-5 sm:p-6 shadow-sm ${
        highlighted
          ? 'border-2 border-teal-700 ring-2 ring-teal-700/15'
          : 'border border-slate-300'
      } ${className}`}
      {...props}
    >
      {children}
    </div>
  );
}
