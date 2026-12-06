import React from 'react';
import { Loader2 } from 'lucide-react';

export interface LoadingProps {
  label?: string;
  fullScreen?: boolean;
}

export const Loading: React.FC<LoadingProps> = ({
  label = 'Loading...',
  fullScreen = false,
}) => {
  return (
    <div
      role="status"
      aria-live="polite"
      className={`flex flex-col items-center justify-center gap-3 text-vault-muted ${
        fullScreen ? 'min-h-screen bg-vault-bg' : 'py-16'
      }`}
    >
      <Loader2 className="h-7 w-7 animate-spin text-vault-primary" />
      <p className="text-sm font-medium">{label}</p>
    </div>
  );
};
