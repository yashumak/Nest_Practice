import { CronService } from './cron.service.js';

describe('CronService', () => {
  let service: CronService;

  beforeEach(() => {
    service = new CronService();
  });

  it('records successful job executions', async () => {
    const execution = await service.executeJob('sample-job', () => undefined);

    expect(execution.state).toBe('success');
    expect(service.getJobStatus('sample-job')).toMatchObject({
      runs: 1,
      failures: 0,
      skipped: 0,
      isRunning: false,
      lastState: 'success',
    });
  });

  it('records failures without rejecting the scheduler callback', async () => {
    const execution = await service.executeJob('failing-job', () => {
      throw new Error('test failure');
    });

    expect(execution).toMatchObject({
      state: 'failed',
      message: 'test failure',
    });
    expect(service.getExecutionLogs()).toHaveLength(1);
    expect(service.getJobStatus('failing-job').failures).toBe(1);
  });

  it('skips overlapping executions of the same job', async () => {
    let release!: () => void;
    const blockedRun = new Promise<void>((resolve) => {
      release = resolve;
    });
    const firstExecution = service.executeJob('overlap-job', () => blockedRun);

    const overlappingExecution = await service.executeJob(
      'overlap-job',
      () => undefined,
    );
    release();
    await firstExecution;

    expect(overlappingExecution.state).toBe('skipped');
    expect(service.getJobStatus('overlap-job')).toMatchObject({
      runs: 1,
      skipped: 1,
      isRunning: false,
    });
  });
});
