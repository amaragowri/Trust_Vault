import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  CheckCircle2,
  Eye,
  FileCheck2,
  FileText,
  KeyRound,
  Lock,
  Menu,
  Share2,
  ShieldCheck,
  Upload,
  X,
} from 'lucide-react';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/context/AuthContext';

export const LandingPage: React.FC = () => {
  const { isAuthenticated } = useAuth();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const navLinks = [
    { label: 'Features', href: '#features' },
    { label: 'Security', href: '#security' },
    { label: 'How It Works', href: '#how-it-works' },
  ];

  const closeMobileMenu = () => setMobileMenuOpen(false);

  return (
    <div className="min-h-screen bg-[#080F1E] text-slate-100 selection:bg-blue-500/30">
      {/* Navbar */}
      <header className="sticky top-0 z-40 border-b border-slate-800/80 bg-[#080F1E]/85 backdrop-blur-md">
        <div className="mx-auto flex h-16 max-w-7xl items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link
            to="/"
            className="flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
          >
            <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-gradient-to-br from-blue-500 to-violet-600 text-white shadow-sm">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <span className="text-lg font-bold tracking-tight text-white">TrustVault</span>
          </Link>

          <nav aria-label="Primary navigation" className="hidden md:flex items-center gap-8 text-sm font-medium text-slate-300">
            {navLinks.map((link) => (
              <a
                key={link.href}
                href={link.href}
                className="rounded-md px-1 py-1 transition-colors hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
              >
                {link.label}
              </a>
            ))}
          </nav>

          <div className="hidden md:flex items-center gap-3">
            {isAuthenticated ? (
              <Link to="/dashboard">
                <Button size="sm" rightIcon={<ArrowRight className="h-4 w-4" />}>
                  Dashboard
                </Button>
              </Link>
            ) : (
              <>
                <Link
                  to="/login"
                  className="rounded-lg px-3.5 py-2 text-sm font-medium text-slate-300 transition-colors hover:bg-slate-800/70 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
                >
                  Sign In
                </Link>
                <Link to="/register">
                  <Button
                    size="sm"
                    className="bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 border-0 shadow-sm"
                  >
                    Get Started
                  </Button>
                </Link>
              </>
            )}
          </div>

          {/* Mobile menu toggle */}
          <button
            type="button"
            onClick={() => setMobileMenuOpen((prev) => !prev)}
            aria-expanded={mobileMenuOpen}
            aria-label={mobileMenuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex items-center justify-center rounded-lg p-2 text-slate-300 hover:bg-slate-800 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 md:hidden"
          >
            {mobileMenuOpen ? <X className="h-5 w-5" /> : <Menu className="h-5 w-5" />}
          </button>
        </div>

        {/* Mobile Drawer */}
        {mobileMenuOpen && (
          <div className="border-t border-slate-800 bg-[#0B1426] px-4 py-4 md:hidden">
            <nav aria-label="Mobile navigation" className="flex flex-col space-y-2">
              {navLinks.map((link) => (
                <a
                  key={link.href}
                  href={link.href}
                  onClick={closeMobileMenu}
                  className="rounded-lg px-3 py-2 text-sm font-medium text-slate-300 hover:bg-slate-800/80 hover:text-white"
                >
                  {link.label}
                </a>
              ))}
              <div className="my-2 border-t border-slate-800 pt-3 flex flex-col gap-2">
                {isAuthenticated ? (
                  <Link to="/dashboard" onClick={closeMobileMenu}>
                    <Button className="w-full">Go to Dashboard</Button>
                  </Link>
                ) : (
                  <>
                    <Link to="/login" onClick={closeMobileMenu}>
                      <Button variant="outline" className="w-full border-slate-700 text-slate-200 hover:bg-slate-800">
                        Sign In
                      </Button>
                    </Link>
                    <Link to="/register" onClick={closeMobileMenu}>
                      <Button className="w-full bg-gradient-to-r from-blue-600 to-violet-600 border-0">
                        Get Started
                      </Button>
                    </Link>
                  </>
                )}
              </div>
            </nav>
          </div>
        )}
      </header>

      {/* Hero Section */}
      <section className="relative overflow-hidden border-b border-slate-800/80 py-16 sm:py-24 lg:py-28">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-32 left-1/2 h-96 w-[44rem] -translate-x-1/2 rounded-full bg-gradient-to-r from-blue-600/15 via-violet-600/15 to-blue-500/10 blur-3xl"
        />
        <div className="relative mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid items-center gap-12 lg:grid-cols-12 lg:gap-10">
            {/* Hero Copy */}
            <div className="lg:col-span-6 text-center lg:text-left">
              <div className="mb-5 inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-500/10 px-3.5 py-1.5 text-xs font-medium text-blue-300">
                <Lock className="h-3.5 w-3.5 text-blue-400" />
                Private PDF Vault &amp; Access Governance
              </div>
              <h1 className="text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-[3.25rem] lg:leading-[1.12]">
                Your Documents.{' '}
                <span className="bg-gradient-to-r from-blue-400 to-violet-400 bg-clip-text text-transparent">
                  Your Control.
                </span>{' '}
                Your Security.
              </h1>
              <p className="mt-5 text-base leading-relaxed text-slate-300 sm:text-lg max-w-xl mx-auto lg:mx-0">
                Store confidential PDFs privately, grant recipient-specific view or download
                permissions, and verify every access event with a tamper-evident audit chain.
              </p>

              <div className="mt-8 flex flex-col sm:flex-row items-center justify-center lg:justify-start gap-3.5">
                <Link to="/register" className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 border-0 shadow-lg shadow-blue-950/50"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    Get Started Free
                  </Button>
                </Link>
                <a href="#security" className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto border-slate-700 bg-slate-900/60 text-slate-200 hover:bg-slate-800 hover:text-white"
                    leftIcon={<ShieldCheck className="h-4 w-4 text-blue-400" />}
                  >
                    Explore Security
                  </Button>
                </a>
              </div>
            </div>

            {/* Document-Security Dashboard Mockup */}
            <div className="lg:col-span-6">
              <div className="rounded-2xl border border-slate-800 bg-[#0E1729] p-4 sm:p-5 shadow-2xl shadow-black/50">
                {/* Mockup Top Bar */}
                <div className="flex items-center justify-between border-b border-slate-800 pb-3.5">
                  <div className="flex items-center gap-2">
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
                    <span className="h-2.5 w-2.5 rounded-full bg-slate-700" />
                    <span className="ml-2 font-mono text-xs text-slate-400">
                      trustvault / access-control
                    </span>
                  </div>
                  <span className="inline-flex items-center gap-1.5 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-medium text-emerald-400">
                    <CheckCircle2 className="h-3 w-3" />
                    Audit Chain Active
                  </span>
                </div>

                {/* Mockup Document Row */}
                <div className="mt-4 rounded-xl border border-slate-800 bg-[#121D33] p-4">
                  <div className="flex items-center justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-500/15 text-blue-400">
                        <FileText className="h-5 w-5" />
                      </div>
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-white">
                          Board-Governance-Policy.pdf
                        </p>
                        <p className="text-xs text-slate-400">2.4 MB · 18 pages · Private Vault</p>
                      </div>
                    </div>
                    <span className="shrink-0 rounded-md border border-violet-500/30 bg-violet-500/10 px-2 py-1 text-[11px] font-medium text-violet-300">
                      Owner Controlled
                    </span>
                  </div>

                  {/* Mockup Access Rules */}
                  <div className="mt-4 space-y-2.5 border-t border-slate-800 pt-3.5">
                    <div className="flex items-center justify-between rounded-lg bg-[#0B1220] px-3 py-2 text-xs">
                      <span className="text-slate-300 truncate">legal-counsel@company.com</span>
                      <span className="inline-flex items-center gap-1 rounded bg-blue-500/15 px-2 py-0.5 font-mono text-[11px] font-medium text-blue-300">
                        <Eye className="h-3 w-3" /> VIEW
                      </span>
                    </div>
                    <div className="flex items-center justify-between rounded-lg bg-[#0B1220] px-3 py-2 text-xs">
                      <span className="text-slate-300 truncate">audit-lead@company.com</span>
                      <span className="inline-flex items-center gap-1 rounded bg-violet-500/15 px-2 py-0.5 font-mono text-[11px] font-medium text-violet-300">
                        <KeyRound className="h-3 w-3" /> DOWNLOAD
                      </span>
                    </div>
                  </div>
                </div>

                {/* Mockup Audit Chain Snippet */}
                <div className="mt-3 rounded-xl border border-slate-800 bg-[#121D33]/80 p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-300">Latest Ledger Event</span>
                    <span className="font-mono text-[11px] text-slate-400">HMAC-SHA256</span>
                  </div>
                  <div className="mt-2 flex items-center justify-between text-xs text-slate-400">
                    <span>#42 · VIEW · Page 1 delivered</span>
                    <span className="font-mono text-[11px] text-emerald-400">Verified</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Trust Strip */}
      <section className="border-b border-slate-800/80 bg-[#0B1426] py-6">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-4 sm:grid-cols-3 text-center sm:text-left">
            {[
              {
                icon: <Share2 className="h-4 w-4 text-blue-400 shrink-0" />,
                title: 'Secure Sharing',
                desc: 'Authenticated recipient access with zero public URLs',
              },
              {
                icon: <KeyRound className="h-4 w-4 text-violet-400 shrink-0" />,
                title: 'Permission Control',
                desc: 'Enforce VIEW or DOWNLOAD tiers and revoke anytime',
              },
              {
                icon: <Activity className="h-4 w-4 text-emerald-400 shrink-0" />,
                title: 'Activity Tracking',
                desc: 'Append-only audit trail for every document action',
              },
            ].map((item) => (
              <div
                key={item.title}
                className="flex items-center justify-center sm:justify-start gap-3 rounded-xl border border-slate-800/70 bg-[#0E1729]/70 px-4 py-3"
              >
                <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-slate-800/80">
                  {item.icon}
                </div>
                <div className="text-left">
                  <p className="text-sm font-semibold text-white">{item.title}</p>
                  <p className="text-xs text-slate-400">{item.desc}</p>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Features Section (4 Cards) */}
      <section id="features" className="border-b border-slate-800/80 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-widest text-blue-400">
              Platform Capabilities
            </p>
            <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">
              Built for Controlled Document Governance
            </h2>
            <p className="mt-3 text-sm sm:text-base text-slate-400">
              Every file, permission grant, and page preview is gated by server-side authorization.
            </p>
          </div>

          <div className="mt-12 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {[
              {
                icon: <Lock className="h-5 w-5 text-blue-400" />,
                title: 'Private by Default',
                desc: 'Uploaded PDFs (up to 12 MB and 100 pages) remain accessible only to you until explicitly shared.',
              },
              {
                icon: <KeyRound className="h-5 w-5 text-violet-400" />,
                title: 'Granular Permissions',
                desc: 'Assign VIEW-only or DOWNLOAD access per recipient email and revoke access instantaneously.',
              },
              {
                icon: <Eye className="h-5 w-5 text-blue-400" />,
                title: 'Protected PDF Viewer',
                desc: 'Render authorized document pages securely in the browser without exposing permanent storage links.',
              },
              {
                icon: <FileCheck2 className="h-5 w-5 text-emerald-400" />,
                title: 'Immutable Audit Trail',
                desc: 'Verify sequential HMAC-SHA256 hash chains across uploads, shares, views, downloads, and deletions.',
              },
            ].map((card) => (
              <div
                key={card.title}
                className="group rounded-2xl border border-slate-800 bg-[#0E1729] p-6 transition-all duration-200 hover:-translate-y-0.5 hover:border-slate-700 hover:bg-[#121D33]"
              >
                <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-slate-800 bg-[#080F1E] transition-colors group-hover:border-blue-500/30">
                  {card.icon}
                </div>
                <h3 className="mt-5 text-base font-semibold text-white">{card.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{card.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works: Upload, Share, Control */}
      <section id="how-it-works" className="border-b border-slate-800/80 bg-[#0B1426]/60 py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="text-center max-w-2xl mx-auto">
            <p className="text-xs font-semibold uppercase tracking-widest text-violet-400">
              Simple Workflow
            </p>
            <h2 className="mt-2 text-2xl font-bold text-white sm:text-3xl">How It Works</h2>
            <p className="mt-3 text-sm sm:text-base text-slate-400">
              Three straightforward steps to store, distribute, and govern sensitive PDFs.
            </p>
          </div>

          <div className="mt-12 grid gap-6 md:grid-cols-3">
            {[
              {
                step: '01',
                icon: <Upload className="h-5 w-5 text-blue-400" />,
                title: 'Upload',
                desc: 'Upload validated PDF files privately to your vault with strict size and page-count checks.',
              },
              {
                step: '02',
                icon: <Share2 className="h-5 w-5 text-violet-400" />,
                title: 'Share',
                desc: 'Grant VIEW or DOWNLOAD permissions to specific colleague emails with zero public links.',
              },
              {
                step: '03',
                icon: <ShieldCheck className="h-5 w-5 text-emerald-400" />,
                title: 'Control',
                desc: 'Update permissions, revoke access immediately, and verify the cryptographic audit chain.',
              },
            ].map((item) => (
              <div
                key={item.step}
                className="rounded-2xl border border-slate-800 bg-[#0E1729] p-6 transition-colors hover:border-slate-700"
              >
                <div className="flex items-center justify-between">
                  <span className="font-mono text-xs font-semibold text-blue-400">
                    STEP {item.step}
                  </span>
                  <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-[#080F1E] border border-slate-800">
                    {item.icon}
                  </div>
                </div>
                <h3 className="mt-5 text-lg font-semibold text-white">{item.title}</h3>
                <p className="mt-2 text-sm leading-relaxed text-slate-400">{item.desc}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Security-Focused CTA Section */}
      <section id="security" className="py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="relative overflow-hidden rounded-2xl border border-slate-800 bg-gradient-to-br from-[#101B33] via-[#0E1729] to-[#151836] p-8 sm:p-12 shadow-xl">
            <div className="grid items-center gap-8 lg:grid-cols-12">
              <div className="lg:col-span-7 space-y-4">
                <div className="inline-flex items-center gap-2 rounded-full border border-violet-500/30 bg-violet-500/10 px-3 py-1 text-xs font-medium text-violet-300">
                  <ShieldCheck className="h-3.5 w-3.5" />
                  Defense-in-Depth Architecture
                </div>
                <h2 className="text-2xl font-bold text-white sm:text-3xl">
                  Security Engineered Into Every Request
                </h2>
                <p className="text-sm sm:text-base leading-relaxed text-slate-300">
                  TrustVault pairs Argon2 password hashing, server-side HttpOnly sessions, and CSRF
                  protection with an immutable HMAC-SHA256 audit ledger.
                </p>
                <ul className="grid gap-2.5 pt-2 sm:grid-cols-2 text-sm text-slate-300">
                  {[
                    'Argon2 password hashing',
                    'Server-side session tokens',
                    'CSRF & SameSite=Strict cookies',
                    'HMAC-SHA256 audit verification',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <CheckCircle2 className="h-4 w-4 text-emerald-400 shrink-0" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="lg:col-span-5 flex flex-col sm:flex-row lg:flex-col items-stretch sm:items-center lg:items-end justify-center gap-3">
                <Link to={isAuthenticated ? '/dashboard' : '/register'} className="w-full sm:w-auto">
                  <Button
                    size="lg"
                    className="w-full sm:w-auto bg-gradient-to-r from-blue-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 border-0"
                    rightIcon={<ArrowRight className="h-4 w-4" />}
                  >
                    {isAuthenticated ? 'Open Your Vault' : 'Create Free Account'}
                  </Button>
                </Link>
                <Link to="/login" className="w-full sm:w-auto">
                  <Button
                    variant="outline"
                    size="lg"
                    className="w-full sm:w-auto border-slate-700 bg-slate-900/60 text-slate-200 hover:bg-slate-800 hover:text-white"
                  >
                    Sign In to Existing Account
                  </Button>
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Footer */}
      <footer className="border-t border-slate-800/80 bg-[#060B16] py-10">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-6 text-sm text-slate-400">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-md bg-gradient-to-br from-blue-500 to-violet-600 text-white">
              <ShieldCheck className="h-4 w-4" />
            </div>
            <span className="font-semibold text-slate-200">TrustVault</span>
            <span className="text-slate-600">·</span>
            <span className="text-xs text-slate-500">Secure Document Control</span>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-6 text-xs font-medium">
            <a
              href="#features"
              className="hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
            >
              Privacy
            </a>
            <a
              href="#security"
              className="hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
            >
              Security
            </a>
            <a
              href="mailto:security@trustvault.local"
              className="hover:text-white transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 rounded"
            >
              Contact
            </a>
          </div>
        </div>
      </footer>
    </div>
  );
};
