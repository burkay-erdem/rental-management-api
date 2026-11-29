import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { ScheduleModule } from '@nestjs/schedule';
import { AuthModule } from './auth/auth.module.js';
import { AppConfigModule, APP_CONFIG } from './config/app-config.module.js';
import type { AppConfig } from './config/env.js';
import { ExpensesModule } from './expenses/expenses.module.js';
import { HealthController } from './health.controller.js';
import { LeasesModule } from './leases/leases.module.js';
import { PaymentsModule } from './payments/payments.module.js';
import { PropertiesModule } from './properties/properties.module.js';
import { ReportsModule } from './reports/reports.module.js';
import { TenantsModule } from './tenants/tenants.module.js';

@Module({
  imports: [
    AppConfigModule,
    MongooseModule.forRootAsync({
      inject: [APP_CONFIG],
      useFactory: (config: AppConfig) => ({ uri: config.mongoUri }),
    }),
    ScheduleModule.forRoot(),
    AuthModule,
    PropertiesModule,
    TenantsModule,
    LeasesModule,
    PaymentsModule,
    ExpensesModule,
    ReportsModule,
  ],
  controllers: [HealthController],
})
export class AppModule {}
