import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { validateEnvironment } from './config/environment';
import { AccountModule } from './account/account.module';
import { AuthModule } from './auth/auth.module';
import { BootstrapModule } from './bootstrap/bootstrap.module';
import { DatabaseModule } from './database/database.module';
import { HealthModule } from './health/health.module';
import { ModerationModule } from './moderation/moderation.module';
import { NotificationsModule } from './notifications/notifications.module';
import { RequestsModule } from './requests/requests.module';

@Module({
  imports: [
    ConfigModule.forRoot({
      isGlobal: true,
      // Local settings only. Real environment variables take priority.
      envFilePath: '../.env',
      validate: validateEnvironment,
    }),
    DatabaseModule,
    AuthModule,
    BootstrapModule,
    RequestsModule,
    ModerationModule,
    AccountModule,
    NotificationsModule,
    HealthModule,
  ],
})
export class AppModule {}
