import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Patch,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import {
  ApiBearerAuth,
  ApiCreatedResponse,
  ApiNoContentResponse,
  ApiOkResponse,
  ApiOperation,
  ApiTags,
} from '@nestjs/swagger';
import type { AuthenticatedRequest } from '../auth/authenticated-user.js';
import { JwtAuthGuard } from '../auth/jwt-auth.guard.js';
import { CreateProfileDto } from './dto/create-profile.dto.js';
import { ProfileResponseDto } from './dto/profile-response.dto.js';
import { UpdateProfileDto } from './dto/update-profile.dto.js';
import { ProfileService } from './profile.service.js';

@ApiTags('Profile')
@ApiBearerAuth()
@UseGuards(JwtAuthGuard)
@Controller('profile')
export class ProfileController {
  constructor(private readonly profiles: ProfileService) {}

  @Post()
  @ApiOperation({ summary: 'Create the signed-in account profile' })
  @ApiCreatedResponse({ type: ProfileResponseDto })
  create(
    @Req() request: AuthenticatedRequest,
    @Body() input: CreateProfileDto,
  ): Promise<ProfileResponseDto> {
    return this.profiles.create(request.user.sub, input);
  }

  @Get()
  @ApiOperation({ summary: 'Read the signed-in account profile' })
  @ApiOkResponse({ type: ProfileResponseDto })
  getMine(@Req() request: AuthenticatedRequest): Promise<ProfileResponseDto> {
    return this.profiles.getMine(request.user.sub);
  }

  @Patch()
  @ApiOperation({ summary: 'Update fields on the signed-in account profile' })
  @ApiOkResponse({ type: ProfileResponseDto })
  update(
    @Req() request: AuthenticatedRequest,
    @Body() input: UpdateProfileDto,
  ): Promise<ProfileResponseDto> {
    return this.profiles.update(request.user.sub, input);
  }

  @Delete()
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({ summary: 'Delete the signed-in account profile' })
  @ApiNoContentResponse()
  async deleteMine(@Req() request: AuthenticatedRequest): Promise<void> {
    await this.profiles.deleteMine(request.user.sub);
  }
}
