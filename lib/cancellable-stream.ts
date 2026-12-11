/**
 * A byte stream that tolerates the reader leaving early (e.g. the user closes the tab).
 *
 * Once the reader cancels, `write` does nothing instead of throwing "Controller is already closed",
 * so `run` can finish its work without mistaking the cancellation for a failure.
 */
export function createCancellableStream(
  run: (write: (chunk: Uint8Array) => void) => Promise<void>,
): ReadableStream<Uint8Array> {
  let cancelled = false;

  return new ReadableStream<Uint8Array>({
    async start(controller) {
      await run((chunk) => {
        if (!cancelled) controller.enqueue(chunk);
      });
      if (!cancelled) controller.close();
    },
    cancel() {
      cancelled = true;
    },
  });
}
