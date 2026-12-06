import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Eye, EyeOff, Lock, Mail, ShieldCheck, User } from 'lucide-react';
import { Input } from '@/components/common/Input';
import { Button } from '@/components/common/Button';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { ApiError } from '@/services/api';
import { evaluatePasswordStrength } from '@/utils/format';

const registerSchema = z
  .object({
    fullName: z
      .string()
      .trim()
      .min(2, 'Full name must be at least 2 characters')
      .max(120, 'Full name is too long'),
    email: z.string().trim().email('Enter a valid email address').max(254, 'Email is too long'),
    password: z
      .string()
      .min(12, 'Password must be at least 12 characters')
      .max(256, 'Password cannot exceed 256 characters'),
    confirmPassword: z.string(),
    acceptTerms: z.boolean().refine((val) => val === true, {
      message: 'You must accept the security and privacy terms',
    }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type RegisterFormValues = z.infer<typeof registerSchema>;

export const RegisterPage: React.FC = () => {
  const { register: registerAccount } = useAuth();
  const { showToast } = useToast();
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [serverError, setServerError] = useState<string | null>(null);

  const {
    register,
    handleSubmit,
    watch,
    formState: { errors, isSubmitting },
  } = useForm<RegisterFormValues>({
    resolver: zodResolver(registerSchema),
    defaultValues: {
      fullName: '',
      email: '',
      password: '',
      confirmPassword: '',
      acceptTerms: false,
    },
  });

  const passwordValue = watch('password');
  const strength = evaluatePasswordStrength(passwordValue || '');

  const onSubmit = async (values: RegisterFormValues) => {
    setServerError(null);
    try {
      await registerAccount({
        fullName: values.fullName.trim(),
        email: values.email.trim().toLowerCase(),
        password: values.password,
      });
      showToast({
        variant: 'success',
        title: 'Account created',
        description: 'Your TrustVault workspace is ready.',
      });
      navigate('/dashboard', { replace: true });
    } catch (err) {
      if (err instanceof ApiError) {
        if (err.status === 409) {
          setServerError('An account with this email address already exists.');
        } else {
          setServerError(err.message);
        }
      } else {
        setServerError('Unable to complete registration.');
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
          <h1 className="mt-6 text-2xl font-bold text-vault-text">Create your account</h1>
          <p className="mt-1.5 text-sm text-vault-muted">
            Store and share sensitive PDFs with verifiable access control.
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
              label="Full Name"
              type="text"
              autoComplete="name"
              placeholder="Jane Doe"
              leftIcon={<User className="h-4 w-4" />}
              error={errors.fullName?.message}
              {...register('fullName')}
            />

            <Input
              label="Email address"
              type="email"
              autoComplete="email"
              placeholder="jane@company.com"
              leftIcon={<Mail className="h-4 w-4" />}
              error={errors.email?.message}
              {...register('email')}
            />

            <div>
              <Input
                label="Password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="At least 12 characters"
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
              {passwordValue && (
                <div className="mt-2 space-y-1">
                  <div className="flex gap-1 h-1.5">
                    {[1, 2, 3, 4].map((segment) => (
                      <div
                        key={segment}
                        className={`flex-1 rounded-full transition-colors ${
                          strength.score >= segment ? strength.colorClass : 'bg-vault-border'
                        }`}
                      />
                    ))}
                  </div>
                  <p className="text-xs text-vault-muted">
                    Strength: <span className="font-medium text-vault-text">{strength.label}</span>
                  </p>
                </div>
              )}
            </div>

            <Input
              label="Confirm Password"
              type={showConfirmPassword ? 'text' : 'password'}
              autoComplete="new-password"
              placeholder="Re-enter your password"
              leftIcon={<Lock className="h-4 w-4" />}
              error={errors.confirmPassword?.message}
              rightElement={
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="text-vault-muted hover:text-vault-text p-1"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="h-4 w-4" />
                  ) : (
                    <Eye className="h-4 w-4" />
                  )}
                </button>
              }
              {...register('confirmPassword')}
            />

            <div className="space-y-1 pt-1">
              <label className="flex items-start gap-2.5 text-xs text-vault-muted cursor-pointer">
                <input
                  type="checkbox"
                  className="mt-0.5 h-4 w-4 rounded border-vault-border bg-vault-bg text-vault-primary focus:ring-vault-primary"
                  {...register('acceptTerms')}
                />
                <span>
                  I understand that all document actions are logged in an immutable audit trail and
                  agree to the TrustVault security policy.
                </span>
              </label>
              {errors.acceptTerms && (
                <p className="text-xs text-vault-danger" role="alert">
                  {errors.acceptTerms.message}
                </p>
              )}
            </div>

            <Button type="submit" className="w-full" isLoading={isSubmitting}>
              Create account
            </Button>
          </form>

          <p className="mt-6 text-center text-sm text-vault-muted">
            Already have an account?{' '}
            <Link to="/login" className="font-medium text-vault-primary hover:underline">
              Sign in
            </Link>
          </p>
        </div>
      </div>
    </div>
  );
};
