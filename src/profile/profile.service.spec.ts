import { BadRequestException, NotFoundException } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { getModelToken } from '@nestjs/mongoose';
import { jest } from '@jest/globals';
import type { CreateProfileDto } from './dto/create-profile.dto.js';
import type { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ProfileService } from './profile.service.js';
import { Profile } from './schemas/profile.schema.js';

type StoredProfile = {
  toObject: () => {
    _id: { toString: () => string };
    userId: string;
    email: string;
    firstName: string;
    lastName: string;
    createdAt: Date;
    updatedAt: Date;
  };
};

type ProfileQuery = {
  exec: () => Promise<StoredProfile | null>;
};

describe('ProfileService', () => {
  let service: ProfileService;
  const profiles = {
    create:
      jest.fn<
        (input: CreateProfileDto & { userId: string }) => Promise<StoredProfile>
      >(),
    findOne: jest.fn<(filter: { userId: string }) => ProfileQuery>(),
    findOneAndUpdate:
      jest.fn<
        (
          filter: { userId: string },
          update: { $set: UpdateProfileDto },
          options: { new: true; runValidators: true },
        ) => ProfileQuery
      >(),
    findOneAndDelete: jest.fn<(filter: { userId: string }) => ProfileQuery>(),
  };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        ProfileService,
        { provide: getModelToken(Profile.name), useValue: profiles },
      ],
    }).compile();
    service = module.get(ProfileService);
  });

  it('creates a profile for the authenticated account and omits owner internals', async () => {
    const now = new Date();
    profiles.create.mockResolvedValue({
      toObject: () => ({
        _id: { toString: () => 'profile-id' },
        userId: 'private-owner-id',
        email: 'alex@example.com',
        firstName: 'Alex',
        lastName: 'Rivera',
        createdAt: now,
        updatedAt: now,
      }),
    });

    const result = await service.create('account-id', {
      email: 'alex@example.com',
      firstName: 'Alex',
      lastName: 'Rivera',
    });

    expect(profiles.create).toHaveBeenCalledWith({
      email: 'alex@example.com',
      firstName: 'Alex',
      lastName: 'Rivera',
      userId: 'account-id',
    });
    expect(result.id).toBe('profile-id');
    expect(result).not.toHaveProperty('userId');
  });

  it('uses the authenticated account ID for reads', async () => {
    profiles.findOne.mockReturnValue({
      exec: async () => null,
    });

    await expect(service.getMine('account-id')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(profiles.findOne).toHaveBeenCalledWith({ userId: 'account-id' });
  });

  it('rejects empty updates instead of silently reporting success', async () => {
    await expect(service.update('account-id', {})).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(profiles.findOneAndUpdate).not.toHaveBeenCalled();
  });

  it('returns not found when another account has no profile to delete', async () => {
    profiles.findOneAndDelete.mockReturnValue({
      exec: async () => null,
    });

    await expect(
      service.deleteMine('different-account'),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(profiles.findOneAndDelete).toHaveBeenCalledWith({
      userId: 'different-account',
    });
  });
});
