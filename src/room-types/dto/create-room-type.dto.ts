import { Type } from 'class-transformer';
import {
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

export class CreateRoomTypeDto {
  @IsString()
  @MinLength(1)
  @MaxLength(60)
  typeName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(255)
  description?: string | null;

  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 2 })
  @Min(0)
  pricePerNight!: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  capacity!: number;
}
