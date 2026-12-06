import { describe, it, expect, vi } from "vitest"
import { chunkContent } from "../chunker.js"
import { createEmbedder, EMBEDDING_DIMENSIONS } from "../embedder.js"
import { logger } from "../../../logger.js"

const { embeddingPipe } = vi.hoisted(() => ({ embeddingPipe: vi.fn() }))
vi.mock("@huggingface/transformers", () => ({
  pipeline: vi.fn().mockResolvedValue(embeddingPipe),
}))

describe("e5 prefixes", () => {
  it("prefixes queries and passages", async () => {
    embeddingPipe.mockImplementation((input: string | string[]) =>
      Promise.resolve({
        data: new Float32Array([input].flat().length * EMBEDDING_DIMENSIONS),
      }),
    )
    const embedder = createEmbedder(logger)
    await embedder.embedText("睡眠", "query")
    await embedder.embedText("本文")
    await embedder.embedBatch(["記録"])

    expect(embeddingPipe.mock.calls.map((call) => call[0])).toEqual([
      "query: 睡眠",
      "passage: 本文",
      ["passage: 記録"],
    ])
  })
})

describe("Japanese chunking", () => {
  it("splits unspaced Japanese into model-sized chunks without losing text", () => {
    const body = "寝不足の翌日は開発の判断が雑になる。".repeat(100)
    const chunks = chunkContent({ noteTitle: "睡眠", bodyContent: body })
    const bodies = chunks.map((chunk) => chunk.text.replace(/^睡眠\n\n/, ""))

    expect(chunks.length).toBeGreaterThan(1)
    expect(Math.max(...bodies.map((text) => text.length))).toBeLessThan(500)
    expect(bodies.join("").replace(/\s/g, "")).toBe(body)
  })
})
