'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { authFetch } from '@/lib/api-client';
import { Button, Input, Label, Card, CardContent, CardHeader, CardTitle } from '@restaurant/ui';
import type { StaffUser } from '@restaurant/types';
import { UserRole } from '@restaurant/types';

interface StaffFormProps {
  staff: StaffUser | null;
  onCancel: () => void;
  onSuccess: () => void;
}

interface StaffFormValues {
  email: string;
  name: string;
  password?: string;
  phone?: string;
  role: UserRole;
  isActive: boolean;
}

const defaultRole: UserRole = UserRole.STAFF;

export default function StaffForm({ staff, onCancel, onSuccess }: StaffFormProps) {
  const [isSubmitting, setIsSubmitting] = useState(false);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<StaffFormValues>({
    defaultValues: {
      email: staff?.email ?? '',
      name: staff?.name ?? '',
      phone: staff?.phone ?? '',
      role: (staff?.role as UserRole) ?? defaultRole,
      isActive: staff?.isActive ?? true,
    },
  });

  const onSubmit = async (data: unknown) => {
    const formData = data as StaffFormValues;
    setIsSubmitting(true);

    try {
      // Build update payload with only defined fields
      const updateData: Partial<StaffFormValues> = {
        email: formData.email,
        name: formData.name,
        phone: formData.phone || undefined,
        isActive: formData.isActive,
      };

      // Include role in update (available for both create and edit)
      updateData.role = formData.role;

      if (staff) {
        // Update existing staff
        await authFetch(`/users/staff/${staff.id}`, {
          method: 'PATCH',
          body: JSON.stringify(updateData),
        });
      } else {
        // Create new staff
        await authFetch('/users/staff', {
          method: 'POST',
          body: JSON.stringify({
            email: formData.email,
            name: formData.name,
            password: formData.password,
            phone: formData.phone || undefined,
            isActive: formData.isActive,
            role: formData.role,
          }),
        });
      }
      onSuccess();
    } catch (error) {
      console.error('Failed to save staff:', error);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <Card className="mb-6">
      <CardHeader className="border-b bg-muted/30">
        <CardTitle className="text-lg">
          {staff ? 'ویرایش کارمند' : 'افزودن کارمند جدید'}
        </CardTitle>
      </CardHeader>
      <CardContent className="p-6">
        <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
          <div className="grid gap-6 md:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor="email">ایمیل *</Label>
              <Input
                id="email"
                type="email"
                disabled={!!staff}
                placeholder="example@email.com"
                {...register('email', {
                  required: 'ایمیل الزامی است',
                  pattern: {
                    value: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
                    message: 'ایمیل معتبر نیست',
                  },
                })}
              />
              {errors.email && (
                <p className="text-sm text-red-600">{errors.email.message}</p>
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="name">نام *</Label>
              <Input
                id="name"
                placeholder="نام کارمند"
                {...register('name', {
                  required: 'نام الزامی است',
                  minLength: {
                    value: 2,
                    message: 'نام باید حداقل ۲ کاراکتر باشد',
                  },
                })}
              />
              {errors.name && (
                <p className="text-sm text-red-600">{errors.name.message}</p>
              )}
            </div>

            {!staff && (
              <div className="space-y-2">
                <Label htmlFor="password">رمز عبور *</Label>
                <Input
                  id="password"
                  type="password"
                  placeholder="حداقل ۶ کاراکتر"
                  {...register('password', {
                    required: 'رمز عبور الزامی است',
                    minLength: {
                      value: 6,
                      message: 'رمز عبور باید حداقل ۶ کاراکتر باشد',
                    },
                  })}
                />
                {errors.password && (
                  <p className="text-sm text-red-600">{errors.password.message}</p>
                )}
              </div>
            )}

            <div className="space-y-2">
              <Label htmlFor="phone">تلفن (اختیاری)</Label>
              <Input
                id="phone"
                placeholder="09123456789"
                {...register('phone', {
                  pattern: {
                    value: /^\d{10,15}$/,
                    message: 'شماره تلفن نامعتبر است',
                  },
                })}
              />
              {errors.phone && (
                <p className="text-sm text-red-600">{errors.phone.message}</p>
              )}
            </div>
          </div>

          <div className="space-y-2">
            <Label>نقش *</Label>
            <div className="flex gap-4">
              <label className="flex items-center gap-2 rounded-md border p-3 hover:bg-muted/50">
                <input
                  type="radio"
                  value="STAFF"
                  {...register('role', { required: true })}
                  className="accent-primary"
                />
                <span>کارمند</span>
              </label>
              <label className="flex items-center gap-2 rounded-md border p-3 hover:bg-muted/50">
                <input
                  type="radio"
                  value="ADMIN"
                  {...register('role', { required: true })}
                  className="accent-primary"
                />
                <span>مدیر</span>
              </label>
            </div>
            {errors.role && (
              <p className="text-sm text-red-600">انتخاب نقش الزامی است</p>
            )}
          </div>

          <div className="flex items-center gap-2">
            <input
              id="isActive"
              type="checkbox"
              {...register('isActive')}
              className="accent-primary"
            />
            <Label htmlFor="isActive">فعال بودن</Label>
          </div>

          <div className="flex gap-3 pt-4">
            <Button type="submit" disabled={isSubmitting} className="flex-1">
              {isSubmitting ? 'در حال ذخیره...' : staff ? 'ذخیره تغییرات' : 'افزودن کارمند'}
            </Button>
            <Button type="button" variant="outline" onClick={onCancel}>
              انصراف
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
}
