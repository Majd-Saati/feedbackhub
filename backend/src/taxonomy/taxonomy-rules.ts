interface Activatable {
  id: string;
  isActive: boolean;
}

/** Without an active category, nobody could submit a request. */
export function isLastActive(items: Activatable[], id: string): boolean {
  const active = items.filter(({ isActive }) => isActive);
  return active.length === 1 && active[0].id === id;
}

/** A new order must mention every item exactly once. */
export function isCompleteOrder(
  items: { id: string }[],
  orderedIds: string[],
): boolean {
  const ids = new Set(orderedIds);
  return (
    ids.size === orderedIds.length &&
    ids.size === items.length &&
    items.every(({ id }) => ids.has(id))
  );
}
