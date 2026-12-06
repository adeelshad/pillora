import { forwardRef, type ButtonHTMLAttributes, type ReactNode } from 'react';

export type BigButtonVariant = 'primary' | 'secondary' | 'danger' | 'ghost';
export type BigButtonSize = 'lg' | 'md';

export interface BigButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: BigButtonVariant;
  size?: BigButtonSize;
  fullWidth?: boolean;
  icon?: ReactNode;
  children: ReactNode;
}

const VARIANT_CLASSES: Record<BigButtonVariant, string> = {
  primary:
    'bg-teal-700 text-white hover:bg-teal-800 active:bg-teal-900 border-2 border-teal-700 shadow-sm',
  secondary:
    'bg-white text-slate-900 hover:bg-slate-100 active:bg-slate-200 border-2 border-slate-400',
  danger:
    'bg-red-700 text-white hover:bg-red-800 active:bg-red-900 border-2 border-red-700 shadow-sm',
  ghost:
    'bg-transparent text-slate-900 hover:bg-slate-100 active:bg-slate-200 border-2 border-transparent',
};

const SIZE_CLASSES: Record<BigButtonSize, string> = {
  lg: 'min-h-16 px-6 py-3 text-lg font-bold',
  md: 'min-h-12 min-w-12 px-4 py-2.5 text-base font-semibold',
};

export const BigButton = forwardRef<HTMLButtonElement, BigButtonProps>(
  function BigButton(
    {
      variant = 'primary',
      size = 'lg',
      fullWidth = false,
      icon,
      children,
      className = '',
      type = 'button',
      ...props
    },
    ref,
  ) {
    return (
      <button
        ref={ref}
        type={type}
        className={`inline-flex items-center justify-center gap-2.5 rounded-xl transition-colors cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed ${VARIANT_CLASSES[variant]} ${SIZE_CLASSES[size]} ${fullWidth ? 'w-full' : ''} ${className}`}
        {...props}
      >
        {icon ? <span aria-hidden="true">{icon}</span> : null}
        <span>{children}</span>
      </button>
    );
  },
);
