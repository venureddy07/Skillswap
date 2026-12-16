import React from 'react';
import { cn } from '../../utils/cn';

type BadgeVariant = 'indigo' | 'blue' | 'violet' | 'emerald' | 'amber' | 'rose' | 'slate';

interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement> {
  variant?: BadgeVariant;
}

const variantClasses: Record<BadgeVariant, string> = {
  indigo: 'bg-brand-50 text-brand-700 border-brand-200/70',
  blue: 'bg-blue-50 text-blue-700 border-blue-200/70',
  violet: 'bg-brand-soft text-brand-violet border-purple-200/70',
  emerald: 'bg-emerald-50 text-emerald-700 border-emerald-200/70',
  amber: 'bg-amber-50 text-amber-700 border-amber-200/70',
  rose: 'bg-rose-50 text-rose-700 border-rose-200/70',
  slate: 'bg-slate-100 text-slate-700 border-slate-200/70',
};

export const Badge: React.FC<BadgeProps> = ({
  variant = 'indigo',
  className,
  children,
  ...props
}) => {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-xs font-semibold',
        variantClasses[variant],
        className
      )}
      {...props}
    >
      {children}
    </span>
  );
};
