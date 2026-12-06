import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, ShieldAlert } from 'lucide-react';
import { Button } from '@/components/common/Button';

export const UnauthorizedPage: React.FC = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-vault-bg px-4">
      <div className="max-w-md text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-vault-danger/15 text-vault-danger">
          <ShieldAlert className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold text-vault-text">Access Denied (403)</h1>
        <p className="text-sm text-vault-muted">
          You do not have the required permissions to view this resource. If you believe this is an
          error, contact your administrator.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link to="/dashboard">
            <Button leftIcon={<ArrowLeft className="h-4 w-4" />}>Back to Dashboard</Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
