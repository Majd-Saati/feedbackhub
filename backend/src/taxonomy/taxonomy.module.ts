import { Module } from '@nestjs/common';
import { CategoriesController } from './categories.controller';
import { CategoriesService } from './categories.service';
import { StatusesController } from './statuses.controller';
import { StatusesService } from './statuses.service';
import { TaxonomyService } from './taxonomy.service';

@Module({
  controllers: [CategoriesController, StatusesController],
  providers: [CategoriesService, StatusesService, TaxonomyService],
  exports: [TaxonomyService, CategoriesService, StatusesService],
})
export class TaxonomyModule {}
