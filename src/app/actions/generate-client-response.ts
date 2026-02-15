"use server"

import { getAiProvider } from "@/lib/ai/provider"
import { buildSystemPrompt, buildUserPrompt } from "@/lib/ai/prompt-builder"
import { buildStructuredResultFromMarkdown } from "@/lib/ai/structured-response"
import type {
  Audience,
  GenerateClientResponseResult,
  Tone,
} from "@/lib/incident-bridge-types"

function fallbackMarkdownFromProvider(
  providerResult: GenerateClientResponseResult
): string {
  return [
    `**Subject Line:** ${providerResult.subject || "Incident Status Update"}`,
    "",
    `**Executive Summary:** ${providerResult.summary || "Incident response is in progress."}`,
    "",
    "**Technical Context:**",
    "- Incident analysis is in progress based on current sanitized telemetry.",
    "",
    "**Next Steps/ETA:**",
    "- The next customer update will be shared on the next reporting checkpoint.",
  ].join("\n")
}

export async function generateClientResponse(
  log: string,
  tone: Tone,
  audience: Audience
): Promise<GenerateClientResponseResult> {
  const normalizedLog = log.trim()
  if (!normalizedLog) {
    throw new Error("Raw technical input is required.")
  }

  const provider = getAiProvider()
  const systemPrompt = buildSystemPrompt(tone, audience)
  const userPrompt = buildUserPrompt(normalizedLog)

  const providerResult = await provider.generateClientResponse({
    log: normalizedLog,
    tone,
    audience,
    systemPrompt,
    userPrompt,
  })

  const markdownSource =
    providerResult.plainText.trim() || fallbackMarkdownFromProvider(providerResult)

  return buildStructuredResultFromMarkdown(markdownSource, {
    log: normalizedLog,
    tone,
    audience,
  })
}
