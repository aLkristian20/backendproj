import { Module } from '@nestjs/common';
import { APP_GUARD } from '@nestjs/core';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ThrottlerGuard, ThrottlerModule } from '@nestjs/throttler';
import { TypeOrmModule } from '@nestjs/typeorm';
import { AuthModule } from './auth/auth.module';
import { validateEnvironment } from './config/environment.validation';
import { Customer } from './users/entities/customer.entity';
import { UserAccount } from './users/entities/user-account.entity';
import { Room } from './rooms/entities/room.entity';
import { RoomType } from './room-types/entities/room-type.entity';
import { Reservation } from './reservations/entities/reservation.entity';
import { ReservationsModule } from './reservations/reservations.module';
import { RoomTypesModule } from './room-types/room-types.module';
import { RoomsModule } from './rooms/rooms.module';
import { Payment } from './payments/entities/payment.entity';
import { PaymentsModule } from './payments/payments.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      validate: validateEnvironment,
    }),
    TypeOrmModule.forRootAsync({
      inject: [ConfigService],
      useFactory: (config: ConfigService) => {
        const nodeEnvironment = config.get<string>('NODE_ENV', 'development');
        const synchronize = config.get<string>('DB_SYNCHRONIZE', 'false') === 'true';

        if (synchronize && nodeEnvironment === 'production') {
          throw new Error('DB_SYNCHRONIZE must be false in production. Use database migrations.');
        }

        return {
          type: 'mysql' as const,
          host: config.get<string>('DB_HOST', '127.0.0.1'),
          port: config.get<number>('DB_PORT', 3306),
          username: config.get<string>('DB_USERNAME', 'root'),
          password: config.get<string>('DB_PASSWORD', ''),
          database: config.get<string>('DB_DATABASE', 'hotel_reservation'),
          entities: [UserAccount, Customer, RoomType, Room, Reservation, Payment],
          synchronize,
          charset: 'utf8mb4',
        };
      },
    }),
    ThrottlerModule.forRoot({
      throttlers: [{ ttl: 60_000, limit: 100 }],
    }),
    AuthModule,
    RoomTypesModule,
    RoomsModule,
    ReservationsModule,
    PaymentsModule,
  ],
  providers: [{ provide: APP_GUARD, useClass: ThrottlerGuard }],
})
export class AppModule {}
