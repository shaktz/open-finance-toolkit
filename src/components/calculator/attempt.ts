export type Outcome<T> = { result: T; error: null } | { result: null; error: string | null };

/** Runs a calculation. Expected limits become a message; real defects still reach the error screen. */
export function attempt<V, T>(values: V | null, calculate: (values: V) => T): Outcome<T> {
  if (values === null) return { result: null, error: null };
  try {
    return { result: calculate(values), error: null };
  } catch (error) {
    if (error instanceof RangeError) return { result: null, error: error.message };
    throw error;
  }
}
