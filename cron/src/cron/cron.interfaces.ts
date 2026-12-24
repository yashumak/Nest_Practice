export type TaskState = 'pending' | 'overdue';

export interface ManagedTask {
  id: string;
  title: string;
  state: TaskState;
  createdAt: string;
  dueAt: string;
}

export interface TemporaryRecord {
  id: string;
  expiresAt: string;
}

export type JobRunState = 'success' | 'failed' | 'skipped';

export interface JobExecutionLog {
  jobName: string;
  state: JobRunState;
  startedAt: string;
  finishedAt: string;
  durationMs: number;
  message?: string;
}

export interface JobExecutionStatus {
  jobName: string;
  runs: number;
  failures: number;
  skipped: number;
  isRunning: boolean;
  lastState?: JobRunState;
  lastStartedAt?: string;
  lastFinishedAt?: string;
}

export type ScheduleType = 'cron' | 'interval' | 'timeout';

export interface ScheduledJobDefinition {
  name: string;
  schedule: string;
  type: ScheduleType;
  description: string;
  isRunning: boolean;
  execution: JobExecutionStatus;
}
