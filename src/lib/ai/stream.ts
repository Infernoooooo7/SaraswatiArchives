/**
 * `streamText` reports provider failures (missing credentials or credits, an
 * unavailable model, a network error) to its `onError` callback and then just
 * ends the text stream. Answering with that stream straight away would send
 * an empty "successful" response.
 *
 * This waits until the model has produced some text before committing to a
 * streamed response. It resolves to a stream that replays what was read and
 * continues with the rest, or to `null` if the stream ended or failed first,
 * so the route can return a clear error instead.
 */
export async function whenTextStarts(
  stream: ReadableStream<string>,
): Promise<ReadableStream<string> | null> {
  const reader = stream.getReader();
  let head = "";
  try {
    while (!head.trim()) {
      const { value, done } = await reader.read();
      if (done) return null;
      head += value ?? "";
    }
  } catch {
    return null;
  }

  return new ReadableStream<string>({
    start(controller) {
      controller.enqueue(head);
    },
    async pull(controller) {
      try {
        const { value, done } = await reader.read();
        if (done) controller.close();
        else controller.enqueue(value);
      } catch (error) {
        controller.error(error);
      }
    },
    cancel(reason) {
      return reader.cancel(reason);
    },
  });
}
