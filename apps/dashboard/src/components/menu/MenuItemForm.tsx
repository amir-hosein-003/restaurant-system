'use client';

import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { Controller, useForm } from 'react-hook-form';
import Image from 'next/image';
import { ImagePlus, Loader2, X } from 'lucide-react';
import { Button, Card, CardContent, Input, Label, Textarea } from '@restaurant/ui';
import type { Category, MenuItem } from '@restaurant/types';
import { authFetch, getImageUrl } from '@/lib/api-client';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';

// --------------------------------------------------
// Types
// --------------------------------------------------

interface MenuItemFormValues {
  name: string;
  price: number;
  categoryId: string;
  isAvailable: boolean;
  ingredients?: string;
  description?: string;
  image?: FileList;
}

interface MenuItemFormProps {
  item: MenuItem | null;
  categories: Category[];
  onCancel: () => void;
  onSuccess: () => void;
}

interface MenuItemPayload {
  name: string;
  price: number;
  categoryId: string;
  isAvailable: boolean;
  ingredients?: string;
  description?: string;
  image: string | null;
  imagePublicId: string | null;
}

interface UploadResponse {
  url: string;
  publicId: string;
}

// --------------------------------------------------
// Constants
// --------------------------------------------------

const IMAGE_CONSTRAINTS = {
  maxSize: 5 * 1024 * 1024,
  accept: ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
};

// --------------------------------------------------
// Component
// --------------------------------------------------

const MenuItemForm = ({ item, categories, onCancel, onSuccess }: MenuItemFormProps) => {
  const queryClient = useQueryClient();

  const fileInputRef = useRef<HTMLInputElement>(null);
  const objectUrlRef = useRef<string | null>(null);

  const [imagePreview, setImagePreview] = useState<string | null>(() =>
    item?.image ? getImageUrl(item.image) : null,
  );

  const {
    register,
    handleSubmit,
    control,
    setValue,
    clearErrors,
    formState: { errors },
  } = useForm<MenuItemFormValues>({
    defaultValues: {
      name: item?.name ?? '',
      price: item?.price ?? 0,
      categoryId: item?.categoryId ?? '',
      isAvailable: item?.isAvailable ?? true,
      ingredients: item?.ingredients ?? '',
      description: item?.description ?? '',
    },
  });

  // --------------------------------------------------
  // Image Registration
  // --------------------------------------------------

  const imageRegistration = register('image', {
    validate: (files) => {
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
  });

  // --------------------------------------------------
  // Image Preview
  // --------------------------------------------------

  const handleImageChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    // Release previous object URL
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    if (!file) {
      setImagePreview(item?.image ? getImageUrl(item.image) : null);
      return;
    }

    const objectUrl = URL.createObjectURL(file);

    objectUrlRef.current = objectUrl;

    setImagePreview(objectUrl);

    clearErrors('image');
  };

  const removeImage = () => {
    if (objectUrlRef.current) {
      URL.revokeObjectURL(objectUrlRef.current);
      objectUrlRef.current = null;
    }

    setImagePreview(null);

    setValue('image', undefined, {
      shouldValidate: true,
      shouldDirty: true,
    });

    clearErrors('image');

    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  const openFilePicker = () => {
    fileInputRef.current?.click();
  };

  // Release object URL when component unmounts
  useEffect(() => {
    return () => {
      if (objectUrlRef.current) {
        URL.revokeObjectURL(objectUrlRef.current);
        objectUrlRef.current = null;
      }
    };
  }, []);

  // --------------------------------------------------
  // Upload Mutation
  // --------------------------------------------------

  const uploadMutation = useMutation({
    mutationFn: async (file: File): Promise<UploadResponse> => {
      const formData = new FormData();

      formData.append('file', file);

      return authFetch<UploadResponse>('/uploads', {
        method: 'POST',
        body: formData,
        headers: {},
      });
    },
  });

  // --------------------------------------------------
  // Save Mutation
  // --------------------------------------------------

  const saveMutation = useMutation({
    mutationFn: (data: MenuItemPayload) =>
      item
        ? authFetch(`/menu/${item.id}`, {
            method: 'PATCH',
            body: JSON.stringify(data),
          })
        : authFetch('/menu', {
            method: 'POST',
            body: JSON.stringify(data),
          }),

    onSuccess: async () => {
      await queryClient.invalidateQueries({
        queryKey: ['menu-admin'],
      });

      onSuccess();
    },
  });

  const isSaving = uploadMutation.isPending || saveMutation.isPending;

  // --------------------------------------------------
  // Submit
  // --------------------------------------------------

  const onSubmit = async (data: MenuItemFormValues) => {
    let imagePath: string | null = item?.image ?? null;
    let imagePublicId: string | null = item?.imagePublicId ?? null;

    const selectedImage = data.image?.[0];

    if (selectedImage) {
      try {
        const uploadedImage = await uploadMutation.mutateAsync(selectedImage);

        imagePath = uploadedImage.url;
        imagePublicId = uploadedImage.publicId;
      } catch {
        return;
      }
    } else if (!imagePreview) {
      imagePath = null;
      imagePublicId = null;
    }

    const payload: MenuItemPayload = {
      name: data.name,
      price: Number(data.price),
      categoryId: data.categoryId,
      isAvailable: data.isAvailable,
      ingredients: data.ingredients || undefined,
      description: data.description || undefined,
      image: imagePath,
      imagePublicId,
    };

    saveMutation.mutate(payload);
  };

  // --------------------------------------------------
  // Errors
  // --------------------------------------------------

  const imageError =
    errors.image?.message ??
    (uploadMutation.isError
      ? uploadMutation.error instanceof Error
        ? uploadMutation.error.message
        : 'خطا در آپلود تصویر'
      : undefined);

  const submitError = saveMutation.isError
    ? saveMutation.error instanceof Error
      ? saveMutation.error.message
      : 'خطا در ذخیره آیتم'
    : undefined;

  // --------------------------------------------------
  // Render
  // --------------------------------------------------

  return (
    <Card className="mb-6">
      <CardContent className="bg-sidebar p-4">
        <form onSubmit={handleSubmit(onSubmit)} className="grid gap-4 sm:grid-cols-2">
          {/* Image */}
          <div className="flex flex-col sm:flex-row gap-4 sm:col-span-2">
            <div className="mx-auto sm:mx-0">
              <Label>تصویر</Label>

              <input
                type="file"
                accept={IMAGE_CONSTRAINTS.accept.join(',')}
                className="hidden"
                {...imageRegistration}
                onChange={(event) => {
                  void imageRegistration.onChange(event);
                  handleImageChange(event);
                }}
                ref={(element) => {
                  imageRegistration.ref(element);
                  fileInputRef.current = element;
                }}
              />

              {imagePreview ? (
                <div className="relative mt-2 h-48 w-48 overflow-hidden rounded-lg border">
                  <Image
                    src={imagePreview}
                    alt="پیش‌نمایش تصویر"
                    className="object-cover"
                    fill
                    unoptimized={imagePreview.startsWith('blob:')}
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
                  onClick={openFilePicker}
                  className="mt-2 flex h-48 w-48 flex-col items-center justify-center gap-2 rounded-lg border border-dashed bg-background text-muted-foreground transition-colors hover:border-primary hover:text-primary"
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
                  onClick={openFilePicker}
                >
                  تغییر تصویر
                </Button>
              )}

              {imageError && <p className="mt-1 text-sm text-destructive">{imageError}</p>}
            </div>

            {/* Basic Information */}
            <div className="grid w-full gap-4 grid-cols-1 sm:grid-cols-2">
              <div>
                <Label>نام</Label>

                <Input
                  {...register('name', {
                    required: 'نام آیتم الزامی است',
                  })}
                  className="mt-1"
                />

                {errors.name && (
                  <p className="mt-1 text-sm text-destructive">{errors.name.message}</p>
                )}
              </div>

              <div>
                <Label>قیمت (تومان)</Label>

                <Input
                  type="number"
                  dir="ltr"
                  {...register('price', {
                    required: 'قیمت الزامی است',
                    valueAsNumber: true,
                    min: {
                      value: 0,
                      message: 'قیمت نمی‌تواند منفی باشد',
                    },
                  })}
                  className="mt-1"
                />

                {errors.price && (
                  <p className="mt-1 text-sm text-destructive">{errors.price.message}</p>
                )}
              </div>

              <div>
                <Label>دسته‌بندی</Label>

                <Controller
                  name="categoryId"
                  control={control}
                  rules={{
                    required: 'انتخاب دسته‌بندی الزامی است',
                  }}
                  render={({ field }) => {
                    const selectedCategory = categories.find(
                      (category) => category.id === field.value,
                    );

                    return (
                      <Select value={field.value ?? ''} onValueChange={field.onChange}>
                        <SelectTrigger className="mt-1 min-h-12 w-full bg-background">
                          <SelectValue placeholder="انتخاب دسته‌بندی">
                            {selectedCategory?.name ?? 'انتخاب دسته‌بندی'}
                          </SelectValue>
                        </SelectTrigger>

                        <SelectContent>
                          <SelectGroup>
                            {categories.map((category) => (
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
                      value={String(field.value ?? true)}
                      onValueChange={(value) => field.onChange(value === 'true')}
                    >
                      <SelectTrigger className="mt-1 min-h-12 w-full bg-background">
                        <SelectValue placeholder="انتخاب وضعیت">
                          {String(field.value ?? true) === 'true' ? 'بله' : 'خیر'}
                        </SelectValue>
                      </SelectTrigger>

                      <SelectContent>
                        <SelectGroup>
                          <SelectItem value="true">بله</SelectItem>
                          <SelectItem value="false">خیر</SelectItem>
                        </SelectGroup>
                      </SelectContent>
                    </Select>
                  )}
                />
              </div>
            </div>
          </div>

          {/* Ingredients */}
          <div className="sm:col-span-2">
            <Label>مواد تشکیل‌دهنده</Label>

            <Input {...register('ingredients')} className="mt-1" />
          </div>

          {/* Description */}
          <div className="sm:col-span-2">
            <Label>توضیحات</Label>

            <Textarea {...register('description')} className="mt-1" />
          </div>

          {/* Submit Error */}
          {submitError && <p className="text-sm text-destructive sm:col-span-2">{submitError}</p>}

          {/* Actions */}
          <div className="flex gap-2 sm:col-span-2">
            <Button type="submit" disabled={isSaving}>
              {isSaving && <Loader2 className="h-4 w-4 animate-spin" />}

              {uploadMutation.isPending
                ? 'در حال آپلود تصویر...'
                : item
                  ? 'ذخیره تغییرات'
                  : 'افزودن'}
            </Button>

            <Button type="button" variant="outline" onClick={onCancel} disabled={isSaving}>
              انصراف
            </Button>
          </div>
        </form>
      </CardContent>
    </Card>
  );
};

export default MenuItemForm;
