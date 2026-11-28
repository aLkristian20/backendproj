import {
  Column,
  CreateDateColumn,
  Entity,
  JoinColumn,
  ManyToOne,
  PrimaryGeneratedColumn,
} from 'typeorm';
import { Reservation } from '../../reservations/entities/reservation.entity';

export enum PaymentMethod {
  CASH = 'cash',
  CARD = 'card',
  BANK_TRANSFER = 'bank_transfer',
  E_WALLET = 'e_wallet',
}

export enum PaymentStatus {
  PENDING = 'pending',
  PAID = 'paid',
  FAILED = 'failed',
  REFUNDED = 'refunded',
}

const decimalNumberTransformer = {
  to(value: number): number {
    return value;
  },
  from(value: string): number {
    return Number(value);
  },
};

@Entity({ name: 'payment' })
export class Payment {
  @PrimaryGeneratedColumn({ name: 'PaymentID', type: 'int' })
  paymentId!: number;

  @ManyToOne(() => Reservation, { onDelete: 'RESTRICT' })
  @JoinColumn({ name: 'ReservationID', referencedColumnName: 'reservationId' })
  reservation!: Reservation;

  @Column({
    name: 'Amount',
    type: 'decimal',
    precision: 10,
    scale: 2,
    transformer: decimalNumberTransformer,
  })
  amount!: number;

  @Column({ name: 'PaymentMethod', type: 'enum', enum: PaymentMethod })
  paymentMethod!: PaymentMethod;

  @Column({
    name: 'PaymentStatus',
    type: 'enum',
    enum: PaymentStatus,
    default: PaymentStatus.PENDING,
  })
  paymentStatus!: PaymentStatus;

  @Column({
    name: 'TransactionReference',
    type: 'varchar',
    length: 100,
    nullable: true,
    unique: true,
  })
  transactionReference!: string | null;

  @Column({ name: 'PaidAt', type: 'datetime', nullable: true })
  paidAt!: Date | null;

  @CreateDateColumn({ name: 'CreatedAt', type: 'datetime' })
  createdAt!: Date;
}
