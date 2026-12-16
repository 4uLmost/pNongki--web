import { ApiProperty } from '@nestjs/swagger';
import { Matches } from 'class-validator';

const PG_UUID_REGEX =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export class ClaimRewardDto {
  @ApiProperty({ description: 'UUID hadiah yang akan ditukarkan' })
  @Matches(PG_UUID_REGEX, { message: 'ID hadiah harus berupa UUID yang valid.' })
  rewardId!: string;
}
