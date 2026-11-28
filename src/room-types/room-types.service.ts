import {
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { Room } from '../rooms/entities/room.entity';
import { CreateRoomTypeDto } from './dto/create-room-type.dto';
import { UpdateRoomTypeDto } from './dto/update-room-type.dto';
import { RoomType } from './entities/room-type.entity';

function isDuplicateEntry(error: unknown): boolean {
  return typeof error === 'object' && error !== null && 'code' in error && error.code === 'ER_DUP_ENTRY';
}

@Injectable()
export class RoomTypesService {
  constructor(
    @InjectRepository(RoomType)
    private readonly roomTypeRepository: Repository<RoomType>,
    @InjectRepository(Room)
    private readonly roomRepository: Repository<Room>,
  ) {}

  findAll(): Promise<RoomType[]> {
    return this.roomTypeRepository.find({ order: { typeName: 'ASC' } });
  }

  async findOne(roomTypeId: number): Promise<RoomType> {
    const roomType = await this.roomTypeRepository.findOne({ where: { roomTypeId } });
    if (!roomType) throw new NotFoundException('Room type not found.');
    return roomType;
  }

  async create(input: CreateRoomTypeDto): Promise<RoomType> {
    try {
      const roomType = this.roomTypeRepository.create({
        typeName: input.typeName.trim(),
        description: input.description?.trim() || null,
        pricePerNight: input.pricePerNight,
        capacity: input.capacity,
      });
      return await this.roomTypeRepository.save(roomType);
    } catch (error) {
      if (isDuplicateEntry(error)) throw new ConflictException('That room type name already exists.');
      throw error;
    }
  }

  async update(roomTypeId: number, input: UpdateRoomTypeDto): Promise<RoomType> {
    const roomType = await this.findOne(roomTypeId);
    if (input.typeName !== undefined) roomType.typeName = input.typeName.trim();
    if (input.description !== undefined) roomType.description = input.description?.trim() || null;
    if (input.pricePerNight !== undefined) roomType.pricePerNight = input.pricePerNight;
    if (input.capacity !== undefined) roomType.capacity = input.capacity;

    try {
      return await this.roomTypeRepository.save(roomType);
    } catch (error) {
      if (isDuplicateEntry(error)) throw new ConflictException('That room type name already exists.');
      throw error;
    }
  }

  async remove(roomTypeId: number): Promise<void> {
    const roomType = await this.findOne(roomTypeId);
    const roomCount = await this.roomRepository.count({
      where: { roomType: { roomTypeId } },
    });
    if (roomCount > 0) {
      throw new ConflictException('Room type is assigned to rooms. Reassign those rooms first.');
    }
    await this.roomTypeRepository.remove(roomType);
  }
}
