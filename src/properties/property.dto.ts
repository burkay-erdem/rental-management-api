import { ApiProperty, ApiPropertyOptional, PartialType } from '@nestjs/swagger';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Matches, MaxLength, Min } from 'class-validator';
import { PROPERTY_TYPES, type PropertyType } from './property.schema.js';

export class CreatePropertyDto {
  @ApiProperty({ example: 'Moda 2+1 daire' })
  @IsString()
  @MaxLength(120)
  title: string;

  @ApiProperty({ enum: PROPERTY_TYPES, example: 'apartment' })
  @IsIn(PROPERTY_TYPES)
  type: PropertyType;

  @ApiProperty({ example: 'Caferağa Mah. Moda Cad. No:10 D:5' })
  @IsString()
  @MaxLength(300)
  address: string;

  @ApiProperty({ example: 'İstanbul' })
  @IsString()
  city: string;

  @ApiPropertyOptional({ example: 'Kadıköy' })
  @IsOptional()
  @IsString()
  district?: string;

  @ApiPropertyOptional({ example: 95 })
  @IsOptional()
  @IsInt()
  @Min(1)
  areaM2?: number;

  @ApiPropertyOptional({ example: '2+1' })
  @IsOptional()
  @Matches(/^\d{1,2}\+\d$/)
  rooms?: string;
}

export class UpdatePropertyDto extends PartialType(CreatePropertyDto) {
  @ApiPropertyOptional()
  @IsOptional()
  @IsBoolean()
  archived?: boolean;
}
