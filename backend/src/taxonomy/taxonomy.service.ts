import { Injectable } from '@nestjs/common';
import { CategoriesService } from './categories.service';
import { TaxonomyDto } from './dto/taxonomy.dto';
import { StatusesService } from './statuses.service';

@Injectable()
export class TaxonomyService {
  constructor(
    private readonly categories: CategoriesService,
    private readonly statuses: StatusesService,
  ) {}

  /** Includes retired values, because older requests still use them. */
  async getAll(): Promise<TaxonomyDto> {
    const [categories, statuses] = await Promise.all([
      this.categories.list(),
      this.statuses.list(),
    ]);
    return { categories, statuses };
  }
}
