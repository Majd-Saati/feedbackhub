import { ApiProperty } from '@nestjs/swagger';

/** What everyone may see about the person who wrote something. */
export class AuthorDto {
  @ApiProperty({ format: 'uuid' })
  id!: string;

  @ApiProperty({ example: 'Demo User' })
  displayName!: string;

  @ApiProperty({ type: String, nullable: true })
  avatarUrl!: string | null;
}
