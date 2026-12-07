import {
  ConflictException,
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { HydratedDocument, Model } from 'mongoose';
import { CreateProfileDto } from './dto/create-profile.dto.js';
import { ProfileResponseDto } from './dto/profile-response.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { Profile } from './schemas/profile.schema.js';

function isDuplicateKeyError(error: unknown): boolean {
  return (
    typeof error === 'object' &&
    error !== null &&
    'code' in error &&
    error.code === 11000
  );
}

@Injectable()
export class ProfileService {
  constructor(
    @InjectModel(Profile.name) private readonly profiles: Model<Profile>,
  ) {}

  async create(
    userId: string,
    input: CreateProfileDto,
  ): Promise<ProfileResponseDto> {
    try {
      const profile = await this.profiles.create({ ...input, userId });
      return this.toResponse(profile);
    } catch (error) {
      if (isDuplicateKeyError(error)) {
        throw new ConflictException(
          'A profile already exists for this account',
        );
      }

      throw error;
    }
  }

  async getMine(userId: string): Promise<ProfileResponseDto> {
    const profile = await this.profiles.findOne({ userId }).exec();

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    return this.toResponse(profile);
  }

  async update(
    userId: string,
    input: UpdateProfileDto,
  ): Promise<ProfileResponseDto> {
    if (Object.keys(input).length === 0) {
      throw new BadRequestException('Provide at least one profile field');
    }

    const profile = await this.profiles
      .findOneAndUpdate(
        { userId },
        { $set: input },
        { new: true, runValidators: true },
      )
      .exec();

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    return this.toResponse(profile);
  }

  async deleteMine(userId: string): Promise<{ deleted: true }> {
    const profile = await this.profiles.findOneAndDelete({ userId }).exec();

    if (!profile) {
      throw new NotFoundException('Profile not found');
    }

    return { deleted: true };
  }

  private toResponse(profile: HydratedDocument<Profile>): ProfileResponseDto {
    const { _id, userId: _ownerId, ...fields } = profile.toObject();

    return {
      ...fields,
      id: _id.toString(),
    };
  }
}
