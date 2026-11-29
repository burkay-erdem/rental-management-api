import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class CreateTenantDto {
  @ApiProperty({ example: 'Mehmet Demir' })
  @IsString()
  @MaxLength(100)
  fullName: string;

  @ApiProperty({ example: '+905551112233', description: 'E.164 format' })
  @Matches(/^\+?[1-9]\d{9,14}$/, { message: 'phone must be in international format, e.g. +905551112233' })
  phone: string;

  @ApiPropertyOptional({ example: 'mehmet@example.com' })
  @IsOptional()
  @IsEmail()
  email?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(1000)
  notes?: string;
}

export class UpdateTenantDto extends PartialType(CreateTenantDto) {}
