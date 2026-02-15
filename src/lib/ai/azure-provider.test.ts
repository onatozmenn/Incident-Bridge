import { afterEach, beforeEach, describe, expect, it, vi } from "vitest"

const { completionCreateMock, azureConstructorMock } = vi.hoisted(() => {
  const completionCreateMock = vi.fn()
  const azureConstructorMock = vi.fn()

  return { completionCreateMock, azureConstructorMock }
})

vi.mock("openai", () => ({
  AzureOpenAI: class AzureOpenAIMock {
    chat = {
      completions: {
        create: completionCreateMock,
      },
    }

    constructor(...args: unknown[]) {
      azureConstructorMock(...args)
    }
  },
}))

import {
  __resetAzureClientForTests,
  azureAiProvider,
  isAzureConfigured,
} from "@/lib/ai/azure-provider"
import { mockAiProvider } from "@/lib/ai/mock-provider"

const requiredEnv = {
  NEXT_PUBLIC_AZURE_ENDPOINT: "https://example-resource.openai.azure.com",
  AZURE_API_KEY: "test-api-key",
  AZURE_DEPLOYMENT_NAME: "gpt-4o-mini",
  AZURE_API_VERSION: "2024-10-21",
}

function setAzureEnv(enabled: boolean) {
  if (enabled) {
    process.env.NEXT_PUBLIC_AZURE_ENDPOINT = requiredEnv.NEXT_PUBLIC_AZURE_ENDPOINT
    process.env.AZURE_API_KEY = requiredEnv.AZURE_API_KEY
    process.env.AZURE_DEPLOYMENT_NAME = requiredEnv.AZURE_DEPLOYMENT_NAME
    process.env.AZURE_API_VERSION = requiredEnv.AZURE_API_VERSION
    return
  }

  delete process.env.NEXT_PUBLIC_AZURE_ENDPOINT
  delete process.env.AZURE_API_KEY
  delete process.env.AZURE_DEPLOYMENT_NAME
  delete process.env.AZURE_API_VERSION
}

describe("azureAiProvider", () => {
  beforeEach(() => {
    completionCreateMock.mockReset()
    azureConstructorMock.mockClear()
    __resetAzureClientForTests()
    setAzureEnv(false)
  })

  afterEach(() => {
    vi.restoreAllMocks()
    setAzureEnv(false)
  })

  it("falls back to mock provider when Azure env is incomplete", async () => {
    const mockSpy = vi
      .spyOn(mockAiProvider, "generateClientResponse")
      .mockResolvedValue({
        subject: "Mock Subject",
        summary: "Mock Summary",
        plainText: [
          "**Subject Line:** Mock Subject",
          "",
          "**Executive Summary:** Mock Summary",
          "",
          "**Technical Context:**",
          "- Item",
          "",
          "**Next Steps/ETA:**",
          "- Next",
        ].join("\n"),
        html: "<p>mock</p>",
      })

    const result = await azureAiProvider.generateClientResponse({
      log: "ERROR timeout",
      tone: "Informative",
      audience: "Technical Project Manager",
      systemPrompt: "system",
      userPrompt: "user",
    })

    expect(isAzureConfigured()).toBe(false)
    expect(mockSpy).toHaveBeenCalledOnce()
    expect(azureConstructorMock).not.toHaveBeenCalled()
    expect(result.subject).toBe("Mock Subject")
  })

  it("uses Azure OpenAI when env is complete", async () => {
    setAzureEnv(true)
    completionCreateMock.mockResolvedValue({
      choices: [
        {
          message: {
            content: [
              "**Subject Line:** Azure Incident Update",
              "",
              "**Executive Summary:** We understand this caused a disruption. Mitigation is in progress.",
              "",
              "**Technical Context:**",
              "- Error rates increased for a subset of requests.",
              "- Incident monitoring remains active with owners assigned.",
              "",
              "**Next Steps/ETA:**",
              "- Share next update in 30 minutes.",
              "- Confirm stabilization before closure.",
            ].join("\n"),
          },
        },
      ],
    })

    const mockSpy = vi.spyOn(mockAiProvider, "generateClientResponse")
    const result = await azureAiProvider.generateClientResponse({
      log: "ERROR timeout",
      tone: "Urgent",
      audience: "Developer",
      systemPrompt: "system prompt",
      userPrompt: "user prompt",
    })

    expect(isAzureConfigured()).toBe(true)
    expect(azureConstructorMock).toHaveBeenCalledOnce()
    expect(completionCreateMock).toHaveBeenCalledOnce()
    expect(mockSpy).not.toHaveBeenCalled()
    expect(result.subject).toContain("Azure Incident Update")
    expect(result.plainText).toContain("**Next Steps/ETA:**")
  })

  it("does not enforce a fixed 2-second delay when using Azure", async () => {
    setAzureEnv(true)
    completionCreateMock.mockResolvedValue({
      choices: [
        {
          message: {
            content: [
              "**Subject Line:** Azure Incident Update",
              "",
              "**Executive Summary:** This is a priority incident and mitigation is underway.",
              "",
              "**Technical Context:**",
              "- Investigating dependency timeout path.",
              "",
              "**Next Steps/ETA:**",
              "- Next update in 30 minutes.",
            ].join("\n"),
          },
        },
      ],
    })

    const start = Date.now()
    await azureAiProvider.generateClientResponse({
      log: "ERROR timeout",
      tone: "Urgent",
      audience: "Developer",
      systemPrompt: "system prompt",
      userPrompt: "user prompt",
    })
    const elapsed = Date.now() - start

    expect(elapsed).toBeLessThan(1200)
  })

  it("falls back to mock explanation when Azure env is incomplete", async () => {
    const mockExplainSpy = vi
      .spyOn(mockAiProvider, "explainIncidentForCsm")
      .mockResolvedValue("Mock explanation text.")

    const result = await azureAiProvider.explainIncidentForCsm({
      log: "ERROR timeout",
      systemPrompt: "system",
      userPrompt: "user",
    })

    expect(mockExplainSpy).toHaveBeenCalledOnce()
    expect(azureConstructorMock).not.toHaveBeenCalled()
    expect(result).toBe("Mock explanation text.")
  })

  it("uses Azure for explanation when env is complete", async () => {
    setAzureEnv(true)
    completionCreateMock.mockResolvedValue({
      choices: [
        {
          message: {
            content:
              "Think of this like one blocked checkout lane in a busy store while the rest of the line slows down.",
          },
        },
      ],
    })

    const mockExplainSpy = vi.spyOn(mockAiProvider, "explainIncidentForCsm")
    const result = await azureAiProvider.explainIncidentForCsm({
      log: "ERROR timeout",
      systemPrompt: "system prompt",
      userPrompt: "user prompt",
    })

    expect(azureConstructorMock).toHaveBeenCalledOnce()
    expect(completionCreateMock).toHaveBeenCalledOnce()
    expect(mockExplainSpy).not.toHaveBeenCalled()
    expect(result).toContain("Think of this like")
  })
})
