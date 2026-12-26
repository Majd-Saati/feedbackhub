import {
  Injectable,
  Logger,
  ServiceUnavailableException,
} from '@nestjs/common';
import { describeError } from '../common/errors/describe-error';
import { PrismaService } from '../database/prisma.service';

@Injectable()
export class HealthService {
  private readonly logger = new Logger(HealthService.name);

  constructor(private readonly prisma: PrismaService) {}

  async assertDatabaseIsReachable(): Promise<void> {
    try {
      await this.prisma.$queryRaw`SELECT 1`;
    } catch (error) {
      this.logger.warn(`Database is not reachable: ${describeError(error)}`);
      throw new ServiceUnavailableException('The database is not reachable.');
    }
  }
}
