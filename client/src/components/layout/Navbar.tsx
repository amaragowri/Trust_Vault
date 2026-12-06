import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  ChevronDown,
  LogOut,
  Menu,
  Moon,
  Search,
  Settings,
  Sun,
  User as UserIcon,
} from 'lucide-react';
import { useAuth } from '@/context/AuthContext';
import { useTheme } from '@/context/ThemeContext';
import { Breadcrumbs, type BreadcrumbItem } from './Breadcrumbs';

export interface NavbarProps {
  title: string;
  breadcrumbs?: BreadcrumbItem[];
  onOpenMobileMenu: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({ title, breadcrumbs = [], onOpenMobileMenu }) => {
  const { user, logout } = useAuth();
  const { theme, toggleTheme } = useTheme();
  const navigate = useNavigate();
  const [searchQuery, setSearchQuery] = useState('');
  const [profileOpen, setProfileOpen] = useState(false);

  const handleGlobalSearch = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    navigate(`/documents?search=${encodeURIComponent(trimmed)}`);
  };

  const handleLogout = async () => {
    setProfileOpen(false);
    await logout();
    navigate('/login');
  };

  return (
    <header className="sticky top-0 z-20 border-b border-vault-border bg-vault-sidebar/90 backdrop-blur-md">
      <div className="flex h-16 items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <div className="flex items-center gap-3 min-w-0">
          <button
            type="button"
            onClick={onOpenMobileMenu}
            aria-label="Open navigation menu"
            className="rounded-lg p-2 text-vault-muted hover:bg-vault-card-hover hover:text-vault-text lg:hidden"
          >
            <Menu className="h-5 w-5" />
          </button>
          <div className="min-w-0">
            <h1 className="text-base sm:text-lg font-semibold text-vault-text truncate">{title}</h1>
            {breadcrumbs.length > 0 && (
              <div className="hidden sm:block">
                <Breadcrumbs items={breadcrumbs} />
              </div>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2 sm:gap-3">
          <form onSubmit={handleGlobalSearch} className="hidden md:flex items-center relative">
            <Search className="pointer-events-none absolute left-3 h-4 w-4 text-vault-muted" />
            <input
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search documents..."
              aria-label="Global document search"
              className="w-56 lg:w-64 rounded-lg border border-vault-border bg-vault-bg py-1.5 pl-9 pr-3 text-sm text-vault-text placeholder:text-vault-muted/70 focus:outline-none focus:ring-2 focus:ring-vault-primary/60"
            />
          </form>

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={`Switch to ${theme === 'dark' ? 'light' : 'dark'} theme`}
            className="rounded-lg border border-vault-border bg-vault-bg p-2 text-vault-muted hover:text-vault-text hover:bg-vault-card-hover transition-colors"
          >
            {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
          </button>

          <div className="relative">
            <button
              type="button"
              onClick={() => setProfileOpen((prev) => !prev)}
              aria-expanded={profileOpen}
              aria-haspopup="menu"
              className="flex items-center gap-2 rounded-lg border border-vault-border bg-vault-bg px-2.5 py-1.5 text-sm hover:bg-vault-card-hover transition-colors"
            >
              <div className="flex h-6 w-6 items-center justify-center rounded-full bg-vault-primary/20 text-vault-primary text-xs font-semibold">
                {user?.fullName?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
              </div>
              <span className="hidden sm:inline max-w-[140px] truncate text-vault-text font-medium">
                {user?.fullName || user?.email}
              </span>
              <ChevronDown className="h-3.5 w-3.5 text-vault-muted" />
            </button>

            {profileOpen && (
              <>
                <div
                  className="fixed inset-0 z-10"
                  onClick={() => setProfileOpen(false)}
                  aria-hidden="true"
                />
                <div
                  role="menu"
                  className="absolute right-0 z-20 mt-2 w-56 rounded-xl border border-vault-border bg-vault-card p-1.5 shadow-xl"
                >
                  <div className="border-b border-vault-border px-3 py-2">
                    <p className="text-sm font-medium text-vault-text truncate">
                      {user?.fullName || 'Account'}
                    </p>
                    <p className="text-xs text-vault-muted truncate">{user?.email}</p>
                  </div>
                  <Link
                    to="/profile"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                    className="mt-1 flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-vault-text hover:bg-vault-card-hover"
                  >
                    <UserIcon className="h-4 w-4 text-vault-muted" />
                    Profile
                  </Link>
                  <Link
                    to="/settings"
                    role="menuitem"
                    onClick={() => setProfileOpen(false)}
                    className="flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-vault-text hover:bg-vault-card-hover"
                  >
                    <Settings className="h-4 w-4 text-vault-muted" />
                    Security Settings
                  </Link>
                  <button
                    type="button"
                    role="menuitem"
                    onClick={() => void handleLogout()}
                    className="flex w-full items-center gap-2.5 rounded-lg px-3 py-2 text-sm text-vault-danger hover:bg-vault-danger/10"
                  >
                    <LogOut className="h-4 w-4" />
                    Sign out
                  </button>
                </div>
              </>
            )}
          </div>
        </div>
      </div>
    </header>
  );
};
