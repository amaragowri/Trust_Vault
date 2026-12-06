import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft, FileQuestion } from 'lucide-react';
import { Button } from '@/components/common/Button';

export const NotFoundPage: React.FC = () => {
  return (
    <div className="min-h-screen flex items-center justify-center bg-vault-bg px-4">
      <div className="max-w-md text-center space-y-5">
        <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-vault-primary/15 text-vault-primary">
          <FileQuestion className="h-7 w-7" />
        </div>
        <h1 className="text-2xl font-bold text-vault-text">Page Not Found (404)</h1>
        <p className="text-sm text-vault-muted">
          The page or document you requested does not exist or may have been removed.
        </p>
        <div className="flex justify-center gap-3 pt-2">
          <Link to="/dashboard">
            <Button leftIcon={<ArrowLeft className="h-4 w-4" />}>Return to Dashboard</Button>
          </Link>
        </div>
      </div>
    </div>
  );
};
