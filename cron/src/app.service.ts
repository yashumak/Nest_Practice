import { Injectable } from '@nestjs/common';

@Injectable()
export class AppService {
  getOverview(): { message: string; endpoints: string[] } {
    return {
      message: 'NestJS cron practice API is running.',
      endpoints: [
        'GET /cron/jobs',
        'GET /cron/status',
        'GET /cron/logs',
        'POST /cron/run/:jobName',
        'POST /cron/stop/:jobName',
        'POST /cron/start/:jobName',
      ],
    };
  }
}
