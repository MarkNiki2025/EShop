import {
  catchError,
  defer,
  EMPTY,
  exhaustMap,
  type Observable,
  ReplaySubject,
  share,
  takeUntil,
  timer,
} from "rxjs";

interface RepeatOptions<Data> {
  load: () => Promise<Data>;
  intervalMs: number;
  until: Observable<void>;
  onError: (error: unknown) => void;
}

export function repeatWhileWatched<Data>({
  load,
  intervalMs,
  until,
  onError,
}: RepeatOptions<Data>): Observable<Data> {
  const loadOrSkip = (): Observable<Data> =>
    defer(load).pipe(
      catchError((error: unknown) => {
        onError(error);
        return EMPTY;
      }),
    );

  return timer(0, intervalMs).pipe(
    exhaustMap(loadOrSkip),
    takeUntil(until),
    share({ connector: () => new ReplaySubject(1) }),
  );
}
