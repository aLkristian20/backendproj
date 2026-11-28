import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { DataSource, Repository } from 'typeorm';
import { AuthenticatedUser } from '../auth/authenticated-user.interface';
import { UserRole } from '../users/user-role.enum';
import { Customer } from '../users/entities/customer.entity';
import { Room } from '../rooms/entities/room.entity';
import { RoomStatus } from '../rooms/room-status.enum';
import { BookingStatus, Reservation } from './entities/reservation.entity';
import { CreateReservationDto } from './dto/create-reservation.dto';
import { UpdateReservationDto } from './dto/update-reservation.dto';

const DAY_MS = 24 * 60 * 60 * 1000;

function isPrivileged(user: AuthenticatedUser): boolean {
  return user.role === UserRole.STAFF || user.role === UserRole.ADMIN;
}

function validateStay(checkInDate: string, checkOutDate: string): number {
  if (checkOutDate <= checkInDate) {
    throw new BadRequestException('Check-out date must be after check-in date.');
  }

  const today = new Date().toISOString().slice(0, 10);
  if (checkInDate < today) {
    throw new BadRequestException('Check-in date cannot be in the past.');
  }

  return (Date.parse(`${checkOutDate}T00:00:00Z`) - Date.parse(`${checkInDate}T00:00:00Z`)) / DAY_MS;
}

@Injectable()
export class ReservationsService {
  constructor(
    @InjectRepository(Reservation)
    private readonly reservationRepository: Repository<Reservation>,
    @InjectRepository(Room)
    private readonly roomRepository: Repository<Room>,
    @InjectRepository(Customer)
    private readonly customerRepository: Repository<Customer>,
    private readonly dataSource: DataSource,
  ) {}

  async create(input: CreateReservationDto, user: AuthenticatedUser): Promise<Reservation> {
    if (!user.customerId) {
      throw new ForbiddenException('A customer profile is required to create a reservation.');
    }

    const nights = validateStay(input.checkInDate, input.checkOutDate);

    return this.dataSource.transaction(async (manager) => {
      const rooms = manager.getRepository(Room);
      const reservations = manager.getRepository(Reservation);
      const customers = manager.getRepository(Customer);

      const room = await rooms.findOne({
        where: { roomId: input.roomId },
        relations: { roomType: true },
        lock: { mode: 'pessimistic_write' },
      });
      if (!room || room.roomStatus !== RoomStatus.ACTIVE) {
        throw new NotFoundException('Active room not found.');
      }
      if (input.numberOfGuests > room.roomType.capacity) {
        throw new BadRequestException('Guest count exceeds this room type capacity.');
      }

      await this.assertRoomAvailable(
        reservations,
        room.roomId,
        input.checkInDate,
        input.checkOutDate,
      );

      const customer = await customers.findOne({ where: { customerId: user.customerId } });
      if (!customer) throw new NotFoundException('Customer profile not found.');

      const reservation = reservations.create({
        room,
        customer,
        checkInDate: input.checkInDate,
        checkOutDate: input.checkOutDate,
        numberOfGuests: input.numberOfGuests,
        bookingStatus: BookingStatus.PENDING,
        totalAmount: Number((room.roomType.pricePerNight * nights).toFixed(2)),
      });

      return reservations.save(reservation);
    });
  }

  async findAll(user: AuthenticatedUser): Promise<Reservation[]> {
    const query = this.reservationRepository
      .createQueryBuilder('reservation')
      .leftJoinAndSelect('reservation.customer', 'customer')
      .leftJoinAndSelect('reservation.room', 'room')
      .leftJoinAndSelect('room.roomType', 'roomType')
      .orderBy('reservation.createdAt', 'DESC');

    if (!isPrivileged(user)) {
      if (!user.customerId) return [];
      query.andWhere('customer.customerId = :customerId', { customerId: user.customerId });
    }

    return query.getMany();
  }

  async findOne(reservationId: number, user: AuthenticatedUser): Promise<Reservation> {
    const reservation = await this.loadReservation(this.reservationRepository, reservationId);
    this.assertCanAccess(reservation, user);
    return reservation;
  }

  async update(
    reservationId: number,
    input: UpdateReservationDto,
    user: AuthenticatedUser,
  ): Promise<Reservation> {
    if (input.bookingStatus !== undefined && !isPrivileged(user)) {
      throw new ForbiddenException('Only staff or admins can change reservation status.');
    }

    return this.dataSource.transaction(async (manager) => {
      const reservations = manager.getRepository(Reservation);
      const rooms = manager.getRepository(Room);
      const reservation = await reservations.findOne({
        where: { reservationId },
        relations: { customer: true, room: { roomType: true } },
        lock: { mode: 'pessimistic_write' },
      });
      if (!reservation) throw new NotFoundException('Reservation not found.');
      this.assertCanAccess(reservation, user);

      const checkInDate = input.checkInDate ?? reservation.checkInDate;
      const checkOutDate = input.checkOutDate ?? reservation.checkOutDate;
      const numberOfGuests = input.numberOfGuests ?? reservation.numberOfGuests;
      const nights = validateStay(checkInDate, checkOutDate);

      if (numberOfGuests > reservation.room.roomType.capacity) {
        throw new BadRequestException('Guest count exceeds this room type capacity.');
      }

      if (input.checkInDate !== undefined || input.checkOutDate !== undefined) {
        await this.assertRoomAvailable(
          reservations,
          reservation.room.roomId,
          checkInDate,
          checkOutDate,
          reservationId,
        );
      }

      reservation.checkInDate = checkInDate;
      reservation.checkOutDate = checkOutDate;
      reservation.numberOfGuests = numberOfGuests;
      reservation.totalAmount = Number(
        (reservation.room.roomType.pricePerNight * nights).toFixed(2),
      );
      if (input.bookingStatus !== undefined) reservation.bookingStatus = input.bookingStatus;

      return reservations.save(reservation);
    });
  }

  async cancel(reservationId: number, user: AuthenticatedUser): Promise<void> {
    await this.dataSource.transaction(async (manager) => {
      const reservations = manager.getRepository(Reservation);
      const reservation = await reservations.findOne({
        where: { reservationId },
        relations: { customer: true },
        lock: { mode: 'pessimistic_write' },
      });
      if (!reservation) throw new NotFoundException('Reservation not found.');
      this.assertCanAccess(reservation, user);
      if ([BookingStatus.CHECKED_IN, BookingStatus.COMPLETED].includes(reservation.bookingStatus)) {
        throw new ConflictException('A checked-in or completed reservation cannot be cancelled.');
      }
      reservation.bookingStatus = BookingStatus.CANCELLED;
      await reservations.save(reservation);
    });
  }

  private async assertRoomAvailable(
    repository: Repository<Reservation>,
    roomId: number,
    checkInDate: string,
    checkOutDate: string,
    excludingReservationId?: number,
  ): Promise<void> {
    const query = repository
      .createQueryBuilder('reservation')
      .where('reservation.roomId = :roomId', { roomId })
      .andWhere('reservation.bookingStatus != :cancelled', {
        cancelled: BookingStatus.CANCELLED,
      })
      .andWhere('reservation.checkInDate < :checkOutDate', { checkOutDate })
      .andWhere('reservation.checkOutDate > :checkInDate', { checkInDate });

    if (excludingReservationId !== undefined) {
      query.andWhere('reservation.reservationId != :excludingReservationId', {
        excludingReservationId,
      });
    }

    if ((await query.getCount()) > 0) {
      throw new ConflictException('Room is not available for the requested dates.');
    }
  }

  private async loadReservation(
    repository: Repository<Reservation>,
    reservationId: number,
  ): Promise<Reservation> {
    const reservation = await repository.findOne({
      where: { reservationId },
      relations: { customer: true, room: { roomType: true } },
    });
    if (!reservation) throw new NotFoundException('Reservation not found.');
    return reservation;
  }

  private assertCanAccess(reservation: Reservation, user: AuthenticatedUser): void {
    if (!isPrivileged(user) && reservation.customer.customerId !== user.customerId) {
      throw new ForbiddenException('You can only access your own reservations.');
    }
  }
}
