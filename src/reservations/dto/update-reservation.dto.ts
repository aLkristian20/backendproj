import { Type } from 'class-transformer';
import { IsDateString, IsEnum, IsInt, IsOptional, Max, Min } from 'class-validator';
import { BookingStatus } from '../entities/reservation.entity';

export class UpdateReservationDto {
  @IsOptional()
  @IsDateString({ strict: true })
  checkInDate?: string;

  @IsOptional()
  @IsDateString({ strict: true })
  checkOutDate?: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  numberOfGuests?: number;

  @IsOptional()
  @IsEnum(BookingStatus)
  bookingStatus?: BookingStatus;
}
