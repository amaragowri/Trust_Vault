import React from 'react';

export interface InputProps extends React.InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  error?: string;
  helperText?: string;
  leftIcon?: React.ReactNode;
  rightElement?: React.ReactNode;
}

export const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ label, error, helperText, leftIcon, rightElement, id, className = '', ...rest }, ref) => {
    const inputId = id || rest.name;

    return (
      <div className="w-full space-y-1.5">
        {label && (
          <label htmlFor={inputId} className="block text-sm font-medium text-vault-text">
            {label}
          </label>
        )}
        <div className="relative flex items-center">
          {leftIcon && (
            <div className="pointer-events-none absolute left-3 text-vault-muted">{leftIcon}</div>
          )}
          <input
            ref={ref}
            id={inputId}
            aria-invalid={Boolean(error)}
            className={`w-full rounded-lg border bg-vault-bg px-3 py-2 text-sm text-vault-text placeholder:text-vault-muted/70 transition-colors focus:outline-none focus:ring-2 focus:ring-vault-primary/60 disabled:opacity-50 disabled:cursor-not-allowed ${
              leftIcon ? 'pl-10' : ''
            } ${rightElement ? 'pr-10' : ''} ${
              error ? 'border-vault-danger focus:ring-vault-danger/60' : 'border-vault-border'
            } ${className}`}
            {...rest}
          />
          {rightElement && <div className="absolute right-2.5 flex items-center">{rightElement}</div>}
        </div>
        {error ? (
          <p className="text-xs text-vault-danger" role="alert">
            {error}
          </p>
        ) : helperText ? (
          <p className="text-xs text-vault-muted">{helperText}</p>
        ) : null}
      </div>
    );
  }
);

Input.displayName = 'Input';
