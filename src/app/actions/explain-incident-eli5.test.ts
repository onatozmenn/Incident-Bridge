import { beforeEach, describe, expect, it, vi } from "vitest"

const explainIncidentForCsmMock = vi.fn()

vi.mock("@/lib/ai/provider", () => ({
  getAiProvider: () => ({
    explainIncidentForCsm: explainIncidentForCsmMock,
  }),
}))

import { explainIncidentEli5 } from "@/app/actions/explain-incident-eli5"

describe("explainIncidentEli5", () => {
  beforeEach(() => {
    explainIncidentForCsmMock.mockReset()
  })

  it("returns a scrubbed explanation for valid input", async () => {
    explainIncidentForCsmMock.mockResolvedValue(
      "Think of this like a traffic jam at one bridge. Contact owner@contoso.com from 10.0.0.4 confirmed mitigation."
    )

    const result = await explainIncidentEli5("ERROR Timeout in downstream service")

    expect(result).toContain("Think of this like")
    expect(result).toContain("[REDACTED_EMAIL]")
    expect(result).toContain("[REDACTED_IP]")
    expect(result).not.toContain("owner@contoso.com")
    expect(result).not.toContain("10.0.0.4")
  })

  it("throws when input is empty", async () => {
    await expect(explainIncidentEli5("   ")).rejects.toThrow(
      "Raw technical input is required."
    )
  })
})
