"use server"

import { getAiProvider } from "@/lib/ai/provider"
import { buildEli5SystemPrompt, buildEli5UserPrompt } from "@/lib/ai/prompt-builder"
import { scrubSensitiveData } from "@/lib/pii-scrubber"

export async function explainIncidentEli5(log: string): Promise<string> {
  const normalizedLog = log.trim()
  if (!normalizedLog) {
    throw new Error("Raw technical input is required.")
  }

  const provider = getAiProvider()
  const explanation = await provider.explainIncidentForCsm({
    log: normalizedLog,
    systemPrompt: buildEli5SystemPrompt(),
    userPrompt: buildEli5UserPrompt(normalizedLog),
  })

  const scrubbed = scrubSensitiveData(explanation).redactedText.trim()
  if (!scrubbed) {
    throw new Error("Could not generate an explanation at this time.")
  }

  return scrubbed
}
