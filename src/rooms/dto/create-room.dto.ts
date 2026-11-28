import { Type } from 'class-transformer';
import { IsEnum, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';
import { RoomStatus } from '../room-status.enum';

export class CreateRoomDto {
  @IsString()
  @MinLength(1)
  @MaxLength(12)
  roomNumber!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  roomTypeId!: number;

  @IsOptional()
  @IsEnum(RoomStatus)
  roomStatus?: RoomStatus;

  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(65535)
  floorNumber!: number;
}
