import { Body, Controller, Get, Param, ParseIntPipe, Post, UseGuards } from '@nestjs/common';
import { AuthenticatedUser } from '../auth/authenticated-user.interface';
import { CurrentUser } from '../auth/current-user.decorator';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';
import { Roles } from '../auth/roles.decorator';
import { RolesGuard } from '../auth/roles.guard';
import { UserRole } from '../users/user-role.enum';
import { CreatePaymentDto } from './dto/create-payment.dto';
import { PaymentsService } from './payments.service';

@Controller()
@UseGuards(JwtAuthGuard, RolesGuard)
export class PaymentsController {
  constructor(private readonly paymentsService: PaymentsService) {}

  @Post('reservations/:id/payments')
  @Roles(UserRole.STAFF, UserRole.ADMIN)
  create(@Param('id', ParseIntPipe) id: number, @Body() body: CreatePaymentDto) {
    return this.paymentsService.create(id, body);
  }

  @Get('reservations/:id/payments')
  @Roles(UserRole.CUSTOMER, UserRole.STAFF, UserRole.ADMIN)
  findForReservation(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthenticatedUser) {
    return this.paymentsService.findForReservation(id, user);
  }

  @Get('payments/:id')
  @Roles(UserRole.CUSTOMER, UserRole.STAFF, UserRole.ADMIN)
  findOne(@Param('id', ParseIntPipe) id: number, @CurrentUser() user: AuthenticatedUser) {
    return this.paymentsService.findOne(id, user);
  }
}
