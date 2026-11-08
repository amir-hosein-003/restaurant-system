'use client';

import { useEffect, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { useForm } from 'react-hook-form';
import { authFetch } from '@/lib/api-client';
import { Button, Input, Label, Textarea, Card, CardContent, Skeleton } from '@restaurant/ui';
import type { RestaurantSettings, StaffUser } from '@restaurant/types';

type PasswordChangeForm = {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
  otp?: string;
};

type PhoneForm = {
  phone: string;
};

export default function SettingsPage() {
  const queryClient = useQueryClient();

  // === Restaurant Settings Section ===
  const {
    data: settings,
    isLoading: settingsLoading,
    error: settingsError,
    refetch: refetchSettings,
  } = useQuery({
    queryKey: ['settings'],
    queryFn: () => authFetch<RestaurantSettings>('/settings'),
    retry: false,
  });

  const {
    register: registerSettings,
    handleSubmit: handleSubmitSettings,
    reset: resetSettings,
  } = useForm<RestaurantSettings>();

  useEffect(() => {
    if (settings) resetSettings(settings);
  }, [settings, resetSettings]);

  const updateSettingsMutation = useMutation({
    mutationFn: (data: Partial<RestaurantSettings>) =>
      authFetch('/settings', { method: 'PATCH', body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['settings'] });
    },
  });

  // === User Profile Section (Phone) ===
  const {
    data: user,
    isLoading: userLoading,
    error: userError,
    refetch: refetchUser,
  } = useQuery({
    queryKey: ['user'],
    queryFn: () => authFetch<StaffUser>('/users/me'),
    // Don't refetch on mount to avoid unnecessary calls
    enabled: false,
    retry: false,
  });

  const {
    register: registerPhone,
    handleSubmit: handleSubmitPhone,
    setValue: setPhoneValue,
  } = useForm<PhoneForm>();

  const updatePhoneMutation = useMutation({
    mutationFn: (data: PhoneForm) =>
      authFetch('/users/me/phone', { method: 'PATCH', body: JSON.stringify(data) }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['user'] });
    },
  });

  const handleRetry = () => {
    refetchSettings();
    refetchUser();
  };

  useEffect(() => {
    // Fetch user data when component mounts
    refetchUser();
  }, [refetchUser]);

  useEffect(() => {
    if (user?.phone) setPhoneValue('phone', user.phone);
  }, [user, setPhoneValue]);

  // === Password Change Section ===
  const [otpSent, setOtpSent] = useState(false);
  const [phoneForOtp, setPhoneForOtp] = useState<string | null>(null);

  const {
    register: registerPassword,
    handleSubmit: handleSubmitPassword,
    reset: resetPassword,
    watch,
  } = useForm<PasswordChangeForm>();

  const password = watch('newPassword');

  const passwordChangeMutation = useMutation({
    mutationFn: async (data: PasswordChangeForm): Promise<{ message: string }> => {
      if (otpSent) {
        // Verify OTP
        return authFetch('/auth/password-change/verify', {
          method: 'POST',
          body: JSON.stringify({ otp: data.otp }),
        });
      } else {
        // Request OTP
        return authFetch('/auth/password-change/request', {
          method: 'POST',
          body: JSON.stringify({
            currentPassword: data.currentPassword,
            newPassword: data.newPassword,
          }),
        });
      }
    },
    onSuccess: (data: { message: string }) => {
      if (data.message.includes('ارسال شد') || data.message.includes('OTP')) {
        setOtpSent(true);
        setPhoneForOtp(user?.phone || null);
      } else {
        setOtpSent(false);
        setPhoneForOtp(null);
        resetPassword();
        queryClient.invalidateQueries({ queryKey: ['user'] });
      }
    },
  });

  // Check for loading state after all effects run
  const isLoading = settingsLoading || userLoading;

  // Don't render skeleton indefinitely - show error or content instead
  if (isLoading && !settingsError && !userError) {
    return <Skeleton className="h-96 w-full max-w-2xl" />;
  }

  return (
    <div className="">
      {/* Error Banner */}
      {(settingsError || userError) && (
        <div className="mb-4 rounded-lg border border-destructive/50 bg-destructive/10 p-4 text-destructive">
          <div className="flex items-center justify-between">
            <span>خطا در بارگذاری تنظیمات</span>
            <Button variant="outline" size="sm" onClick={handleRetry}>
              تلاش مجدد
            </Button>
          </div>
        </div>
      )}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-6">
        {/* Restaurant Settings */}
        <form
          onSubmit={handleSubmitSettings((data) => updateSettingsMutation.mutate(data))}
          className="space-y-6"
        >
          <Card>
            <CardContent className="space-y-4 p-4 pt-6">
              <h2 className="font-semibold">اطلاعات رستوران</h2>
              <div>
                <Label>نام رستوران</Label>
                <Input {...registerSettings('restaurantName')} className="mt-1" />
              </div>
              <div>
                <Label>توضیحات</Label>
                <Textarea {...registerSettings('description')} className="mt-1" />
              </div>
              <div>
                <Label>شماره تماس</Label>
                <Input {...registerSettings('phone')} className="mt-1" />
              </div>
              <div>
                <Label>آدرس</Label>
                <Textarea {...registerSettings('address')} className="mt-1" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="space-y-4 p-4 pt-6">
              <h2 className="font-semibold">سفارش‌گیری و پرداخت</h2>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  {...registerSettings('orderingEnabled')}
                  className="accent-primary"
                />
                <span>فعال بودن سفارش‌گیری</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  {...registerSettings('onlinePaymentEnabled')}
                  className="accent-primary"
                />
                <span>پرداخت آنلاین</span>
              </label>
              <label className="flex items-center gap-2">
                <input
                  type="checkbox"
                  {...registerSettings('posPaymentEnabled')}
                  className="accent-primary"
                />
                <span>پرداخت با کارت‌خوان</span>
              </label>
            </CardContent>
          </Card>

          <Button type="submit" disabled={updateSettingsMutation.isPending}>
            {updateSettingsMutation.isPending ? 'در حال ذخیره...' : 'ذخیره تنظیمات'}
          </Button>

          {updateSettingsMutation.isSuccess && (
            <p className="text-sm text-green-600">تنظیمات با موفقیت ذخیره شد.</p>
          )}
        </form>

        <div className="space-y-6">
          {/* User Profile - Phone */}
          <Card>
            <CardContent className="space-y-4 p-4 pt-6">
              <h2 className="font-semibold">اطلاعات حساب کاربری</h2>
              <div>
                <Label>ایمیل</Label>
                <Input value={user?.email || ''} disabled className="mt-1" />
              </div>
              <form
                onSubmit={handleSubmitPhone((data) => updatePhoneMutation.mutate(data))}
                className="space-y-4"
              >
                <div>
                  <Label>شماره تلفن (برای دریافت کد تأیید)</Label>
                  <Input
                    {...registerPhone('phone', {
                      pattern: {
                        value: /^\d{10,15}$/,
                        message: 'شماره تلفن نامعتبر است',
                      },
                    })}
                    className="mt-1"
                    placeholder="09123456789"
                  />
                </div>
                <div className="flex gap-2">
                  <Button type="submit" size="sm" disabled={updatePhoneMutation.isPending}>
                    {updatePhoneMutation.isPending ? 'در حال ذخیره...' : 'ذخیره شماره تلفن'}
                  </Button>
                  {user?.phone && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      onClick={() => setPhoneValue('phone', '')}
                    >
                      حذف
                    </Button>
                  )}
                </div>
              </form>
              {user?.phone && (
                <p className="text-xs text-green-600">شماره تلفن ثبت شده: {user.phone}</p>
              )}
            </CardContent>
          </Card>

          {/* Password Change */}
          <Card>
            <CardContent className="space-y-4 p-4 pt-6">
              <h2 className="font-semibold">تغییر رمز عبور</h2>
              <form
                onSubmit={handleSubmitPassword((data) => passwordChangeMutation.mutate(data))}
                className="space-y-4"
              >
                {!otpSent ? (
                  <>
                    <div>
                      <Label>رمز عبور فعلی</Label>
                      <Input
                        type="password"
                        {...registerPassword('currentPassword', {
                          required: 'رمز عبور فعلی الزامی است',
                          minLength: {
                            value: 6,
                            message: 'رمز عبور باید حداقل ۶ کاراکتر باشد',
                          },
                        })}
                        className="mt-1"
                      />
                      {passwordChangeMutation.isError && (
                        <p className="text-xs text-red-600 mt-1">
                          {(passwordChangeMutation.error as any)?.message ||
                            'خطا در تغییر رمز عبور'}
                        </p>
                      )}
                    </div>
                    <div>
                      <Label>رمز عبور جدید</Label>
                      <Input
                        type="password"
                        {...registerPassword('newPassword', {
                          required: 'رمز عبور جدید الزامی است',
                          minLength: {
                            value: 6,
                            message: 'رمز عبور باید حداقل ۶ کاراکتر باشد',
                          },
                        })}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label>تکرار رمز عبور جدید</Label>
                      <Input
                        type="password"
                        {...registerPassword('confirmPassword', {
                          required: 'تکرار رمز عبور الزامی است',
                          validate: (value) => value === password || 'رمزهای عبور مطابقت ندارند',
                        })}
                        className="mt-1"
                      />
                    </div>
                    <div>
                      <Label>شماره تلفن ثبت‌شده</Label>
                      <Input
                        value={user?.phone || 'شماره تلفن ثبت نشده'}
                        disabled
                        className="mt-1"
                      />
                      {!user?.phone && (
                        <p className="text-xs text-red-600 mt-1">
                          برای تغییر رمز عبور باید شماره تلفن خود را ثبت کنید
                        </p>
                      )}
                    </div>
                    <Button
                      type="submit"
                      disabled={passwordChangeMutation.isPending || !user?.phone}
                      className="w-full"
                    >
                      {passwordChangeMutation.isPending
                        ? 'در حال ارسال...'
                        : !user?.phone
                          ? 'ثبت شماره تلفن برای ادامه'
                          : 'دریافت کد تأیید'}
                    </Button>
                  </>
                ) : (
                  <>
                    <div>
                      <Label>کد تأیید ارسال شده به {phoneForOtp || 'شماره تلفن ثبت‌شده'}</Label>
                      <Input
                        type="text"
                        {...registerPassword('otp', {
                          required: 'کد تأیید الزامی است',
                          pattern: {
                            value: /^\d{5}$/,
                            message: 'کد تأیید باید ۵ رقم باشد',
                          },
                        })}
                        className="mt-1"
                        placeholder="00000"
                        maxLength={5}
                      />
                      {passwordChangeMutation.isError && (
                        <p className="text-xs text-red-600 mt-1">
                          {(passwordChangeMutation.error as any)?.message || 'کد تأیید نامعتبر است'}
                        </p>
                      )}
                    </div>
                    <div className="flex gap-2">
                      <Button
                        type="submit"
                        disabled={passwordChangeMutation.isPending}
                        className="flex-1"
                      >
                        {passwordChangeMutation.isPending ? 'در حال تأیید...' : 'تغییر رمز عبور'}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={() => {
                          setOtpSent(false);
                          resetPassword();
                        }}
                      >
                        انصراف
                      </Button>
                    </div>
                  </>
                )}
              </form>

              {passwordChangeMutation.isSuccess && !otpSent && (
                <p className="text-sm text-green-600 mt-2">رمز عبور با موفقیت تغییر کرد.</p>
              )}
              {passwordChangeMutation.isSuccess && otpSent && (
                <p className="text-sm text-green-600 mt-2">کد تأیید ارسال شد.</p>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}
