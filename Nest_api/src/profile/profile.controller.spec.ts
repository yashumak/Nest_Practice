import { INestApplication, ValidationPipe } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { jest } from '@jest/globals';
import { JwtService } from '@nestjs/jwt';
import request from 'supertest';
import { ProfileController } from './profile.controller.js';
import { ProfileService } from './profile.service.js';

describe('ProfileController HTTP API', () => {
  let app: INestApplication | undefined;
  const profiles = {
    create: jest.fn<ProfileService['create']>(),
    getMine: jest.fn<ProfileService['getMine']>(),
    update: jest.fn<ProfileService['update']>(),
    deleteMine: jest.fn<ProfileService['deleteMine']>(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      controllers: [ProfileController],
      providers: [
        { provide: ProfileService, useValue: profiles },
        {
          provide: JwtService,
          useValue: {
            verifyAsync: jest
              .fn<(token: string) => Promise<{ sub: string; email: string }>>()
              .mockResolvedValue({
                sub: 'authenticated-account',
                email: 'alex@example.com',
              }),
          },
        },
      ],
    }).compile();

    app = module.createNestApplication();
    app.setGlobalPrefix('api/v1');
    app.useGlobalPipes(
      new ValidationPipe({
        transform: true,
        whitelist: true,
        forbidNonWhitelisted: true,
      }),
    );
    await app.init();
  });

  afterEach(async () => {
    if (app) {
      await app.close();
    }
  });

  it('requires a bearer token before handling profile requests', async () => {
    await request(app!.getHttpServer()).get('/api/v1/profile').expect(401);
    expect(profiles.getMine).not.toHaveBeenCalled();
  });

  it('creates a profile using the authenticated account, not a client-supplied owner ID', async () => {
    profiles.create.mockResolvedValue({
      id: 'profile-id',
      email: 'alex@example.com',
      firstName: 'Alex',
      lastName: 'Rivera',
      createdAt: new Date(),
      updatedAt: new Date(),
    });

    await request(app!.getHttpServer())
      .post('/api/v1/profile')
      .set('Authorization', 'Bearer test-token')
      .send({
        email: 'alex@example.com',
        firstName: 'Alex',
        lastName: 'Rivera',
      })
      .expect(201)
      .expect(({ body }) => {
        expect(body.id).toBe('profile-id');
        expect(body).not.toHaveProperty('userId');
      });

    expect(profiles.create).toHaveBeenCalledWith(
      'authenticated-account',
      expect.objectContaining({ email: 'alex@example.com' }),
    );
  });

  it('rejects unknown fields before calling the service', async () => {
    await request(app!.getHttpServer())
      .post('/api/v1/profile')
      .set('Authorization', 'Bearer test-token')
      .send({
        email: 'alex@example.com',
        firstName: 'Alex',
        lastName: 'Rivera',
        userId: 'somebody-else',
      })
      .expect(400);

    expect(profiles.create).not.toHaveBeenCalled();
  });

  it('rejects invalid date strings', async () => {
    await request(app!.getHttpServer())
      .post('/api/v1/profile')
      .set('Authorization', 'Bearer test-token')
      .send({
        email: 'alex@example.com',
        firstName: 'Alex',
        lastName: 'Rivera',
        dateOfBirth: '1995-99-99',
      })
      .expect(400);

    expect(profiles.create).not.toHaveBeenCalled();
  });
});
