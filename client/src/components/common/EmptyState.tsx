import React from 'react';

export interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description: string;
  action?: React.ReactNode;
}

export const EmptyState: React.FC<EmptyStateProps> = ({ icon, title, description, action }) => {
  return (
    <div className="flex flex-col items-center justify-center rounded-xl border border-dashed border-vault-border bg-vault-card/60 px-6 py-12 text-center">
      {icon && (
        <div className="mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-vault-primary/10 text-vault-primary">
          {icon}
        </div>
      )}
      <h3 className="text-base font-semibold text-vault-text">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-vault-muted">{description}</p>
      {action && <div className="mt-5">{action}</div>}
    </div>
  );
};
