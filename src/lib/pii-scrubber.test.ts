import { describe, expect, it } from "vitest"
import { scrubSensitiveData } from "@/lib/pii-scrubber"

describe("scrubSensitiveData", () => {
  it("redacts all required PII categories and returns accurate counts", () => {
    const input = [
      "request from 10.0.0.25 failed",
      "contact: engineer@contoso.com",
      "card: 4111 1111 1111 1111",
      "token: sk-test-abcdefghijklmnopqrstuvwxyz",
    ].join("\n")

    const result = scrubSensitiveData(input)

    expect(result.hasSensitiveData).toBe(true)
    expect(result.redactedText).toContain("[REDACTED_IP]")
    expect(result.redactedText).toContain("[REDACTED_EMAIL]")
    expect(result.redactedText).toContain("[REDACTED_CREDIT_CARD]")
    expect(result.redactedText).toContain("[REDACTED_API_KEY]")

    expect(result.counts.ip).toBe(1)
    expect(result.counts.email).toBe(1)
    expect(result.counts.credit_card).toBe(1)
    expect(result.counts.api_key).toBe(1)
  })

  it("avoids false positives for non-sensitive prose", () => {
    const input =
      "Version 1.2.3 shipped today; ping me later. No direct IP, email, or token here."

    const result = scrubSensitiveData(input)

    expect(result.hasSensitiveData).toBe(false)
    expect(result.matches).toHaveLength(0)
    expect(result.redactedText).toBe(input)
  })

  it("does not redact card-like numbers that fail Luhn validation", () => {
    const input = "Potential value: 4111 1111 1111 1112"
    const result = scrubSensitiveData(input)

    expect(result.counts.credit_card).toBe(0)
    expect(result.redactedText).toBe(input)
  })

  it("redacts assignment-style API secrets", () => {
    const input = 'api_key = "abcdefghijklmnopqrstuv"'
    const result = scrubSensitiveData(input)

    expect(result.counts.api_key).toBe(1)
    expect(result.redactedText).toContain("[REDACTED_API_KEY]")
  })
})
