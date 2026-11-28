import { Type } from 'class-transformer';
import { IsDateString, IsInt, Max, Min } from 'class-validator';

export class RoomAvailabilityQueryDto {
  @IsDateString({ strict: true })
  checkInDate!: string;

  @IsDateString({ strict: true })
  checkOutDate!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(65535)
  guests!: number;
}
