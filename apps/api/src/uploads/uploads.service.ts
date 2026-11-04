import { Injectable, BadRequestException, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v2 as cloudinary, UploadApiResponse } from 'cloudinary';
import { Express } from 'express';

@Injectable()
export class UploadsService {
  private readonly logger = new Logger(UploadsService.name);

  constructor(private configService: ConfigService) {}

  private configureCloudinary() {
    const cloudName = this.configService.get<string>('CLOUDINARY_CLOUD_NAME');
    const apiKey = this.configService.get<string>('CLOUDINARY_API_KEY');
    const apiSecret = this.configService.get<string>('CLOUDINARY_API_SECRET');

    if (!cloudName || !apiKey || !apiSecret) {
      throw new BadRequestException(
        'Cloudinary is not configured. Please set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY and CLOUDINARY_API_SECRET environment variables.',
      );
    }

    cloudinary.config({
      cloud_name: cloudName,
      api_key: apiKey,
      api_secret: apiSecret,
    });
  }

  async uploadFile(file: Express.Multer.File): Promise<{ url: string; publicId: string }> {
    this.configureCloudinary();

    if (!file.buffer) {
      throw new BadRequestException('فایل معتبر نیست');
    }

    const base64 = `data:${file.mimetype};base64,${file.buffer.toString('base64')}`;

    try {
      const result = (await cloudinary.uploader.upload(base64, {
        folder: 'restaurant/menu',
        resource_type: 'image',
      })) as UploadApiResponse;

      return {
        url: result.secure_url,
        publicId: result.public_id,
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Cloudinary upload failed: ${message}`);
      throw new BadRequestException('آپلود تصویر با خطا مواجه شد');
    }
  }

  async deleteFile(publicId: string): Promise<void> {
    this.configureCloudinary();

    try {
      await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error);
      this.logger.error(`Cloudinary deletion failed for public_id "${publicId}": ${message}`);
      throw error;
    }
  }
}
