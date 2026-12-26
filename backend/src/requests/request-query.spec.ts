import { toOrderBy, toWhere } from './request-query';

describe('toWhere', () => {
  it('adds only the filters that were chosen', () => {
    expect(toWhere({})).toEqual({});
    expect(toWhere({ search: '', categoryId: [] })).toEqual({});
    expect(toWhere({ categoryId: ['a'], statusId: ['b', 'c'] })).toEqual({
      categoryId: { in: ['a'] },
      statusId: { in: ['b', 'c'] },
    });
  });

  it('treats wildcards in the search as normal text', () => {
    const text = { contains: '100\\% \\_ \\\\', mode: 'insensitive' };
    expect(toWhere({ search: '100% _ \\' })).toEqual({
      OR: [{ title: text }, { description: text }],
    });
  });
});

describe('toOrderBy', () => {
  it.each(['NEWEST', 'MOST_VOTED', 'RECENTLY_UPDATED'] as const)(
    'puts pinned requests first and ends with the ID for %s',
    (sort) => {
      const order = toOrderBy(sort);
      expect(order[0]).toEqual({ isPinned: 'desc' });
      expect(order.at(-1)).toEqual({ id: 'desc' });
    },
  );
});
