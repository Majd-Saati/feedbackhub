import { Module } from '@nestjs/common';
import { TaxonomyModule } from '../taxonomy/taxonomy.module';
import { AdminRequestsController } from './admin-requests.controller';
import { RequestsService } from './requests.service';
import { TriageService } from './triage.service';

@Module({
  imports: [TaxonomyModule],
  controllers: [AdminRequestsController],
  providers: [RequestsService, TriageService],
  exports: [RequestsService],
})
export class RequestsModule {}
