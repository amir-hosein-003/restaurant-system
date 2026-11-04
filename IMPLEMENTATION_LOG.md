[Cloudinary Integration - Uploads Module]

* تصمیم: جایگزینی ذخیره‌سازی تصویر در دیسک محلی با Cloudinary در ماژول آپلود. سرویس UploadsService ارائه شد که از storage مقداردهی شده در حافظه (memoryStorage) در Multer و از SDK رسمی cloudinary برای آپلود و حذف تصاویر استفاده می‌کند. کنترلر آپلود بعد از عبور از فیلتر نوع فایل و حد ۵ مگابایتی، فایل را به سرویس آپلود می‌دهد و secure_url و public_id برمی‌گرداند.
* دلیل: تغییر مکانیزم ذخیره‌سازی از دیسک محلی به Cloudinary و ایجاد لایه کمینه استراتژی ذخیره‌سازی (UploadsService) تا کنترلر و لایه منو از جزئیات Cloudinary بی‌علم بمانند و جایگزینی اقدام‌کننده با ارائه‌دهنده دیگر در آینده ممکن باشد.
* هزینه: وابستگی جدید به پکیج cloudinary در backend و نیاز به متغیرهای محیطی CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET.

[Database Schema - imagePublicId Column]

* تصمیم: افزودن ستون imagePublicIdnullable به entity MenuItem و ایجاد migration TypeORM جداگانه (AddImagePublicIdToMenuItem) برای اضافه کردن این ستون به جدول menu_items.
* دلیل: نگهداری public_id تصویر آپلود شده در Cloudinary برای إمكان حذف و جایگزینی تصویر در آینده، هم‌زمان با حفظ ستون image به‌عنوان URL تصویر برای سازگاری با برنامه مشتری‌محور.
* هزینه: نیاز به اجرا migration در پایگاه داده و نگاشت فیلد جدید در DTOها و نوع‌های Typescript.

[Menu Item Image Replacement and Deletion]

* تصمیم: در سرویس منو، هنگام به‌روزرسانی آیتم منو، اگر تصویر قدیمی public_id دارد و تصویر جدید جایگزین شده است، تصویر قدیمی Cloudinary بعد از ذخیره موفق در پایگاه داده حذف می‌شود. در هنگام حذف آیتم منو، تصویر Cloudinary مربوطه حذف می‌شود. خطاهای حذف لاگ می‌شوند و باعث شکست عملیات حذف آیتم نمی‌شوند.
* دلیل: رعایت قاعده que حذف تصویر قدیمی فقط بعد از آپلود و ثبت موفق تصویر جدید انجام شود و جلوگیری از حذف تصاویر متعلق به آیتم‌های دیگر.
* هزینه: اضافه کردن مدیریت خطای حذف Cloudinary در سرویس منو و وابستگی منو به سرویس آپلود.

[Environment Configuration]

* تصمیم: افزودن متغیرهای CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET به فایل .env.example (بدون تغییر در .env) و ایجاد خطای قابل فهم در سرویس آپلود هنگام عدم پیکربندی Cloudinary.
* دلیل: نگهداری اعتبارهای Cloudinary فقط در backend و حفظ کنوانشن‌های محیطی پروژه.
* هزینه: نیاز به پیکربندی دستی اعتبارها در فایل .env توسط کاربر قبل از استفاده از قابلیت آپلود.

[Dashboard Upload Consumption]

* تصمیم: تغییر فراخوانی داشبورد به endpoint آپلود تا هر دو url و publicId از پاسخ سرور دریافت شود و publicId در DTO به‌روزرسانی/ایجاد آیتم منو ارسال شود. همچنین حالت حذف تصویر به‌روز شد تا imagePublicId پاک شود.
* دلیل: حفظ driveway داشبورد برای دریافت URL تصویر و دریافت public_id برای حذف جایگزینی تصویر در Cloudinary.
* هزینه: تغییر در فرم مدیریت منو داشبورد بدون تغییر UI یا استایل.
