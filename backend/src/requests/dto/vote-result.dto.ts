import { ApiProperty } from '@nestjs/swagger';

export class VoteResultDto {
  @ApiProperty()
  voteCount!: number;

  @ApiProperty()
  hasVoted!: boolean;
}
