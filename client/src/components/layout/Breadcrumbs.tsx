import React from 'react';
import { Link } from 'react-router-dom';
import { ChevronRight } from 'lucide-react';

export interface BreadcrumbItem {
  label: string;
  to?: string;
}

export interface BreadcrumbsProps {
  items: BreadcrumbItem[];
}

export const Breadcrumbs: React.FC<BreadcrumbsProps> = ({ items }) => {
  return (
    <nav aria-label="Breadcrumb" className="flex items-center gap-1.5 text-xs text-vault-muted">
      <Link to="/dashboard" className="hover:text-vault-text transition-colors">
        TrustVault
      </Link>
      {items.map((item, idx) => (
        <React.Fragment key={`${item.label}-${idx}`}>
          <ChevronRight className="h-3.5 w-3.5 shrink-0" />
          {item.to ? (
            <Link to={item.to} className="hover:text-vault-text transition-colors">
              {item.label}
            </Link>
          ) : (
            <span className="font-medium text-vault-text truncate max-w-[200px]">{item.label}</span>
          )}
        </React.Fragment>
      ))}
    </nav>
  );
};
