import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { Reservation } from '../reservations/entities/reservation.entity';
import { RoomType } from '../room-types/entities/room-type.entity';
import { UsersModule } from '../users/users.module';
import { Room } from './entities/room.entity';
import { RoomsController } from './rooms.controller';
import { RoomsService } from './rooms.service';
import { RolesGuard } from '../auth/roles.guard';

@Module({
  imports: [AuthModule, UsersModule, TypeOrmModule.forFeature([Room, RoomType, Reservation])],
  controllers: [RoomsController],
  providers: [RoomsService, RolesGuard],
})
export class RoomsModule {}
