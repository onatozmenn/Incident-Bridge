import { describe, expect, it } from "vitest"
import {
  buildOutlookMailtoHref,
  extractSubjectFromMarkdown,
  formatMailtoBody,
} from "@/lib/mailto"

describe("mailto helpers", () => {
  it("extracts subject from canonical markdown", () => {
    const markdown = [
      "**Subject Line:** Incident Update: Payment Latency",
      "",
      "**Executive Summary:** Summary text.",
    ].join("\n")

    expect(extractSubjectFromMarkdown(markdown)).toBe(
      "Incident Update: Payment Latency"
    )
  })

  it("returns null when markdown subject is missing", () => {
    const markdown = "**Executive Summary:** Summary text."
    expect(extractSubjectFromMarkdown(markdown)).toBeNull()
  })

  it("builds properly encoded mailto href", () => {
    const href = buildOutlookMailtoHref({
      subject: "Incident Update & Next Steps",
      body: "Line 1\nLine 2: 50% recovered",
    })

    expect(href).toBe(
      "mailto:?subject=Incident%20Update%20%26%20Next%20Steps&body=Line%201%0ALine%202%3A%2050%25%20recovered"
    )
  })

  it("formats canonical markdown as professional plain-text sections", () => {
    const body = [
      "**Subject Line:** Incident Update: Payment Service",
      "",
      "**Executive Summary:** We understand this caused a disruption and mitigation is in progress.",
      "",
      "**Technical Context:**",
      "- Timeout spikes observed in payment confirmation path.",
      "- SQL deadlock retries increased beyond threshold.",
      "",
      "**Next Steps/ETA:**",
      "- Continue mitigation and monitor stabilization metrics.",
      "- Share next update in 30 minutes.",
    ].join("\n")

    const formatted = formatMailtoBody(body)

    expect(formatted).toContain("EXECUTIVE SUMMARY")
    expect(formatted).toContain("TECHNICAL CONTEXT")
    expect(formatted).toContain("NEXT STEPS/ETA")
    expect(formatted).not.toContain("Subject Line:")
    expect(formatted).not.toContain("**")
    expect(formatted).toContain("\n\nTECHNICAL CONTEXT\n")
    expect(formatted).toContain("\n\nNEXT STEPS/ETA\n")
  })

  it("encodes formatted plain text in mailto href", () => {
    const href = buildOutlookMailtoHref({
      subject: "Incident Update",
      body: [
        "**Subject Line:** Incident Update: Payment Service",
        "",
        "**Executive Summary:** Service stabilized.",
        "",
        "**Technical Context:**",
        "- Timeout spikes reduced.",
        "",
        "**Next Steps/ETA:**",
        "- Monitor for 30 minutes.",
      ].join("\n"),
    })

    expect(href).toContain("mailto:?subject=Incident%20Update&body=")
    expect(href).not.toContain("%2A%2A")
    expect(href).not.toContain("Subject%20Line")
    expect(href).toContain("EXECUTIVE%20SUMMARY")
  })
})
