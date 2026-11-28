import { BadRequestException, ConflictException, ForbiddenException, Injectable, NotFoundException } from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { AuthenticatedUser } from '../auth/authenticated-user.interface';
import { BookingStatus, Reservation } from '../reservations/entities/reservation.entity';
import { UserRole } from '../users/user-role.enum';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { Payment, PaymentStatus } from './entities/payment.entity';

@Injectable()
export class PaymentsService {
  constructor(
    @InjectRepository(Payment) private readonly paymentRepository: Repository<Payment>,
    @InjectRepository(Reservation) private readonly reservationRepository: Repository<Reservation>,
  ) {}

  async create(reservationId: number, input: CreatePaymentDto): Promise<Payment> {
    const reservation = await this.reservationRepository.findOne({
      where: { reservationId }, relations: { customer: true },
    });
    if (!reservation) throw new NotFoundException('Reservation not found.');
    if (reservation.bookingStatus === BookingStatus.CANCELLED) {
      throw new ConflictException('Payments cannot be added to a cancelled reservation.');
    }
    if (input.amount > reservation.totalAmount) {
      throw new BadRequestException('Payment amount cannot exceed the reservation total.');
    }
    const status = input.paymentStatus ?? PaymentStatus.PENDING;
    return this.paymentRepository.save(this.paymentRepository.create({
      reservation,
      amount: input.amount,
      paymentMethod: input.paymentMethod,
      paymentStatus: status,
      transactionReference: input.transactionReference ?? null,
      paidAt: status === PaymentStatus.PAID ? new Date() : null,
    }));
  }

  async findForReservation(reservationId: number, user: AuthenticatedUser): Promise<Payment[]> {
    const reservation = await this.reservationRepository.findOne({
      where: { reservationId }, relations: { customer: true },
    });
    if (!reservation) throw new NotFoundException('Reservation not found.');
    this.assertAccess(reservation, user);
    return this.paymentRepository.find({
      where: { reservation: { reservationId } }, order: { createdAt: 'DESC' },
    });
  }

  async findOne(paymentId: number, user: AuthenticatedUser): Promise<Payment> {
    const payment = await this.paymentRepository.findOne({
      where: { paymentId }, relations: { reservation: { customer: true } },
    });
    if (!payment) throw new NotFoundException('Payment not found.');
    this.assertAccess(payment.reservation, user);
    return payment;
  }

  private assertAccess(reservation: Reservation, user: AuthenticatedUser): void {
    if (user.role !== UserRole.STAFF && user.role !== UserRole.ADMIN
      && reservation.customer.customerId !== user.customerId) {
      throw new ForbiddenException('You can only access payments for your own reservations.');
    }
  }
}
