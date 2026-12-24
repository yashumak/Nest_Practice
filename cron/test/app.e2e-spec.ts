import { Test, TestingModule } from '@nestjs/testing';
import { INestApplication, ValidationPipe } from '@nestjs/common';
import request from 'supertest';
import { App } from 'supertest/types.js';
import { AppModule } from './../src/app.module.js';

describe('AppController (e2e)', () => {
  let app: INestApplication<App>;

  beforeEach(async () => {
    const moduleFixture: TestingModule = await Test.createTestingModule({
      imports: [AppModule],
    }).compile();

    app = moduleFixture.createNestApplication();
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  it('/ (GET) returns the practice API overview', () => {
    return request(app.getHttpServer())
      .get('/')
      .expect(200)
      .expect(({ body }) => {
        expect(body.message).toBe('NestJS cron practice API is running.');
      });
  });

  it('/cron/jobs (GET) lists scheduled jobs', () => {
    return request(app.getHttpServer())
      .get('/cron/jobs')
      .expect(200)
      .expect(({ body }) => {
        expect(body.jobs).toEqual(
          expect.arrayContaining([
            expect.objectContaining({ name: 'sample-task-generator' }),
            expect.objectContaining({ name: 'custom-task-summary' }),
          ]),
        );
      });
  });

  it('/cron/run/:jobName (POST) runs a job manually', () => {
    return request(app.getHttpServer())
      .post('/cron/run/sample-task-generator')
      .expect(201)
      .expect(({ body }) => {
        expect(body.execution.state).toBe('success');
      });
  });

  it('validates log limits and supports stopping and restarting cron jobs', async () => {
    await request(app.getHttpServer()).get('/cron/logs?limit=101').expect(400);

    await request(app.getHttpServer())
      .post('/cron/stop/sample-task-generator')
      .expect(201);
    const stoppedJobs = await request(app.getHttpServer())
      .get('/cron/jobs')
      .expect(200);
    expect(
      stoppedJobs.body.jobs.find(
        (job: { name: string }) => job.name === 'sample-task-generator',
      ).isRunning,
    ).toBe(false);

    await request(app.getHttpServer())
      .post('/cron/start/sample-task-generator')
      .expect(201);
    const startedJobs = await request(app.getHttpServer())
      .get('/cron/jobs')
      .expect(200);
    expect(
      startedJobs.body.jobs.find(
        (job: { name: string }) => job.name === 'sample-task-generator',
      ).isRunning,
    ).toBe(true);
  });

  afterEach(async () => {
    await app.close();
  });
});
