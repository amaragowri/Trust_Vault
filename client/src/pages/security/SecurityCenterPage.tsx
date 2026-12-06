import React from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  FileCheck2,
  KeyRound,
  ScrollText,
  Settings,
  ShieldAlert,
  ShieldCheck,
} from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';

export const SecurityCenterPage: React.FC = () => {
  const sections = [
    {
      title: 'Permission Management',
      description: 'Review and revoke active VIEW and DOWNLOAD grants across your documents.',
      to: '/permissions',
      icon: <KeyRound className="h-5 w-5 text-vault-primary" />,
    },
    {
      title: 'Security Audit Logs',
      description: 'Inspect immutable, append-only records of logins, uploads, views, and shares.',
      to: '/audit',
      icon: <ScrollText className="h-5 w-5 text-vault-secondary" />,
    },
    {
      title: 'Audit Integrity Verification',
      description: 'Verify the HMAC-SHA256 hash chain to confirm no audit entries were tampered with.',
      to: '/audit/verify',
      icon: <FileCheck2 className="h-5 w-5 text-vault-success" />,
    },
    {
      title: 'Security Events',
      description: 'Monitor failed logins, unauthorized document access, and permission violations.',
      to: '/security/events',
      icon: <ShieldAlert className="h-5 w-5 text-vault-danger" />,
    },
    {
      title: 'Active Sessions',
      description: 'Inspect your current server-side session and revoke other active sessions.',
      to: '/sessions',
      icon: <Activity className="h-5 w-5 text-vault-primary" />,
    },
    {
      title: 'Security Settings',
      description: 'Update your account password and manage security notification preferences.',
      to: '/settings',
      icon: <Settings className="h-5 w-5 text-vault-muted" />,
    },
  ];

  return (
    <DashboardLayout title="Security Center" breadcrumbs={[{ label: 'Security Center' }]}>
      <div className="space-y-6">
        <div className="rounded-xl border border-vault-border bg-vault-card p-6 flex items-start gap-4">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-vault-primary/15 text-vault-primary">
            <ShieldCheck className="h-6 w-6" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-vault-text">
              TrustVault Security & Governance
            </h2>
            <p className="mt-1 text-sm text-vault-muted">
              Manage access controls, inspect cryptographic audit trails, and monitor security
              events from one central console.
            </p>
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {sections.map((item) => (
            <Link
              key={item.to}
              to={item.to}
              className="group rounded-xl border border-vault-border bg-vault-card p-5 transition-colors hover:bg-vault-card-hover flex flex-col justify-between gap-4"
            >
              <div>
                <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-vault-bg border border-vault-border">
                  {item.icon}
                </div>
                <h3 className="mt-4 text-base font-semibold text-vault-text">{item.title}</h3>
                <p className="mt-1.5 text-sm text-vault-muted">{item.description}</p>
              </div>
              <span className="inline-flex items-center gap-1 text-xs font-medium text-vault-primary group-hover:underline">
                Open module <ArrowRight className="h-3.5 w-3.5" />
              </span>
            </Link>
          ))}
        </div>
      </div>
    </DashboardLayout>
  );
};
