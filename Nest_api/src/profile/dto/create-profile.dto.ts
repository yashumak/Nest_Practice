import { Transform } from 'class-transformer';
import {
  IsEmail,
  IsDateString,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

const cleanOptionalString = ({ value }: { value: unknown }) =>
  typeof value === 'string' ? value.trim() : value;

export class CreateProfileDto {
  @ApiProperty({ example: 'alex@example.com', description: 'Contact email' })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toLowerCase() : value,
  )
  @IsEmail()
  @MaxLength(254)
  email: string;

  @ApiProperty({ example: 'Alex' })
  @Transform(cleanOptionalString)
  @IsString()
  @MaxLength(80)
  firstName: string;

  @ApiPropertyOptional({ example: 'Morgan' })
  @Transform(cleanOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(80)
  middleName?: string;

  @ApiProperty({ example: 'Rivera' })
  @Transform(cleanOptionalString)
  @IsString()
  @MaxLength(80)
  lastName: string;

  @ApiPropertyOptional({ example: 'Alex' })
  @Transform(cleanOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(80)
  preferredName?: string;

  @ApiPropertyOptional({ example: '1995-08-21', format: 'date' })
  @Transform(cleanOptionalString)
  @IsOptional()
  @IsString()
  @IsDateString({ strict: true })
  @Matches(/^\d{4}-\d{2}-\d{2}$/)
  dateOfBirth?: string;

  @ApiPropertyOptional({ example: '+1 555 010 2040' })
  @Transform(cleanOptionalString)
  @IsOptional()
  @IsString()
  @Matches(/^[+()\d.\-\s]+$/)
  @MaxLength(32)
  phoneNumber?: string;

  @ApiPropertyOptional({ example: '+1 555 010 2041' })
  @Transform(cleanOptionalString)
  @IsOptional()
  @IsString()
  @Matches(/^[+()\d.\-\s]+$/)
  @MaxLength(32)
  alternatePhoneNumber?: string;

  @ApiPropertyOptional({ example: 'Prefer not to say' })
  @Transform(cleanOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(60)
  gender?: string;

  @ApiPropertyOptional({ example: 'Canadian' })
  @Transform(cleanOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(80)
  nationality?: string;

  @ApiPropertyOptional({ example: 'Software developer' })
  @Transform(cleanOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(120)
  occupation?: string;

  @ApiPropertyOptional({ example: 'Example Company' })
  @Transform(cleanOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(120)
  company?: string;

  @ApiPropertyOptional({ example: '123 Example Street' })
  @Transform(cleanOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(160)
  addressLine1?: string;

  @ApiPropertyOptional({ example: 'Apartment 4B' })
  @Transform(cleanOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(160)
  addressLine2?: string;

  @ApiPropertyOptional({ example: 'Toronto' })
  @Transform(cleanOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  city?: string;

  @ApiPropertyOptional({ example: 'Ontario' })
  @Transform(cleanOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(100)
  stateProvince?: string;

  @ApiPropertyOptional({ example: 'M5V 2T6' })
  @Transform(cleanOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(20)
  postalCode?: string;

  @ApiPropertyOptional({
    example: 'CA',
    description: 'ISO 3166-1 alpha-2 code',
  })
  @Transform(({ value }) =>
    typeof value === 'string' ? value.trim().toUpperCase() : value,
  )
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z]{2}$/)
  country?: string;

  @ApiPropertyOptional({ example: 'Jordan Rivera' })
  @Transform(cleanOptionalString)
  @IsOptional()
  @IsString()
  @MaxLength(120)
  emergencyContactName?: string;

  @ApiPropertyOptional({ example: '+1 555 010 2042' })
  @Transform(cleanOptionalString)
  @IsOptional()
  @IsString()
  @Matches(/^[+()\d.\-\s]+$/)
  @MaxLength(32)
  emergencyContactPhone?: string;
}
