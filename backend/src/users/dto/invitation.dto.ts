import { ApiProperty } from '@nestjs/swagger';

export class InvitationDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'person@company.com' })
  email!: string;

  @ApiProperty()
  createdAt!: Date;

  @ApiProperty({
    type: Date,
    nullable: true,
    description: 'Empty until the person signs in for the first time.',
  })
  acceptedAt!: Date | null;
}
