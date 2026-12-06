import React from 'react';

export type BadgeVariant = 'default' | 'primary' | 'secondary' | 'success' | 'warning' | 'danger';

const BADGE_CLASSES: Record<BadgeVariant, string> = {
  default: 'bg-vault-border/60 text-vault-text border-vault-border',
  primary: 'bg-vault-primary/15 text-vault-primary border-vault-primary/30',
  secondary: 'bg-vault-secondary/15 text-vault-secondary border-vault-secondary/30',
  success: 'bg-vault-success/15 text-vault-success border-vault-success/30',
  warning: 'bg-vault-warning/15 text-vault-warning border-vault-warning/30',
  danger: 'bg-vault-danger/15 text-vault-danger border-vault-danger/30',
};

export interface BadgeProps {
  variant?: BadgeVariant;
  children: React.ReactNode;
  className?: string;
}

export const Badge: React.FC<BadgeProps> = ({ variant = 'default', children, className = '' }) => {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-medium ${BADGE_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
};
