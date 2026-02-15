import type { AiProvider, ExplainIncidentInput } from "@/lib/ai/provider"
import type { GenerateClientResponseResult } from "@/lib/incident-bridge-types"
import { buildStructuredResultFromMarkdown } from "@/lib/ai/structured-response"

export const mockAiProvider: AiProvider = {
  async generateClientResponse({
    log,
    tone,
    audience,
  }): Promise<GenerateClientResponseResult> {
    const firstSignal =
      log
        .split("\n")
        .map((line) => line.trim())
        .find(Boolean)
        ?.slice(0, 140) ?? "No additional incident signal was provided."

    await new Promise((resolve) => setTimeout(resolve, 2000))

    const mockMarkdown = [
      "**Subject Line:** Incident Status Update",
      "",
      "**Executive Summary:** We are actively managing this incident and will continue sharing clear progress updates until full recovery is confirmed.",
      "",
      "**Technical Context:**",
      "- The reported incident signal has been identified and is under active investigation.",
      "- Customer-facing communication was generated from sanitized technical input only.",
      `- Current log indicator: ${firstSignal}`,
      "",
      "**Next Steps/ETA:**",
      "- Engineering mitigation remains in progress with dedicated ownership.",
      "- A follow-up update will be shared within the next reporting interval based on incident criticality.",
    ].join("\n")

    return buildStructuredResultFromMarkdown(mockMarkdown, {
      log,
      tone,
      audience,
    })
  },
  async explainIncidentForCsm({
    log,
  }: ExplainIncidentInput): Promise<string> {
    await new Promise((resolve) => setTimeout(resolve, 800))

    const normalizedLines = log
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
    const primarySignal = normalizedLines[0] ?? "the service path reported errors"

    let metaphor =
      "Think of this like a busy highway where one critical lane suddenly slows down and traffic backs up behind it."
    if (/deadlock|lock/i.test(log)) {
      metaphor =
        "Think of this like two cars meeting on a narrow bridge and neither can move first, so traffic freezes."
    } else if (/timeout|latency/i.test(log)) {
      metaphor =
        "Think of this like a delivery truck stuck at a red light too long, causing everything behind it to run late."
    } else if (/auth|token|permission|unauthorized/i.test(log)) {
      metaphor =
        "Think of this like a building security desk with a broken guest list, so valid visitors are delayed at entry."
    }

    return [
      metaphor,
      `In this incident, ${primarySignal.toLowerCase()} and that interruption affected normal customer workflows.`,
      "Customers noticed impact because requests took longer than expected or could not complete during the disruption window.",
      "The engineering team is actively restoring smooth flow and we should keep customers updated with clear timing checkpoints.",
    ].join(" ")
  },
}
