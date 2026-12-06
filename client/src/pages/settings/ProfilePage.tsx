import React, { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { useMutation } from '@tanstack/react-query';
import { Mail, Shield, User as UserIcon } from 'lucide-react';
import { DashboardLayout } from '@/components/layout/DashboardLayout';
import { Input } from '@/components/common/Input';
import { Button } from '@/components/common/Button';
import { Badge } from '@/components/common/Badge';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { userService } from '@/services/userService';
import { ApiError } from '@/services/api';
import { formatDate } from '@/utils/format';

const profileSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name must be at least 2 characters').max(120),
  email: z.string().trim().email('Enter a valid email address').max(254),
});

type ProfileFormValues = z.infer<typeof profileSchema>;

export const ProfilePage: React.FC = () => {
  const { user, setUser } = useAuth();
  const { showToast } = useToast();
  const [isEditing, setIsEditing] = useState(false);

  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<ProfileFormValues>({
    resolver: zodResolver(profileSchema),
    defaultValues: {
      fullName: user?.fullName || '',
      email: user?.email || '',
    },
  });

  useEffect(() => {
    if (user) {
      reset({ fullName: user.fullName || '', email: user.email });
    }
  }, [user, reset]);

  const updateMutation = useMutation({
    mutationFn: (values: ProfileFormValues) =>
      userService.updateProfile({
        fullName: values.fullName.trim(),
        email: values.email.trim().toLowerCase(),
      }),
    onSuccess: (updated) => {
      setUser(updated);
      setIsEditing(false);
      showToast({
        variant: 'success',
        title: 'Profile updated',
        description: 'Your account details have been saved.',
      });
    },
    onError: (err) => {
      showToast({
        variant: 'error',
        title: 'Update failed',
        description: err instanceof ApiError ? err.message : 'Unable to update profile.',
      });
    },
  });

  const handleCancel = () => {
    reset({
      fullName: user?.fullName || '',
      email: user?.email || '',
    });
    setIsEditing(false);
  };

  return (
    <DashboardLayout title="User Profile" breadcrumbs={[{ label: 'Profile' }]}>
      <div className="max-w-2xl space-y-6">
        <div className="rounded-xl border border-vault-border bg-vault-card p-6 space-y-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-vault-border pb-5">
            <div className="flex items-center gap-4">
              <div className="flex h-14 w-14 items-center justify-center rounded-full bg-vault-primary/20 text-vault-primary text-xl font-bold">
                {user?.fullName?.charAt(0).toUpperCase() || user?.email?.charAt(0).toUpperCase() || 'U'}
              </div>
              <div>
                <h2 className="text-lg font-semibold text-vault-text">
                  {user?.fullName || user?.email}
                </h2>
                <div className="mt-1 flex items-center gap-2">
                  <Badge variant={user?.role === 'admin' ? 'secondary' : 'primary'}>
                    <Shield className="h-3 w-3" />
                    {user?.role?.toUpperCase() || 'USER'}
                  </Badge>
                  <span className="text-xs text-vault-muted">
                    Member since {formatDate(user?.createdAt)}
                  </span>
                </div>
              </div>
            </div>

            {!isEditing && (
              <Button variant="outline" onClick={() => setIsEditing(true)}>
                Edit Profile
              </Button>
            )}
          </div>

          <form
            onSubmit={handleSubmit((values) => updateMutation.mutate(values))}
            className="space-y-4"
            noValidate
          >
            <Input
              label="Full Name"
              disabled={!isEditing}
              leftIcon={<UserIcon className="h-4 w-4" />}
              error={errors.fullName?.message}
              {...register('fullName')}
            />

            <Input
              label="Email Address"
              type="email"
              disabled={!isEditing}
              leftIcon={<Mail className="h-4 w-4" />}
              error={errors.email?.message}
              {...register('email')}
            />

            <div className="grid gap-4 sm:grid-cols-2 pt-2">
              <div className="rounded-lg border border-vault-border bg-vault-bg/60 p-3">
                <span className="text-xs text-vault-muted">Account Role</span>
                <p className="mt-1 text-sm font-medium text-vault-text capitalize">
                  {user?.role || 'user'}
                </p>
              </div>
              <div className="rounded-lg border border-vault-border bg-vault-bg/60 p-3">
                <span className="text-xs text-vault-muted">Account Created</span>
                <p className="mt-1 text-sm font-medium text-vault-text">
                  {formatDate(user?.createdAt)}
                </p>
              </div>
            </div>

            {isEditing && (
              <div className="flex items-center justify-end gap-3 pt-4 border-t border-vault-border">
                <Button type="button" variant="outline" onClick={handleCancel}>
                  Cancel
                </Button>
                <Button type="submit" isLoading={updateMutation.isPending}>
                  Save Changes
                </Button>
              </div>
            )}
          </form>
        </div>
      </div>
    </DashboardLayout>
  );
};
