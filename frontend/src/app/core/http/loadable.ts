import {
  Observable,
  OperatorFunction,
  catchError,
  map,
  of,
  scan,
  startWith,
  switchMap,
} from 'rxjs';

export interface Loadable<T> {
  value?: T;
  error?: unknown;
  isLoading: boolean;
}

/**
 * Loads again for every value of the source, and cancels the previous request. The old result
 * stays while the new one loads, so the page does not flicker.
 */
export function toLoadable<Q, T>(
  load: (query: Q) => Observable<T>,
  initialValue?: T,
): OperatorFunction<Q, Loadable<T>> {
  return (source) =>
    source.pipe(
      switchMap((query) =>
        load(query).pipe(
          map((value): Loadable<T> => ({ value, isLoading: false })),
          catchError((error: unknown) => of<Loadable<T>>({ error, isLoading: false })),
          startWith<Loadable<T>>({ isLoading: true }),
        ),
      ),
      scan((previous, next) => (next.isLoading ? { ...previous, isLoading: true } : next), {
        value: initialValue,
        isLoading: true,
      } as Loadable<T>),
    );
}
