export class TimeoutError extends Error {
  readonly name = "TimeoutError";
  constructor(message = "Operation timed out") {
    super(message);
  }
}

export type WithTimeoutOptions = {
  timeoutMs: number;
};

/**
 * Races `promise` against a timeout. Rejects with `TimeoutError` if time elapses first.
 */
export async function withTimeout<T>(promise: Promise<T>, options: WithTimeoutOptions): Promise<T> {
  const { timeoutMs } = options;
  let id: ReturnType<typeof setTimeout>;
  const timeout = new Promise<never>((_, reject) => {
    id = setTimeout(() => {
      reject(new TimeoutError(`Timed out after ${timeoutMs}ms`));
    }, timeoutMs);
  });

  try {
    return await Promise.race([promise, timeout]);
  } finally {
    clearTimeout(id!);
  }
}
