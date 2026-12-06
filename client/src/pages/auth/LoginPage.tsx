import React, { useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Lock, Mail, ShieldCheck } from 'lucide-react';
import { Input } from '@/components/common/Input';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ApiError } from '@/services/api';

const loginSchema = z.object({
  email: z.string().trim().email('Enter a valid email address').max(254, 'Email is too long'),
  password: z.string().min(12, 'Password must be at least 12 characters').max(256),
});

type LoginFormValues = z.infer<typeof loginSchema>;

export const LoginPage: React.FC = () => {
  const { login } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [showPassword, setShowPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const from = (location.state as { from?: string } | null)?.from || '/dashboard';

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    defaultValues: {
      email: '',
      password: '',
    },
  });

  const onSubmit = async (values: LoginFormValues) => {
    setServerError(null);
    try {
      await login({
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      showToast({
        variant: 'success',
        title: 'Signed in',
        description: 'Welcome back to TrustVault.',
      });
      navigate(from, { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        setServerError(
          err.status === 401 ? 'Invalid email or password.' : err.message
        );
      } else {
        setServerError('Unable to reach authentication server.');
      }
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-vault-bg px-4 py-12">
      <div className="w-full max-w-md space-y-6">
        <div className="text-center">
          <Link to="/" className="inline-flex items-center gap-2.5">
            <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-vault-primary text-white">
              <ShieldCheck className="h-6 w-6" />
            </div>
            <span className="text-xl font-bold tracking-tight text-vault-text">TrustVault</span>
          </Link>
          <h1 className="mt-6 text-2xl font-bold text-vault-text">Sign in to your vault</h1>
          <p className="mt-1.5 text-sm text-vault-muted">
            Private documents. Controlled access.
          </p>
        </div>

        <div className="rounded-xl border border-vault-border bg-vault-card p-6 sm:p-8 shadow-xl">
          {serverError && (
            <div
              role="alert"
              className="mb-5 rounded-lg border border-vault-danger/40 bg-vault-danger/10 px-4 py-3 text-sm text-vault-danger"
            >
              {serverError}
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4" noValidate>
            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="you@company.com"
              leftIcon={<Mail className="h-4 w-4" />}
              error={errors.email?.message}
              {...register('email')}
            />

            <Input
              label="Password"
              type={showPassword ? 'text' : 'password'}
              autoComplete="current-password"
              placeholder="Minimum 12 characters"
              leftIcon={<Lock className="h-4 w-4" />}
              error={errors.password?.message}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="text-vault-muted hover:text-vault-text p-1"
                >
                  {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
                </button>
              }
              {...register('password')}
            />

            <div className="flex items-center justify-between text-xs text-vault-muted pt-1">
              <span>Server-side session (8h expiry)</span>
              <span title="Password reset requires administrator or backend support">
                Need help? Contact admin
              </span>
            </div>

            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              Sign in
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-vault-muted">
            Don&apos;t have an account?{' '}
            <Link to="/register" className="font-medium text-vault-primary hover:underline">
              Create an account
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
