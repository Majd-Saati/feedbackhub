import { convertToParamMap } from '@angular/router';

import { startupData } from '../../../testing/startup-data';
import { parseListQuery, toDefaultListQuery, toListParams } from './request-list-query';

describe('request list query', () => {
  const parse = (params: Record<string, string>) =>
    parseListQuery(convertToParamMap(params), startupData.taxonomy);

  it('reads the same query it writes', () => {
    const query = {
      search: 'csv',
      categoryId: 'category-2',
      statusId: 'status-1',
      sort: 'RECENTLY_UPDATED' as const,
      page: 3,
      pageSize: 50,
    };
    const params = toListParams(query);
    expect(parse({ ...params, page: '3', size: String(params['size']) })).toEqual(query);
  });

  it('ignores anything invalid in the address', () => {
    expect(
      parse({ search: '  ', category: 'x', status: 'x', sort: 'toString', page: '-2' }),
    ).toEqual({
      search: undefined,
      categoryId: undefined,
      statusId: undefined,
      sort: 'NEWEST',
      page: 1,
      pageSize: 20,
    });
    expect(parse({ page: '1.5' }).page).toBe(1);
    expect(parse({ page: '99999' }).page).toBe(1);
    expect(parse({ size: '7' }).pageSize).toBe(20);
    expect(parse({ search: 'a'.repeat(200) }).search).toHaveLength(100);
  });

  it('starts from the saved preferences', () => {
    expect(toListParams(toDefaultListQuery(startupData.preferences))).toEqual({
      category: 'category-1',
      sort: 'MOST_VOTED',
    });
  });
});
