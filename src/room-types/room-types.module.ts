import { Module } from '@nestjs/common';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from '../auth/auth.module';
import { RolesGuard } from '../auth/roles.guard';
import { Room } from '../rooms/entities/room.entity';
import { UsersModule } from '../users/users.module';
import { RoomType } from './entities/room-type.entity';
import { RoomTypesController } from './room-types.controller';
import { RoomTypesService } from './room-types.service';

@Module({
  imports: [AuthModule, UsersModule, TypeOrmModule.forFeature([RoomType, Room])],
  controllers: [RoomTypesController],
  providers: [RoomTypesService, RolesGuard],
})
export class RoomTypesModule {}
