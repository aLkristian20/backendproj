import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../auth/roles.guard';
import { Room } from '../rooms/entities/room.entity';
import { Customer } from '../users/entities/customer.entity';
import { UsersModule } from '../users/users.module';
import { Reservation } from './entities/reservation.entity';
import { ReservationsController } from './reservations.controller';
import { ReservationsService } from './reservations.service';

@Module({
  imports: [AuthModule, UsersModule, TypeOrmModule.forFeature([Reservation, Room, Customer])],
  controllers: [ReservationsController],
  providers: [ReservationsService, RolesGuard],
  exports: [ReservationsService],
})
export class ReservationsModule {}
