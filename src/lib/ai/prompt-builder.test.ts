import { describe, expect, it } from "vitest"
import {
  buildEli5SystemPrompt,
  buildEli5UserPrompt,
} from "@/lib/ai/prompt-builder"

describe("eli5 prompt builders", () => {
  it("enforces metaphor and non-technical constraints in system prompt", () => {
    const prompt = buildEli5SystemPrompt()

    expect(prompt).toContain("one real-world metaphor")
    expect(prompt).toContain("concise")
    expect(prompt).toContain("Never include PII")
    expect(prompt).toContain("Do not speculate")
  })

  it("builds eli5 user prompt with clear format guidance", () => {
    const prompt = buildEli5UserPrompt("ERROR timeout in billing")

    expect(prompt).toContain("3 to 5 short sentences")
    expect(prompt).toContain("First sentence must include one concrete real-world metaphor")
    expect(prompt).toContain("No markdown headings or bullet points")
    expect(prompt).toContain("ERROR timeout in billing")
  })
})
