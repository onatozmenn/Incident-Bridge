import { AzureOpenAI } from "openai"
import type {
  AiProvider,
  ExplainIncidentInput,
  GenerateClientResponseInput,
} from "@/lib/ai/provider"
import { mockAiProvider } from "@/lib/ai/mock-provider"
import { buildStructuredResultFromMarkdown } from "@/lib/ai/structured-response"
import type { GenerateClientResponseResult } from "@/lib/incident-bridge-types"

const DEFAULT_AZURE_API_VERSION = "2024-10-21"

type AzureConfig = {
  endpoint: string
  apiKey: string
  deployment: string
  apiVersion: string
}

let cachedClient: AzureOpenAI | null = null
let cachedClientKey: string | null = null

function trimValue(value: string | undefined): string {
  return value?.trim() ?? ""
}

export function resolveAzureConfig(): AzureConfig | null {
  const endpoint = trimValue(process.env.NEXT_PUBLIC_AZURE_ENDPOINT)
  const apiKey = trimValue(process.env.AZURE_API_KEY)
  const deployment = trimValue(process.env.AZURE_DEPLOYMENT_NAME)
  const apiVersion =
    trimValue(process.env.AZURE_API_VERSION) || DEFAULT_AZURE_API_VERSION

  if (!endpoint || !apiKey || !deployment) {
    return null
  }

  return {
    endpoint,
    apiKey,
    deployment,
    apiVersion,
  }
}

export function isAzureConfigured(): boolean {
  return resolveAzureConfig() !== null
}

function getClient(config: AzureConfig): AzureOpenAI {
  const cacheKey = `${config.endpoint}|${config.deployment}|${config.apiVersion}|${config.apiKey}`
  if (cachedClient && cachedClientKey === cacheKey) {
    return cachedClient
  }

  cachedClient = new AzureOpenAI({
    endpoint: config.endpoint,
    apiKey: config.apiKey,
    deployment: config.deployment,
    apiVersion: config.apiVersion,
    maxRetries: 2,
    timeout: 30_000,
  })
  cachedClientKey = cacheKey
  return cachedClient
}

function getAssistantText(content: unknown): string {
  if (typeof content === "string") {
    return content
  }

  if (!Array.isArray(content)) {
    return ""
  }

  const textChunks: string[] = []
  for (const part of content) {
    if (
      part &&
      typeof part === "object" &&
      "type" in part &&
      part.type === "text" &&
      "text" in part &&
      typeof part.text === "string"
    ) {
      textChunks.push(part.text)
    }
  }

  return textChunks.join("\n").trim()
}

function fallbackPrompts(input: GenerateClientResponseInput): {
  systemPrompt: string
  userPrompt: string
} {
  return {
    systemPrompt:
      input.systemPrompt ??
      "You are an enterprise CSM communications specialist. Produce only structured markdown output.",
    userPrompt:
      input.userPrompt ??
      [
        "Translate this incident content into client-ready communication.",
        "",
        input.log,
      ].join("\n"),
  }
}

function fallbackExplainPrompts(input: ExplainIncidentInput): {
  systemPrompt: string
  userPrompt: string
} {
  return {
    systemPrompt:
      input.systemPrompt ??
      "Explain a technical incident to a non-technical CSM using one short metaphor and plain language only.",
    userPrompt:
      input.userPrompt ??
      [
        "Explain this sanitized incident in simple terms for an internal CSM audience.",
        "",
        input.log,
      ].join("\n"),
  }
}

export function __resetAzureClientForTests() {
  cachedClient = null
  cachedClientKey = null
}

export const azureAiProvider: AiProvider = {
  async generateClientResponse(
    input: GenerateClientResponseInput
  ): Promise<GenerateClientResponseResult> {
    const config = resolveAzureConfig()
    if (!config) {
      return mockAiProvider.generateClientResponse(input)
    }

    const client = getClient(config)
    const { systemPrompt, userPrompt } = fallbackPrompts(input)

    const completion = await client.chat.completions.create({
      model: config.deployment,
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: userPrompt,
        },
      ],
    })

    const modelOutput = getAssistantText(completion.choices[0]?.message?.content)
    if (!modelOutput) {
      throw new Error("Azure OpenAI returned an empty response.")
    }

    return buildStructuredResultFromMarkdown(modelOutput, {
      log: input.log,
      tone: input.tone,
      audience: input.audience,
    })
  },
  async explainIncidentForCsm(input: ExplainIncidentInput): Promise<string> {
    const config = resolveAzureConfig()
    if (!config) {
      return mockAiProvider.explainIncidentForCsm(input)
    }

    const client = getClient(config)
    const { systemPrompt, userPrompt } = fallbackExplainPrompts(input)

    const completion = await client.chat.completions.create({
      model: config.deployment,
      temperature: 0.2,
      messages: [
        {
          role: "system",
          content: systemPrompt,
        },
        {
          role: "user",
          content: userPrompt,
        },
      ],
    })

    const output = getAssistantText(completion.choices[0]?.message?.content)
    if (!output) {
      throw new Error("Azure OpenAI returned an empty explanation.")
    }

    return output.trim()
  },
}
