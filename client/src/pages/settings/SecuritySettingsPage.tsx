import React, { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation, useQuery } from '@tanstack/react-query';
import { Bell, Eye, EyeOff, Lock, ShieldCheck } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Input } from '@/components/common/Input';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { userService } from '@/services/userService';
import { useToast } from '@/context/ToastContext';
import { ApiError } from '@/services/api';
import { evaluatePasswordStrength } from '@/utils/format';

const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'Current password is required'),
    newPassword: z
      .string()
      .min(12, 'New password must be at least 12 characters')
      .max(256, 'New password cannot exceed 256 characters'),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: 'Passwords do not match',
    path: ['confirmPassword'],
  });

type ChangePasswordValues = z.infer<typeof changePasswordSchema>;

export const SecuritySettingsPage: React.FC = () => {
  const { showToast } = useToast();
  const [showPasswords, setShowPasswords] = useState(false);

  const { data: settings, refetch } = useQuery({
    queryKey: ['security-settings'],
    queryFn: () => userService.getSecuritySettings(),
  });

  const {
    register,
    handleSubmit,
    watch,
    reset,
    formState: { errors },
  } = useForm<ChangePasswordValues>({
    resolver: zodResolver(changePasswordSchema),
    defaultValues: {
      currentPassword: '',
      newPassword: '',
      confirmPassword: '',
    },
  });

  const newPasswordValue = watch('newPassword');
  const strength = evaluatePasswordStrength(newPasswordValue || '');

  const passwordMutation = useMutation({
    mutationFn: (values: ChangePasswordValues) =>
      userService.changePassword({
        currentPassword: values.currentPassword,
        newPassword: values.newPassword,
      }),
    onSuccess: () => {
      reset();
      showToast({
        variant: 'success',
        title: 'Password changed',
        description: 'Your account password has been updated.',
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Password update failed',
        description: err instanceof ApiError ? err.message : 'Unable to change password.',
      });
    },
  });

  const settingsMutation = useMutation({
    mutationFn: (payload: { securityNotifications?: boolean; sessionTimeoutMinutes?: number }) =>
      userService.updateSecuritySettings(payload),
    onSuccess: () => {
      void refetch();
      showToast({ variant: 'success', title: 'Security preferences saved' });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Update failed',
        description: err instanceof ApiError ? err.message : 'Unable to update security settings.',
      });
    },
  });

  return (
    <DashboardLayout
      title="Security Settings"
      breadcrumbs={[{ label: 'Settings' }]}
    >
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Change Password */}
        <div className="rounded-xl border border-vault-border bg-vault-card p-6 space-y-5">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2.5">
              <Lock className="h-5 w-5 text-vault-primary" />
              <h2 className="text-base font-semibold text-vault-text">Change Password</h2>
            </div>
            <button
              type="button"
              onClick={() => setShowPasswords((p) => !p)}
              className="inline-flex items-center gap-1.5 text-xs text-vault-muted hover:text-vault-text"
            >
              {showPasswords ? <EyeOff className="h-3.5 w-3.5" /> : <Eye className="h-3.5 w-3.5" />}
              {showPasswords ? 'Hide' : 'Show'}
            </button>
          </div>

          <form
            onSubmit={handleSubmit((values) => passwordMutation.mutate(values))}
            className="space-y-4"
            noValidate
          >
            <Input
              label="Current Password"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="current-password"
              error={errors.currentPassword?.message}
              {...register('currentPassword')}
            />

            <div>
              <Input
                label="New Password"
                type={showPasswords ? 'text' : 'password'}
                autoComplete="new-password"
                placeholder="Minimum 12 characters"
                error={errors.newPassword?.message}
                {...register('newPassword')}
              />
              {newPasswordValue && (
                <div className="mt-2 space-y-1">
                  <div className="flex gap-1 h-1.5">
                    {[1, 2, 3, 4].map((seg) => (
                      <div
                        key={seg}
                        className={`flex-1 rounded-full ${
                          strength.score >= seg ? strength.colorClass : 'bg-vault-border'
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
              label="Confirm New Password"
              type={showPasswords ? 'text' : 'password'}
              autoComplete="new-password"
              error={errors.confirmPassword?.message}
              {...register('confirmPassword')}
            />

            <Button type="submit" isLoading={passwordMutation.isPending}>
              Update Password
            </Button>
          </form>
        </div>

        {/* Preferences & Account Security Info */}
        <div className="space-y-6">
          <div className="rounded-xl border border-vault-border bg-vault-card p-6 space-y-4">
            <div className="flex items-center gap-2.5">
              <Bell className="h-5 w-5 text-vault-secondary" />
              <h2 className="text-base font-semibold text-vault-text">Security Preferences</h2>
            </div>

            <div className="flex items-center justify-between gap-4 border-b border-vault-border pb-4">
              <div>
                <p className="text-sm font-medium text-vault-text">Security Notifications</p>
                <p className="text-xs text-vault-muted">
                  Receive alerts for suspicious logins or permission changes.
                </p>
              </div>
              <input
                type="checkbox"
                aria-label="Toggle security notifications"
                checked={Boolean(settings?.securityNotifications)}
                onChange={(e) =>
                  settingsMutation.mutate({ securityNotifications: e.target.checked })
                }
                className="h-4 w-4 rounded border-vault-border bg-vault-bg text-vault-primary"
              />
            </div>

            {settings?.supportsSessionTimeoutConfig && (
              <div className="flex items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-vault-text">Session Timeout</p>
                  <p className="text-xs text-vault-muted">
                    Duration before an idle session expires automatically.
                  </p>
                </div>
                <select
                  aria-label="Session timeout"
                  value={settings.sessionTimeoutMinutes}
                  onChange={(e) =>
                    settingsMutation.mutate({ sessionTimeoutMinutes: Number(e.target.value) })
                  }
                  className="rounded-lg border border-vault-border bg-vault-bg px-3 py-1.5 text-sm text-vault-text"
                >
                  <option value={60}>1 hour</option>
                  <option value={240}>4 hours</option>
                  <option value={480}>8 hours</option>
                </select>
              </div>
            )}
          </div>

          <div className="rounded-xl border border-vault-border bg-vault-card p-6 space-y-3">
            <div className="flex items-center gap-2.5">
              <ShieldCheck className="h-5 w-5 text-vault-success" />
              <h2 className="text-base font-semibold text-vault-text">
                Account Security Information
              </h2>
            </div>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-vault-muted">Password Hashing</span>
                <Badge variant="success">Argon2</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-vault-muted">Session Storage</span>
                <Badge variant="primary">Server-Side HttpOnly</Badge>
              </div>
              <div className="flex justify-between">
                <span className="text-vault-muted">CSRF Protection</span>
                <Badge variant="success">Enabled</Badge>
              </div>
            </div>
          </div>
        </div>
      </div>
    </DashboardLayout>
  );
};
