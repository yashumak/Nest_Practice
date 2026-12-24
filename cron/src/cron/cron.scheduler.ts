import {
  BadRequestException,
  Injectable,
  NotFoundException,
  OnModuleDestroy,
  OnModuleInit,
} from '@nestjs/common';
import {
  Cron,
  CronExpression,
  Interval,
  SchedulerRegistry,
  Timeout,
} from '@nestjs/schedule';
import { CronJob } from 'cron';
import { CronService } from './cron.service.js';
import { JobExecutionLog, ScheduledJobDefinition } from './cron.interfaces.js';

const JOB_NAMES = {
  heartbeat: 'every-second-heartbeat',
  sampleTask: 'sample-task-generator',
  pendingCheck: 'pending-task-check',
  overdue: 'overdue-task-mark',
  cleanup: 'temporary-record-cleanup',
  hourlySummary: 'hourly-task-summary',
  midnightSummary: 'daily-midnight-summary',
  morningReminder: 'daily-9am-reminder',
  weeklySummary: 'monday-weekly-summary',
  customSummary: 'custom-task-summary',
  healthInterval: 'scheduler-health-interval',
  startupTimeout: 'startup-warmup',
} as const;

const TIME_ZONE = process.env.CRON_TIME_ZONE ?? 'UTC';
const CUSTOM_CRON_EXPRESSION =
  process.env.CRON_CUSTOM_EXPRESSION ?? '0 */15 * * * *';

@Injectable()
export class CronScheduler implements OnModuleInit, OnModuleDestroy {
  private customCronJob?: CronJob;
  private readonly definitions: Omit<
    ScheduledJobDefinition,
    'isRunning' | 'execution'
  >[] = [
    {
      name: JOB_NAMES.heartbeat,
      schedule: 'Every second',
      type: 'cron',
      description: 'Demonstrates a one-second cron expression.',
    },
    {
      name: JOB_NAMES.sampleTask,
      schedule: 'Every 5 seconds',
      type: 'cron',
      description: 'Creates one sample task and a temporary record.',
    },
    {
      name: JOB_NAMES.pendingCheck,
      schedule: 'Every minute',
      type: 'cron',
      description: 'Counts pending tasks.',
    },
    {
      name: JOB_NAMES.overdue,
      schedule: 'Every 5 minutes',
      type: 'cron',
      description: 'Marks pending tasks past their due time as overdue.',
    },
    {
      name: JOB_NAMES.cleanup,
      schedule: 'Every 5 minutes',
      type: 'cron',
      description: 'Deletes expired temporary records.',
    },
    {
      name: JOB_NAMES.hourlySummary,
      schedule: 'Every hour',
      type: 'cron',
      description: 'Logs the current task summary.',
    },
    {
      name: JOB_NAMES.midnightSummary,
      schedule: 'Daily at midnight',
      type: 'cron',
      description: 'Generates the daily task summary.',
    },
    {
      name: JOB_NAMES.morningReminder,
      schedule: 'Daily at 9:00 AM',
      type: 'cron',
      description: 'Logs a morning task reminder.',
    },
    {
      name: JOB_NAMES.weeklySummary,
      schedule: 'Every Monday at midnight',
      type: 'cron',
      description: 'Logs the weekly task summary.',
    },
    {
      name: JOB_NAMES.customSummary,
      schedule: CUSTOM_CRON_EXPRESSION,
      type: 'cron',
      description: 'Runs using CRON_CUSTOM_EXPRESSION (six-field cron).',
    },
    {
      name: JOB_NAMES.healthInterval,
      schedule: 'Every 15 seconds',
      type: 'interval',
      description: 'Demonstrates the @Interval decorator.',
    },
    {
      name: JOB_NAMES.startupTimeout,
      schedule: 'Once, 10 seconds after startup',
      type: 'timeout',
      description: 'Demonstrates the @Timeout decorator.',
    },
  ];

  constructor(
    private readonly schedulerRegistry: SchedulerRegistry,
    private readonly cronService: CronService,
  ) {}

  onModuleInit(): void {
    this.customCronJob = CronJob.from({
      cronTime: CUSTOM_CRON_EXPRESSION,
      onTick: async () => {
        await this.execute(JOB_NAMES.customSummary, () =>
          this.cronService.logTaskSummary('Custom scheduled summary'),
        );
      },
      start: false,
      timeZone: TIME_ZONE,
      waitForCompletion: true,
      name: JOB_NAMES.customSummary,
    });
    this.schedulerRegistry.addCronJob(
      JOB_NAMES.customSummary,
      this.customCronJob,
    );
    this.customCronJob.start();
  }

  async onModuleDestroy(): Promise<void> {
    await this.customCronJob?.stop();
  }

  getJobs(): ScheduledJobDefinition[] {
    return this.definitions.map((definition) => {
      const isRunning =
        definition.type === 'cron'
          ? (this.schedulerRegistry.getCronJobs().get(definition.name)
              ?.isActive ?? false)
          : definition.type === 'interval'
            ? this.schedulerRegistry.doesExist('interval', definition.name)
            : this.schedulerRegistry.doesExist('timeout', definition.name);

      return {
        ...definition,
        isRunning,
        execution: this.cronService.getJobStatus(definition.name),
      };
    });
  }

  getStatuses() {
    return this.getJobs().map(
      ({ name, schedule, type, isRunning, execution }) => ({
        ...execution,
        name,
        schedule,
        type,
        isScheduled: isRunning,
      }),
    );
  }

  async runNow(jobName: string): Promise<JobExecutionLog> {
    const handler = this.getHandler(jobName);
    return this.cronService.executeJob(jobName, handler);
  }

  getLogs(limit: number): JobExecutionLog[] {
    return this.cronService.getExecutionLogs(limit);
  }

  stop(jobName: string): void {
    const job = this.getCronJob(jobName);
    void job.stop();
  }

  start(jobName: string): void {
    const job = this.getCronJob(jobName);
    job.start();
  }

  private getCronJob(jobName: string): CronJob {
    const definition = this.definitions.find((job) => job.name === jobName);
    if (!definition) {
      throw new NotFoundException(`Scheduled job "${jobName}" was not found.`);
    }
    if (definition.type !== 'cron') {
      throw new BadRequestException(
        `Job "${jobName}" is a ${definition.type}; only cron jobs can be started or stopped.`,
      );
    }
    return this.schedulerRegistry.getCronJob(jobName);
  }

  private getHandler(jobName: string): () => void {
    const handlers: Record<string, () => void> = {
      [JOB_NAMES.heartbeat]: () => undefined,
      [JOB_NAMES.sampleTask]: () => this.cronService.createSampleTask(),
      [JOB_NAMES.pendingCheck]: () => this.cronService.checkPendingTasks(),
      [JOB_NAMES.overdue]: () => this.cronService.markExpiredTasksOverdue(),
      [JOB_NAMES.cleanup]: () =>
        this.cronService.deleteExpiredTemporaryRecords(),
      [JOB_NAMES.hourlySummary]: () =>
        this.cronService.logTaskSummary('Hourly task summary'),
      [JOB_NAMES.midnightSummary]: () =>
        this.cronService.logTaskSummary('Daily midnight summary'),
      [JOB_NAMES.morningReminder]: () =>
        this.cronService.logTaskSummary('9 AM task reminder'),
      [JOB_NAMES.weeklySummary]: () =>
        this.cronService.logTaskSummary('Monday weekly summary'),
      [JOB_NAMES.customSummary]: () =>
        this.cronService.logTaskSummary('Custom scheduled summary'),
      [JOB_NAMES.healthInterval]: () =>
        this.cronService.logTaskSummary('15-second interval snapshot'),
      [JOB_NAMES.startupTimeout]: () =>
        this.cronService.logTaskSummary('Startup warmup complete'),
    };

    const handler = handlers[jobName];
    if (!handler) {
      throw new NotFoundException(`Scheduled job "${jobName}" was not found.`);
    }
    return handler;
  }

  private async execute(
    jobName: string,
    handler: () => void | Promise<void>,
  ): Promise<void> {
    await this.cronService.executeJob(jobName, handler);
  }

  @Cron(CronExpression.EVERY_SECOND, {
    name: JOB_NAMES.heartbeat,
    timeZone: TIME_ZONE,
    waitForCompletion: true,
  })
  async everySecond(): Promise<void> {
    await this.execute(JOB_NAMES.heartbeat, () => undefined);
  }

  @Cron(CronExpression.EVERY_5_SECONDS, {
    name: JOB_NAMES.sampleTask,
    timeZone: TIME_ZONE,
    waitForCompletion: true,
  })
  async generateSampleTask(): Promise<void> {
    await this.execute(JOB_NAMES.sampleTask, () =>
      this.cronService.createSampleTask(),
    );
  }

  @Cron(CronExpression.EVERY_MINUTE, {
    name: JOB_NAMES.pendingCheck,
    timeZone: TIME_ZONE,
    waitForCompletion: true,
  })
  async checkPendingTasks(): Promise<void> {
    await this.execute(JOB_NAMES.pendingCheck, () =>
      this.cronService.checkPendingTasks(),
    );
  }

  @Cron(CronExpression.EVERY_5_MINUTES, {
    name: JOB_NAMES.overdue,
    timeZone: TIME_ZONE,
    waitForCompletion: true,
  })
  async markOverdueTasks(): Promise<void> {
    await this.execute(JOB_NAMES.overdue, () =>
      this.cronService.markExpiredTasksOverdue(),
    );
  }

  @Cron(CronExpression.EVERY_5_MINUTES, {
    name: JOB_NAMES.cleanup,
    timeZone: TIME_ZONE,
    waitForCompletion: true,
  })
  async cleanTemporaryRecords(): Promise<void> {
    await this.execute(JOB_NAMES.cleanup, () =>
      this.cronService.deleteExpiredTemporaryRecords(),
    );
  }

  @Cron(CronExpression.EVERY_HOUR, {
    name: JOB_NAMES.hourlySummary,
    timeZone: TIME_ZONE,
    waitForCompletion: true,
  })
  async logHourlySummary(): Promise<void> {
    await this.execute(JOB_NAMES.hourlySummary, () =>
      this.cronService.logTaskSummary('Hourly task summary'),
    );
  }

  @Cron(CronExpression.EVERY_DAY_AT_MIDNIGHT, {
    name: JOB_NAMES.midnightSummary,
    timeZone: TIME_ZONE,
    waitForCompletion: true,
  })
  async logMidnightSummary(): Promise<void> {
    await this.execute(JOB_NAMES.midnightSummary, () =>
      this.cronService.logTaskSummary('Daily midnight summary'),
    );
  }

  @Cron(CronExpression.EVERY_DAY_AT_9AM, {
    name: JOB_NAMES.morningReminder,
    timeZone: TIME_ZONE,
    waitForCompletion: true,
  })
  async logMorningReminder(): Promise<void> {
    await this.execute(JOB_NAMES.morningReminder, () =>
      this.cronService.logTaskSummary('9 AM task reminder'),
    );
  }

  @Cron('0 0 0 * * 1', {
    name: JOB_NAMES.weeklySummary,
    timeZone: TIME_ZONE,
    waitForCompletion: true,
  })
  async logWeeklySummary(): Promise<void> {
    await this.execute(JOB_NAMES.weeklySummary, () =>
      this.cronService.logTaskSummary('Monday weekly summary'),
    );
  }

  @Interval(JOB_NAMES.healthInterval, 15_000)
  async logHealthInterval(): Promise<void> {
    await this.execute(JOB_NAMES.healthInterval, () =>
      this.cronService.logTaskSummary('15-second interval snapshot'),
    );
  }

  @Timeout(JOB_NAMES.startupTimeout, 10_000)
  async logStartupWarmup(): Promise<void> {
    await this.execute(JOB_NAMES.startupTimeout, () =>
      this.cronService.logTaskSummary('Startup warmup complete'),
    );
  }
}
