import { Test, TestingModule } from '@nestjs/testing';
import { ConfigService } from '@nestjs/config';
import { getModelToken } from '@nestjs/mongoose';
import { JwtService } from '@nestjs/jwt';
import { BadRequestException } from '@nestjs/common';
import { jest } from '@jest/globals';
import { AuthService } from './auth.service.js';
import { User } from './schemas/user.schema.js';

type TestUser = {
  _id: { toString: () => string };
  email: string;
  passwordHash: string;
};

describe('AuthService', () => {
  let service: AuthService;
  const users = {
    create:
      jest.fn<
        (input: { email: string; passwordHash: string }) => Promise<TestUser>
      >(),
    findOne: jest.fn<
      (filter: { email: string }) => {
        select: (field: string) => {
          exec: () => Promise<TestUser | null>;
        };
      }
    >(),
  };
  const jwt = {
    signAsync:
      jest.fn<(payload: { sub: string; email: string }) => Promise<string>>(),
  };
  const config = {
    getOrThrow: jest.fn<(key: string) => number>().mockReturnValue(900),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AuthService,
        { provide: getModelToken(User.name), useValue: users },
        { provide: JwtService, useValue: jwt },
        { provide: ConfigService, useValue: config },
      ],
    }).compile();

    service = module.get(AuthService);
    jwt.signAsync.mockResolvedValue('signed-token');
  });

  it('normalizes email, hashes the password, and returns a bearer token', async () => {
    users.create.mockResolvedValue({
      _id: { toString: () => 'account-id' },
      email: 'alex@example.com',
      passwordHash: 'stored-hash',
    });

    await expect(
      service.register({
        email: ' Alex@Example.com ',
        password: 'Example-Password-123!',
      }),
    ).resolves.toEqual({
      accessToken: 'signed-token',
      tokenType: 'Bearer',
      expiresIn: 900,
    });

    const savedUser = users.create.mock.calls[0][0];
    expect(savedUser.email).toBe('alex@example.com');
    expect(savedUser.passwordHash).toMatch(/^\$2[aby]\$12\$/);
    expect(jwt.signAsync).toHaveBeenCalledWith({
      sub: 'account-id',
      email: 'alex@example.com',
    });
  });

  it('returns the same unauthorized error for an unknown account or bad password', async () => {
    users.findOne.mockReturnValue({
      select: () => ({ exec: async () => null }),
    });

    await expect(
      service.login({
        email: 'missing@example.com',
        password: 'Example-Password-123!',
      }),
    ).rejects.toMatchObject({
      status: 401,
      message: 'Invalid email or password',
    });
  });

  it('converts duplicate account emails into a conflict response', async () => {
    users.create.mockRejectedValue({ code: 11000 });

    await expect(
      service.register({
        email: 'alex@example.com',
        password: 'Example-Password-123!',
      }),
    ).rejects.toMatchObject({ status: 409 });
  });

  it("rejects passwords that exceed bcrypt's UTF-8 byte limit", async () => {
    await expect(
      service.register({
        email: 'alex@example.com',
        password: 'é'.repeat(37),
      }),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(users.create).not.toHaveBeenCalled();
  });
});
