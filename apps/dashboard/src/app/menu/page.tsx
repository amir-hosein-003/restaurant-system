'use client';

import { useEffect, useRef, useState } from 'react';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import { authFetch, getImageUrl } from '@/lib/api-client';
import {
  Button,
  Input,
  Label,
  Textarea,
  Card,
  CardContent,
  Badge,
  Skeleton,
  formatPrice,
} from '@restaurant/ui';
import type { Category, MenuItem, PaginatedResponse } from '@restaurant/types';
import { Plus, Pencil, Trash2, ImagePlus, X, Loader2 } from 'lucide-react';
import Image from 'next/image';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

interface MenuItemFormValues {
  name: string;
  price: number;
  categoryId: string;
  isAvailable: string | boolean;
  ingredients?: string;
  description?: string;
  image?: FileList;
  imagePublicId?: string;
}

// محدودیت‌های سمت سرور: حداکثر ۵ مگابایت و فرمت‌های jpeg/png/webp/gif
const IMAGE_CONSTRAINTS = {
  maxSize: 5 * 1024 * 1024,
  accept: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
};

export default function MenuManagementPage() {
  const queryClient = useQueryClient();
  const [editing, setEditing] = useState<MenuItem | null>(null);
  const [showForm, setShowForm] = useState(false);
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState('');
  const fileInputRef = useRef<HTMLInputElement>(null);

  const { data: menu, isLoading } = useQuery({
    queryKey: ['menu-admin'],
    queryFn: () => authFetch<PaginatedResponse<MenuItem>>('/menu/admin?limit=100'),
  });

  const { data: categories } = useQuery({
    queryKey: ['categories-all'],
    queryFn: () => authFetch<Category[]>('/categories?all=true'),
  });

  const {
    register,
    handleSubmit,
    reset,
    setValue,
    clearErrors,
    watch,
    control,
    formState: { errors },
  } = useForm<MenuItemFormValues>();

  const imageFile = watch('image') as FileList | undefined;
  const selectedImage = imageFile?.[0];

  useEffect(() => {
    if (!selectedImage) return;

    const objectUrl = URL.createObjectURL(selectedImage);
    setImagePreview(objectUrl);

    return () => URL.revokeObjectURL(objectUrl);
  }, [selectedImage]);

  const uploadMutation = useMutation({
    mutationFn: (file: File) => {
      const formData = new FormData();
      formData.append('file', file);

      return authFetch<{ url: string; publicId: string }>('/uploads', {
        method: 'POST',
        body: formData,
        headers: {},
      });
    },
  });

  const saveMutation = useMutation({
    mutationFn: (data: Record<string, unknown>) =>
      editing
        ? authFetch(`/menu/${editing.id}`, {
            method: 'PATCH',
            body: JSON.stringify(data),
          })
        : authFetch('/menu', {
            method: 'POST',
            body: JSON.stringify(data),
          }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['menu-admin'] });
      closeForm();
    },
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => authFetch(`/menu/${id}`, { method: 'DELETE' }),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: ['menu-admin'] }),
  });

  const isSaving = saveMutation.isPending || uploadMutation.isPending;

  const onSubmit = async (data: MenuItemFormValues) => {
    setSubmitError('');

    let imagePath: string | null | undefined = editing?.image;

    if (selectedImage) {
      try {
        const res = await uploadMutation.mutateAsync(selectedImage);
        imagePath = res.url;
        data.imagePublicId = res.publicId;
      } catch {
        return;
      }
    } else if (!imagePreview) {
      imagePath = null;
      data.imagePublicId = undefined;
    }

    saveMutation.mutate(
      {
        name: data.name,
        price: Number(data.price),
        categoryId: data.categoryId,
        ingredients: data.ingredients || undefined,
        description: data.description || undefined,
        isAvailable: data.isAvailable === true || data.isAvailable === 'true',
        image: imagePath,
        imagePublicId: data.imagePublicId,
      },
      {
        onError: (err) => setSubmitError(err instanceof Error ? err.message : 'خطا در ذخیره آیتم'),
      },
    );
  };

  const openEdit = (item: MenuItem) => {
    setEditing(item);
    setShowForm(true);
    setSubmitError('');
    uploadMutation.reset();
    saveMutation.reset();

    setImagePreview(getImageUrl(item.image));

    setValue('name', item.name);
    setValue('ingredients', item.ingredients);
    setValue('price', item.price);
    setValue('categoryId', item.categoryId);
    setValue('description', item.description);
    setValue('isAvailable', item.isAvailable);
    setValue('imagePublicId', item.imagePublicId);
  };

  const openCreate = () => {
    setEditing(null);
    setShowForm(true);
    setSubmitError('');
    uploadMutation.reset();
    saveMutation.reset();
    setImagePreview(null);
    reset({ isAvailable: true, price: 0 });
  };

  const closeForm = () => {
    setShowForm(false);
    setEditing(null);
    setImagePreview(null);
    setSubmitError('');
    uploadMutation.reset();
    saveMutation.reset();
    reset();
  };

  const removeImage = () => {
    setValue('image', undefined as unknown as FileList);
    setValue('imagePublicId', undefined as unknown as string);
    clearErrors('image');
    setImagePreview(null);

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const imageError =
    (errors.image?.message as string | undefined) ??
    (uploadMutation.isError
      ? uploadMutation.error instanceof Error
        ? uploadMutation.error.message
        : 'خطا در آپلود تصویر'
      : undefined);

  return (
    <div>
      <div className="mb-6 flex items-center justify-end">
        <Button onClick={openCreate}>
          <Plus className="h-4 w-4" /> افزودن آیتم
        </Button>
      </div>

      {showForm && (
        <Card className="mb-6">
          <CardContent className="p-4">
            <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-row gap-4 sm:col-span-2">
                <div>
                  <Label>تصویر</Label>

                  <input
                    type="file"
                    accept={IMAGE_CONSTRAINTS.accept.join(',')}
                    className="hidden"
                    {...register('image', {
                      validate: (files: FileList | undefined) => {
                        const file = files?.[0];

                        if (!file) return true;

                        if (!IMAGE_CONSTRAINTS.accept.includes(file.type)) {
                          return 'فرمت تصویر باید jpeg، png، webp یا gif باشد';
                        }

                        if (file.size > IMAGE_CONSTRAINTS.maxSize) {
                          return 'حجم تصویر نباید بیشتر از ۵ مگابایت باشد';
                        }

                        return true;
                      },
                    })}
                    ref={(el) => {
                      register('image').ref(el);
                      fileInputRef.current = el;
                    }}
                  />

                  {imagePreview ? (
                    <div className="relative mt-2 h-48 w-48 overflow-hidden rounded-lg border">
                      <Image
                        src={imagePreview}
                        alt="پیش‌نمایش تصویر"
                        className="object-cover"
                        fill
                      />

                      <Button
                        type="button"
                        variant="destructive"
                        size="icon"
                        className="absolute left-1 top-1 h-7 w-7"
                        onClick={removeImage}
                        aria-label="حذف تصویر"
                      >
                        <X className="h-4 w-4" />
                      </Button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => fileInputRef.current?.click()}
                      className="mt-2 flex h-48 w-48 flex-col items-center justify-center gap-2 rounded-lg border border-dashed text-muted-foreground transition-colors hover:border-primary hover:text-primary"
                    >
                      <ImagePlus className="h-8 w-8" />
                      <span className="text-xs">انتخاب تصویر</span>
                    </button>
                  )}

                  {imagePreview && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      className="mt-2"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      تغییر تصویر
                    </Button>
                  )}

                  {imageError && <p className="mt-1 text-sm text-destructive">{imageError}</p>}
                </div>

                <div className="w-full grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label>نام</Label>
                    <Input {...register('name', { required: true })} className="mt-1" />
                  </div>

                  <div>
                    <Label>قیمت (تومان)</Label>
                    <Input
                      type="number"
                      {...register('price', { required: true })}
                      className="mt-1"
                      dir="ltr"
                    />
                  </div>

                  <div>
                    <Label>دسته‌بندی</Label>

                    <Controller
                      name="categoryId"
                      control={control}
                      rules={{ required: 'انتخاب دسته‌بندی الزامی است' }}
                      render={({ field }) => {
                        const selectedCategory = categories?.find(
                          (category) => category.id === field.value,
                        );

                        return (
                          <Select value={field.value ?? ''} onValueChange={field.onChange}>
                            <SelectTrigger className="mt-1 bg-background min-h-12 w-full">
                              <SelectValue placeholder="انتخاب دسته‌بندی">
                                {selectedCategory?.name ?? 'انتخاب دسته‌بندی'}
                              </SelectValue>
                            </SelectTrigger>

                            <SelectContent className={'w-full'}>
                              <SelectGroup>
                                {categories?.map((category) => (
                                  <SelectItem key={category.id} value={category.id}>
                                    {category.name}
                                  </SelectItem>
                                ))}
                              </SelectGroup>
                            </SelectContent>
                          </Select>
                        );
                      }}
                    />

                    {errors.categoryId && (
                      <p className="mt-1 text-sm text-destructive">{errors.categoryId.message}</p>
                    )}
                  </div>

                  <div>
                    <Label>موجود</Label>

                    <Controller
                      name="isAvailable"
                      control={control}
                      render={({ field }) => (
                        <Select
                          value={String(field.value ?? true) === 'true' ? 'بله' : 'خیر'}
                          onValueChange={field.onChange}
                        >
                          <SelectTrigger className="mt-1 bg-background min-h-12 w-full">
                            <SelectValue placeholder="انتخاب وضعیت" />
                          </SelectTrigger>

                          <SelectContent className={'w-full h-auto border-none p-2'}>
                            <SelectItem value="true">بله</SelectItem>
                            <SelectItem value="false">خیر</SelectItem>
                          </SelectContent>
                        </Select>
                      )}
                    />
                  </div>
                </div>
              </div>

              <div className="sm:col-span-2">
                <Label>مواد تشکیل‌دهنده</Label>
                <Input {...register('ingredients')} className="mt-1" />
              </div>

              <div className="sm:col-span-2">
                <Label>توضیحات</Label>
                <Textarea {...register('description')} className="mt-1" />
              </div>

              {(submitError || saveMutation.isError) && (
                <p className="text-sm text-destructive sm:col-span-2">
                  {submitError ||
                    (saveMutation.error instanceof Error
                      ? saveMutation.error.message
                      : 'خطا در ذخیره آیتم')}
                </p>
              )}

              <div className="flex gap-2 sm:col-span-2">
                <Button type="submit" disabled={isSaving}>
                  {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}

                  {uploadMutation.isPending
                    ? 'در حال آپلود تصویر...'
                    : editing
                      ? 'ذخیره تغییرات'
                      : 'افزودن'}
                </Button>

                <Button type="button" variant="outline" onClick={closeForm} disabled={isSaving}>
                  انصراف
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="overflow-x-auto rounded-xl border">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50">
            <tr>
              <th className="p-3 text-right">نام</th>
              <th className="p-3 text-right">دسته</th>
              <th className="p-3 text-right">قیمت</th>
              <th className="p-3 text-right">وضعیت</th>
              <th className="p-3 text-right">عملیات</th>
            </tr>
          </thead>

          <tbody>
            {isLoading
              ? Array.from({ length: 5 }).map((_, i) => (
                  <tr key={i}>
                    <td colSpan={5} className="p-3">
                      <Skeleton className="h-6" />
                    </td>
                  </tr>
                ))
              : menu?.data.map((item) => (
                  <tr key={item.id} className="border-b">
                    <td className="p-3 font-medium">{item.name}</td>
                    <td className="p-3">{item.category?.name || '—'}</td>
                    <td className="p-3">{formatPrice(item.price)}</td>
                    <td className="p-3">
                      <Badge variant={item.isAvailable ? 'default' : 'secondary'}>
                        {item.isAvailable ? 'موجود' : 'ناموجود'}
                      </Badge>
                    </td>
                    <td className="p-3">
                      <div className="flex gap-1">
                        <Button variant="ghost" size="icon" onClick={() => openEdit(item)}>
                          <Pencil className="h-4 w-4" />
                        </Button>

                        <Button
                          variant="ghost"
                          size="icon"
                          onClick={() => deleteMutation.mutate(item.id)}
                        >
                          <Trash2 className="h-4 w-4 text-destructive" />
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
