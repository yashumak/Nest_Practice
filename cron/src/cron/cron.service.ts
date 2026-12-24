import { Injectable, Logger } from '@nestjs/common';
import {
  JobExecutionLog,
  JobExecutionStatus,
  JobRunState,
  ManagedTask,
  TemporaryRecord,
} from './cron.interfaces.js';

const MAX_LOG_ENTRIES = 100;
const TASK_TTL_MS = 30_000;
const TEMPORARY_RECORD_TTL_MS = 15_000;

@Injectable()
export class CronService {
  private readonly logger = new Logger(CronService.name);
  private readonly tasks: ManagedTask[] = [];
  private readonly temporaryRecords: TemporaryRecord[] = [];
  private readonly executionStatuses = new Map<string, JobExecutionStatus>();
  private readonly executionLogs: JobExecutionLog[] = [];
  private nextTaskId = 1;
  private nextTemporaryRecordId = 1;

  async executeJob(
    jobName: string,
    operation: () => void | Promise<void>,
  ): Promise<JobExecutionLog> {
    const status = this.getOrCreateStatus(jobName);
    const startedAt = new Date();

    if (status.isRunning) {
      status.skipped += 1;
      return this.addLog({
        jobName,
        state: 'skipped',
        startedAt: startedAt.toISOString(),
        finishedAt: startedAt.toISOString(),
        durationMs: 0,
        message: 'A previous execution is still running.',
      });
    }

    status.isRunning = true;
    status.runs += 1;
    status.lastStartedAt = startedAt.toISOString();

    let state: JobRunState = 'success';
    let message: string | undefined;

    try {
      await operation();
    } catch (error) {
      state = 'failed';
      message = error instanceof Error ? error.message : String(error);
      status.failures += 1;
      this.logger.error(`Job "${jobName}" failed: ${message}`);
    }

    const finishedAt = new Date();
    status.isRunning = false;
    status.lastState = state;
    status.lastFinishedAt = finishedAt.toISOString();

    const log = this.addLog({
      jobName,
      state,
      startedAt: startedAt.toISOString(),
      finishedAt: finishedAt.toISOString(),
      durationMs: finishedAt.getTime() - startedAt.getTime(),
      message,
    });

    this.logger.log(`Job "${jobName}" ${state} in ${log.durationMs}ms.`);
    return log;
  }

  getJobStatus(jobName: string): JobExecutionStatus {
    return { ...this.getOrCreateStatus(jobName) };
  }

  getAllJobStatuses(): JobExecutionStatus[] {
    return [...this.executionStatuses.values()].map((status) => ({
      ...status,
    }));
  }

  getExecutionLogs(limit = 20): JobExecutionLog[] {
    return this.executionLogs.slice(-limit).reverse();
  }

  createSampleTask(): void {
    const now = new Date();
    const task: ManagedTask = {
      id: `task-${this.nextTaskId++}`,
      title: 'Review the sample project task',
      state: 'pending',
      createdAt: now.toISOString(),
      dueAt: new Date(now.getTime() + TASK_TTL_MS).toISOString(),
    };

    this.tasks.push(task);
    this.temporaryRecords.push({
      id: `temporary-${this.nextTemporaryRecordId++}`,
      expiresAt: new Date(
        now.getTime() + TEMPORARY_RECORD_TTL_MS,
      ).toISOString(),
    });

    this.logger.log(`Created ${task.id}; due at ${task.dueAt}.`);
  }

  checkPendingTasks(): void {
    const pending = this.tasks.filter(
      (task) => task.state === 'pending',
    ).length;
    this.logger.log(`Pending task check found ${pending} pending task(s).`);
  }

  markExpiredTasksOverdue(): void {
    const now = Date.now();
    let updated = 0;

    for (const task of this.tasks) {
      if (task.state === 'pending' && Date.parse(task.dueAt) <= now) {
        task.state = 'overdue';
        updated += 1;
      }
    }

    this.logger.log(`Marked ${updated} task(s) overdue.`);
  }

  deleteExpiredTemporaryRecords(): void {
    const now = Date.now();
    const remaining = this.temporaryRecords.filter(
      (record) => Date.parse(record.expiresAt) > now,
    );
    const deleted = this.temporaryRecords.length - remaining.length;
    this.temporaryRecords.splice(0, this.temporaryRecords.length, ...remaining);

    this.logger.log(`Deleted ${deleted} expired temporary record(s).`);
  }

  logTaskSummary(label: string): void {
    const summary = this.getTaskSummary();
    this.logger.log(
      `${label}: ${summary.pending} pending, ${summary.overdue} overdue task(s).`,
    );
  }

  getTaskSummary(): { total: number; pending: number; overdue: number } {
    const pending = this.tasks.filter(
      (task) => task.state === 'pending',
    ).length;
    const overdue = this.tasks.filter(
      (task) => task.state === 'overdue',
    ).length;

    return { total: this.tasks.length, pending, overdue };
  }

  private getOrCreateStatus(jobName: string): JobExecutionStatus {
    let status = this.executionStatuses.get(jobName);
    if (!status) {
      status = {
        jobName,
        runs: 0,
        failures: 0,
        skipped: 0,
        isRunning: false,
      };
      this.executionStatuses.set(jobName, status);
    }
    return status;
  }

  private addLog(log: JobExecutionLog): JobExecutionLog {
    this.executionLogs.push(log);
    if (this.executionLogs.length > MAX_LOG_ENTRIES) {
      this.executionLogs.splice(0, this.executionLogs.length - MAX_LOG_ENTRIES);
    }
    return log;
  }
}
