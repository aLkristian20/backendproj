import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Reservation } from '../reservations/entities/reservation.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { CreateRoomDto } from './dto/create-room.dto';
import { UpdateRoomDto } from './dto/update-room.dto';
import { RoomAvailabilityQueryDto } from './dto/room-availability-query.dto';
import { Room } from './entities/room.entity';
import { RoomStatus } from './room-status.enum';

function isDuplicateEntry(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'ER_DUP_ENTRY';
}

@Injectable()
export class RoomsService {
  constructor(
    @InjectRepository(Room)
    private readonly roomRepository: Repository<Room>,
    @InjectRepository(RoomType)
    private readonly roomTypeRepository: Repository<RoomType>,
    @InjectRepository(Reservation)
    private readonly reservationRepository: Repository<Reservation>,
  ) {}

  findAll(): Promise<Room[]> {
    return this.roomRepository.find({
      relations: { roomType: true },
      order: { roomNumber: 'ASC' },
    });
  }

  async findAvailable(input: RoomAvailabilityQueryDto): Promise<Room[]> {
    if (input.checkOutDate <= input.checkInDate) {
      throw new BadRequestException('Check-out date must be after check-in date.');
    }

    return this.roomRepository
      .createQueryBuilder('room')
      .innerJoinAndSelect('room.roomType', 'roomType')
      .leftJoin(
        'room.reservations',
        'reservation',
        'reservation.bookingStatus != :cancelled AND reservation.checkInDate < :checkOutDate AND reservation.checkOutDate > :checkInDate',
        {
          cancelled: 'cancelled',
          checkInDate: input.checkInDate,
          checkOutDate: input.checkOutDate,
        },
      )
      .where('room.roomStatus = :active', { active: RoomStatus.ACTIVE })
      .andWhere('roomType.capacity >= :guests', { guests: input.guests })
      .andWhere('reservation.reservationId IS NULL')
      .orderBy('room.roomNumber', 'ASC')
      .getMany();
  }

  async findOne(roomId: number): Promise<Room> {
    const room = await this.roomRepository.findOne({
      where: { roomId },
      relations: { roomType: true },
    });
    if (!room) throw new NotFoundException('Room not found.');
    return room;
  }

  async create(input: CreateRoomDto): Promise<Room> {
    const roomType = await this.roomTypeRepository.findOne({
      where: { roomTypeId: input.roomTypeId },
    });
    if (!roomType) throw new NotFoundException('Room type not found.');

    const room = this.roomRepository.create({
      roomNumber: input.roomNumber.trim(),
      roomType,
      roomStatus: input.roomStatus ?? RoomStatus.ACTIVE,
      floorNumber: input.floorNumber,
    });

    try {
      return await this.roomRepository.save(room);
    } catch (error) {
      if (isDuplicateEntry(error)) throw new ConflictException('That room number already exists.');
      throw error;
    }
  }

  async update(roomId: number, input: UpdateRoomDto): Promise<Room> {
    const room = await this.findOne(roomId);

    if (input.roomNumber !== undefined) room.roomNumber = input.roomNumber.trim();
    if (input.roomStatus !== undefined) room.roomStatus = input.roomStatus;
    if (input.floorNumber !== undefined) room.floorNumber = input.floorNumber;

    if (input.roomTypeId !== undefined) {
      const roomType = await this.roomTypeRepository.findOne({
        where: { roomTypeId: input.roomTypeId },
      });
      if (!roomType) throw new NotFoundException('Room type not found.');
      room.roomType = roomType;
    }

    try {
      return await this.roomRepository.save(room);
    } catch (error) {
      if (isDuplicateEntry(error)) throw new ConflictException('That room number already exists.');
      throw error;
    }
  }

  async remove(roomId: number): Promise<void> {
    const room = await this.findOne(roomId);
    const reservationCount = await this.reservationRepository.count({
      where: { room: { roomId } },
    });
    if (reservationCount > 0) {
      throw new ConflictException('Room has reservation history. Set its status to inactive instead.');
    }
    await this.roomRepository.remove(room);
  }
}
