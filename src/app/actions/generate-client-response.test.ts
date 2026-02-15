import { beforeEach, describe, expect, it } from "vitest"
import { generateClientResponse } from "@/app/actions/generate-client-response"
import { buildSystemPrompt, buildUserPrompt } from "@/lib/ai/prompt-builder"

describe("generateClientResponse", () => {
  beforeEach(() => {
    process.env.INCIDENT_BRIDGE_PROVIDER = "mock"
  })

  it("returns the enforced markdown structure with all required sections", async () => {
    const result = await generateClientResponse(
      "ERROR TimeoutException in BillingService",
      "Informative",
      "Technical Project Manager"
    )

    expect(result.subject).toBeTruthy()
    expect(result.summary).toBeTruthy()
    expect(result.plainText).toContain("**Subject Line:**")
    expect(result.plainText).toContain("**Executive Summary:**")
    expect(result.plainText).toContain("**Technical Context:**")
    expect(result.plainText).toContain("**Next Steps/ETA:**")
    expect(result.html).toContain("<strong>Subject Line:</strong>")
    expect(result.html).toContain("<ul>")
  })

  it("post-scrubs generated output so PII is not returned raw", async () => {
    const result = await generateClientResponse(
      [
        "ERROR Outage in auth service",
        "owner=eng@contoso.com",
        "client_ip=10.1.2.3",
      ].join("\n"),
      "Informative",
      "Developer"
    )

    expect(result.plainText).not.toContain("eng@contoso.com")
    expect(result.plainText).not.toContain("10.1.2.3")
  })

  it("keeps the mock-mode delay around 2 seconds", async () => {
    const start = Date.now()
    await generateClientResponse(
      "ERROR TimeoutException in BillingService",
      "Informative",
      "Technical Project Manager"
    )
    const elapsed = Date.now() - start

    expect(elapsed).toBeGreaterThanOrEqual(1900)
  })

  it("throws for empty technical input", async () => {
    await expect(
      generateClientResponse("   ", "Urgent", "Developer")
    ).rejects.toThrow("Raw technical input is required.")
  })
})

describe("prompt builders", () => {
  it("builds C-level apologetic system guidance with empathy and business focus", () => {
    const prompt = buildSystemPrompt(
      "Apologetic",
      "Non-Technical Stakeholder (C-Level)"
    )

    expect(prompt).toContain("Non-Technical (C-Level)")
    expect(prompt).toContain("business impact")
    expect(prompt).toContain(
      "first sentence must begin with empathy and explicitly start with: We understand this caused a disruption."
    )
    expect(prompt).toContain("Never include raw secrets")
  })

  it("builds developer urgent system guidance and strict user format", () => {
    const systemPrompt = buildSystemPrompt("Urgent", "Developer")
    const userPrompt = buildUserPrompt("sanitized line 1")

    expect(systemPrompt).toContain("Audience profile: Developer.")
    expect(systemPrompt).toContain("concise, action-oriented language")
    expect(userPrompt).toContain("**Subject Line:**")
    expect(userPrompt).toContain("**Technical Context:**")
    expect(userPrompt).toContain("**Next Steps/ETA:**")
    expect(userPrompt).toContain("No PII or secrets")
  })
})
