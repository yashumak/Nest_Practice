import { Module } from '@nestjs/common';
import { CronController } from './cron.controller.js';
import { CronScheduler } from './cron.scheduler.js';
import { CronService } from './cron.service.js';

@Module({
  controllers: [CronController],
  providers: [CronService, CronScheduler],
})
export class CronModule {}
