import { Module } from '@nestjs/common';
import { CommentsModule } from '../comments/comments.module';
import { SettingsModule } from '../settings/settings.module';
import { TaxonomyModule } from '../taxonomy/taxonomy.module';
import { AdminRequestsController } from './admin-requests.controller';
import { UsersModule } from '../users/users.module';
import { OwnRequestsController } from './own-requests.controller';
import { RequestEvents } from './request-events';
import { RequestReaderService } from './request-reader.service';
import { RequestsController } from './requests.controller';
import { RequestsService } from './requests.service';
import { TriageService } from './triage.service';
import { VotesController } from './votes.controller';
import { VotesService } from './votes.service';

@Module({
  imports: [CommentsModule, SettingsModule, TaxonomyModule, UsersModule],
  controllers: [
    RequestsController,
    OwnRequestsController,
    VotesController,
    AdminRequestsController,
  ],
  providers: [
    RequestEvents,
    RequestReaderService,
    RequestsService,
    TriageService,
    VotesService,
  ],
  exports: [RequestEvents, RequestsService, VotesService],
})
export class RequestsModule {}
