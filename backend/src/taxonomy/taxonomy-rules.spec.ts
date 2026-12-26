import { isCompleteOrder, isLastActive } from './taxonomy-rules';

const active = (id: string) => ({ id, isActive: true });
const retired = (id: string) => ({ id, isActive: false });

describe('isLastActive', () => {
  it('is true only for the single active item', () => {
    const items = [active('a'), retired('b')];
    expect(isLastActive(items, 'a')).toBe(true);
    expect(isLastActive(items, 'b')).toBe(false);
  });

  it('is false while another item is active', () => {
    expect(isLastActive([active('a'), active('b')], 'a')).toBe(false);
  });
});

describe('isCompleteOrder', () => {
  const items = [{ id: 'a' }, { id: 'b' }];

  it.each([
    [['b', 'a'], true],
    [['a'], false],
    [['a', 'b', 'c'], false],
    [['a', 'c'], false],
    [['a', 'a'], false],
  ])('checks %j', (order, expected) => {
    expect(isCompleteOrder(items, order)).toBe(expected);
  });
});
