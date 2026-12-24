import {
  ConflictException,
  Controller,
  Get,
  InternalServerErrorException,
  Param,
  Post,
  Query,
} from '@nestjs/common';
import { CronLogsQueryDto, CronJobNameParamsDto } from './cron.dto.js';
import { CronScheduler } from './cron.scheduler.js';

@Controller('cron')
export class CronController {
  constructor(private readonly cronScheduler: CronScheduler) {}

  @Get('jobs')
  listJobs() {
    return {
      message: 'Scheduled jobs registered in this application.',
      jobs: this.cronScheduler.getJobs(),
    };
  }

  @Get('status')
  getStatus() {
    return {
      message: 'Current execution status for scheduled jobs.',
      jobs: this.cronScheduler.getStatuses(),
    };
  }

  @Get('logs')
  getLogs(@Query() query: CronLogsQueryDto) {
    return {
      message: 'Most recent scheduled-job executions.',
      logs: this.cronScheduler.getLogs(query.limit),
    };
  }

  @Post('run/:jobName')
  async runJob(@Param() params: CronJobNameParamsDto) {
    const execution = await this.cronScheduler.runNow(params.jobName);
    if (execution.state === 'skipped') {
      throw new ConflictException(execution.message);
    }
    if (execution.state === 'failed') {
      throw new InternalServerErrorException(
        `Job "${params.jobName}" failed: ${execution.message ?? 'Unknown error'}`,
      );
    }
    return {
      message: `Job "${params.jobName}" ran successfully.`,
      execution,
    };
  }

  @Post('stop/:jobName')
  stopJob(@Param() params: CronJobNameParamsDto) {
    this.cronScheduler.stop(params.jobName);
    return { message: `Cron job "${params.jobName}" stopped.` };
  }

  @Post('start/:jobName')
  startJob(@Param() params: CronJobNameParamsDto) {
    this.cronScheduler.start(params.jobName);
    return { message: `Cron job "${params.jobName}" started.` };
  }
}
