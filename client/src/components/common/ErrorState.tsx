import React from 'react';
import { AlertCircle, RefreshCw } from 'lucide-react';
import { Button } from './Button';

export interface ErrorStateProps {
  title?: string;
  message: string;
  onRetry?: () => void;
}

export const ErrorState: React.FC<ErrorStateProps> = ({
  title = 'Unable to load data',
  message,
  onRetry,
}) => {
  return (
    <div
      role="alert"
      className="flex flex-col items-center justify-center rounded-xl border border-vault-danger/30 bg-vault-danger/5 px-6 py-10 text-center"
    >
      <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-full bg-vault-danger/15 text-vault-danger">
        <AlertCircle className="h-5 w-5" />
      </div>
      <h3 className="text-base font-semibold text-vault-text">{title}</h3>
      <p className="mt-1 max-w-md text-sm text-vault-muted">{message}</p>
      {onRetry && (
        <Button
          variant="outline"
          size="sm"
          className="mt-4"
          onClick={onRetry}
          leftIcon={<RefreshCw className="h-4 w-4" />}
        >
          Retry
        </Button>
      )}
    </div>
  );
};
