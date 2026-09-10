import { IsString, IsOptional, IsBoolean, IsArray, ValidateNested, IsNumber, IsDate, IsUUID } from 'class-validator';
import { Type } from 'class-transformer';

class WorkingHoursDto {
  @IsNumber()
  day: number;

  @IsString()
  open: string;

  @IsString()
  close: string;

  @IsBoolean()
  isClosed: boolean;
}

export class UpdateSettingsDto {

  @IsOptional()
  @IsString()
  @IsUUID()
  id?: string;

  @IsOptional()
  @IsString()
  restaurantName?: string;

  @IsOptional()
  @IsString()
  logo?: string;

  @IsOptional()
  @IsString()
  description?: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => WorkingHoursDto)
  workingHours?: WorkingHoursDto[];

  @IsOptional()
  @IsBoolean()
  orderingEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  onlinePaymentEnabled?: boolean;

  @IsOptional()
  @IsBoolean()
  posPaymentEnabled?: boolean;

  @IsOptional()
  @IsDate()
  updatedAt?: Date;
}
