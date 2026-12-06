import React from 'react';
import { NavLink, useNavigate } from 'react-router-dom';
import {
  Activity,
  FileCheck2,
  FileText,
  FolderLock,
  KeyRound,
  LayoutDashboard,
  Lock,
  LogOut,
  ScrollText,
  Settings,
  ShieldAlert,
  ShieldCheck,
  Upload,
  User,
  UserCog,
  Users,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';

export interface NavItem {
  label: string;
  to: string;
  icon: React.ReactNode;
}

export const MAIN_NAV: NavItem[] = [
  { label: 'Dashboard', to: '/dashboard', icon: <LayoutDashboard className="h-4 w-4" /> },
  { label: 'My Documents', to: '/documents', icon: <FileText className="h-4 w-4" /> },
  { label: 'Shared With Me', to: '/shared', icon: <Users className="h-4 w-4" /> },
  { label: 'Upload Document', to: '/documents/upload', icon: <Upload className="h-4 w-4" /> },
];

export const SECURITY_NAV: NavItem[] = [
  { label: 'Security Center', to: '/security', icon: <ShieldCheck className="h-4 w-4" /> },
  { label: 'Permission Management', to: '/permissions', icon: <KeyRound className="h-4 w-4" /> },
  { label: 'Audit Logs', to: '/audit', icon: <ScrollText className="h-4 w-4" /> },
  { label: 'Audit Verification', to: '/audit/verify', icon: <FileCheck2 className="h-4 w-4" /> },
  { label: 'Security Events', to: '/security/events', icon: <ShieldAlert className="h-4 w-4" /> },
  { label: 'Sessions', to: '/sessions', icon: <Activity className="h-4 w-4" /> },
];

export const ADMIN_NAV: NavItem[] = [
  { label: 'Admin Dashboard', to: '/admin', icon: <Lock className="h-4 w-4" /> },
  { label: 'User Management', to: '/admin/users', icon: <UserCog className="h-4 w-4" /> },
  { label: 'Security Reports', to: '/reports', icon: <FolderLock className="h-4 w-4" /> },
];

interface SidebarContentProps {
  onNavigate?: () => void;
}

export const SidebarContent: React.FC<SidebarContentProps> = ({ onNavigate }) => {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = async () => {
    await logout();
    onNavigate?.();
    navigate('/login');
  };

  const renderSection = (title: string, items: NavItem[]) => (
    <div className="space-y-1">
      <p className="px-3 text-[11px] font-semibold uppercase tracking-wider text-vault-muted/80">
        {title}
      </p>
      <div className="space-y-0.5">
        {items.map((item) => (
          <NavLink
            key={item.to}
            to={item.to}
            end={item.to === '/documents' || item.to === '/audit' || item.to === '/security' || item.to === '/admin'}
            onClick={onNavigate}
            className={({ isActive }) =>
              `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
                isActive
                  ? 'bg-vault-primary/15 text-vault-primary border border-vault-primary/25'
                  : 'text-vault-muted hover:bg-vault-card-hover hover:text-vault-text border border-transparent'
              }`
            }
          >
            {item.icon}
            <span className="truncate">{item.label}</span>
          </NavLink>
        ))}
      </div>
    </div>
  );

  return (
    <div className="flex h-full flex-col bg-vault-sidebar border-r border-vault-border">
      <div className="flex h-16 items-center gap-2.5 border-b border-vault-border px-5 shrink-0">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-vault-primary text-white">
          <ShieldCheck className="h-5 w-5" />
        </div>
        <div className="flex flex-col">
          <span className="text-base font-bold tracking-tight text-vault-text">TrustVault</span>
          <span className="text-[10px] font-medium uppercase tracking-widest text-vault-muted">
            Zero-Trust Vault
          </span>
        </div>
      </div>

      <nav aria-label="Sidebar navigation" className="flex-1 overflow-y-auto px-3 py-5 space-y-6">
        {renderSection('Main', MAIN_NAV)}
        {renderSection('Security', SECURITY_NAV)}
        {user?.role === 'admin' && renderSection('Admin', ADMIN_NAV)}
      </nav>

      <div className="border-t border-vault-border p-3 space-y-0.5 shrink-0">
        <NavLink
          to="/settings"
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-vault-primary/15 text-vault-primary'
                : 'text-vault-muted hover:bg-vault-card-hover hover:text-vault-text'
            }`
          }
        >
          <Settings className="h-4 w-4" />
          <span>Settings</span>
        </NavLink>
        <NavLink
          to="/profile"
          onClick={onNavigate}
          className={({ isActive }) =>
            `flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors ${
              isActive
                ? 'bg-vault-primary/15 text-vault-primary'
                : 'text-vault-muted hover:bg-vault-card-hover hover:text-vault-text'
            }`
          }
        >
          <User className="h-4 w-4" />
          <span>Profile</span>
        </NavLink>
        <button
          type="button"
          onClick={() => void handleLogout()}
          className="flex w-full items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium text-vault-danger hover:bg-vault-danger/10 transition-colors"
        >
          <LogOut className="h-4 w-4" />
          <span>Logout</span>
        </button>
      </div>
    </div>
  );
};

export const Sidebar: React.FC = () => {
  return (
    <aside className="hidden lg:fixed lg:inset-y-0 lg:left-0 lg:z-30 lg:block lg:w-64">
      <SidebarContent />
    </aside>
  );
};
