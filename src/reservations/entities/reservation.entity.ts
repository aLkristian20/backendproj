import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Customer } from '../../users/entities/customer.entity';
import { Room } from '../../rooms/entities/room.entity';

export enum BookingStatus {
  PENDING = 'pending',
  CONFIRMED = 'confirmed',
  CHECKED_IN = 'checked_in',
  COMPLETED = 'completed',
  CANCELLED = 'cancelled',
}

const decimalNumberTransformer = {
  to(value: number): number {
    return value;
  },
  from(value: string): number {
    return Number(value);
  },
};

@Entity({ name: 'reservation' })
export class Reservation {
  @PrimaryGeneratedColumn({ name: 'ReservationID', type: 'int' })
  reservationId!: number;

  @ManyToOne(() => Customer, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'CustomerID', referencedColumnName: 'customerId' })
  customer!: Customer;

  @ManyToOne(() => Room, (room) => room.reservations, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'RoomID', referencedColumnName: 'roomId' })
  room!: Room;

  @Column({ name: 'CheckInDate', type: 'date' })
  checkInDate!: string;

  @Column({ name: 'CheckOutDate', type: 'date' })
  checkOutDate!: string;

  @Column({ name: 'NumberOfGuests', type: 'smallint', unsigned: true })
  numberOfGuests!: number;

  @Column({
    name: 'BookingStatus',
    type: 'enum',
    enum: BookingStatus,
    default: BookingStatus.PENDING,
  })
  bookingStatus!: BookingStatus;

  @Column({
    name: 'TotalAmount',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalNumberTransformer,
  })
  totalAmount!: number;

  @CreateDateColumn({ name: 'CreatedAt', type: 'datetime' })
  createdAt!: Date;
}
