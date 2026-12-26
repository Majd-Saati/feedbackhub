import { Module } from '@nestjs/common';
import { TaxonomyModule } from '../taxonomy/taxonomy.module';
import { AdminRequestsController } from './admin-requests.controller';
import { TriageService } from './triage.service';

@Module({
  imports: [TaxonomyModule],
  controllers: [AdminRequestsController],
  providers: [TriageService],
})
export class RequestsModule {}
