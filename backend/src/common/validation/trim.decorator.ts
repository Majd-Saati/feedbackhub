import { Transform } from 'class-transformer';

// PostgreSQL cannot store this character, and nobody types it on purpose.
const NULL_CHARACTER = /\0/g;

/** Runs before validation, so text made only of spaces counts as empty. */
export const Trim = () =>
  Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value.replace(NULL_CHARACTER, '').trim()
      : value,
  );
