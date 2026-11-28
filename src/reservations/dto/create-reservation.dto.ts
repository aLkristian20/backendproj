import { Type } from 'class-transformer';
import { IsDateString, IsInt, Max, Min } from 'class-validator';

export class CreateReservationDto {
  @Type(() => Number)
  @IsInt()
  @Min(1)
  roomId!: number;

  @IsDateString({ strict: true })
  checkInDate!: string;

  @IsDateString({ strict: true })
  checkOutDate!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  numberOfGuests!: number;
}
