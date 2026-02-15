import type {
  Audience,
  GenerateClientResponseResult,
  Tone,
} from "@/lib/incident-bridge-types"
import { azureAiProvider } from "@/lib/ai/azure-provider"
import { mockAiProvider } from "@/lib/ai/mock-provider"

export type GenerateClientResponseInput = {
  log: string
  tone: Tone
  audience: Audience
  systemPrompt?: string
  userPrompt?: string
}

export type ExplainIncidentInput = {
  log: string
  systemPrompt?: string
  userPrompt?: string
}

export interface AiProvider {
  generateClientResponse(
    input: GenerateClientResponseInput
  ): Promise<GenerateClientResponseResult>
  explainIncidentForCsm(input: ExplainIncidentInput): Promise<string>
}

export function getAiProvider(): AiProvider {
  const provider = process.env.INCIDENT_BRIDGE_PROVIDER?.toLowerCase()
  if (provider === "azure") {
    return azureAiProvider
  }

  return mockAiProvider
}
