import { Transform, Type } from 'class-transformer';
import {
  IsInt,
  IsOptional,
  IsString,
  Matches,
  Max,
  Min,
} from 'class-validator';

export class CronJobNameParamsDto {
  @Transform(({ value }) => String(value).trim())
  @IsString()
  @Matches(/^[a-z0-9][a-z0-9-]{1,63}$/)
  jobName!: string;
}

export class CronLogsQueryDto {
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(100)
  limit = 20;
}
