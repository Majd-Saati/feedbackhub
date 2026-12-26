import { Transform } from 'class-transformer';

/** Runs before validation, so text made only of spaces counts as empty. */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  );
