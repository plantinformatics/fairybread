import { expect, test } from "bun:test"
import { createCancellableStream } from "@/lib/cancellable-stream"

const bytes = (text: string) => new TextEncoder().encode(text)

test("createCancellableStream streams every chunk then closes", async () => {
  const stream = createCancellableStream(async (write) => {
    write(bytes("a"))
    await Promise.resolve()
    write(bytes("b"))
  })
  expect(await new Response(stream).text()).toBe("ab")
})

test("createCancellableStream lets the work finish without errors after the reader cancels", async () => {
  const reachedCancel = Promise.withResolvers<void>()
  const finished = Promise.withResolvers<string>()
  const stream = createCancellableStream(async (write) => {
    try {
      write(bytes("a"))
      await reachedCancel.promise
      write(bytes("b"))
      finished.resolve("ok")
    } catch (error) {
      finished.resolve(String(error))
    }
  })
  const reader = stream.getReader()
  await reader.read()
  await reader.cancel()
  reachedCancel.resolve()
  expect(await finished.promise).toBe("ok")
})
