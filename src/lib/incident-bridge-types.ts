export type Audience =
  | "Non-Technical Stakeholder (C-Level)"
  | "Technical Project Manager"
  | "Developer"

export type Tone = "Apologetic" | "Informative" | "Urgent" | "Reassuring"

export type PiiType = "ip" | "email" | "credit_card" | "api_key"

export type ScrubMatch = {
  type: PiiType
  value: string
  start: number
  end: number
  placeholder: string
}

export type ScrubResult = {
  redactedText: string
  matches: ScrubMatch[]
  counts: Record<PiiType, number>
  hasSensitiveData: boolean
}

export type GenerateClientResponseResult = {
  subject: string
  html: string
  plainText: string
  summary: string
}

export const AUDIENCE_OPTIONS: Audience[] = [
  "Non-Technical Stakeholder (C-Level)",
  "Technical Project Manager",
  "Developer",
]

export const TONE_OPTIONS: Tone[] = [
  "Apologetic",
  "Informative",
  "Urgent",
  "Reassuring",
]

export const PII_PLACEHOLDERS: Record<PiiType, string> = {
  ip: "[REDACTED_IP]",
  email: "[REDACTED_EMAIL]",
  credit_card: "[REDACTED_CREDIT_CARD]",
  api_key: "[REDACTED_API_KEY]",
}

export const PII_LABELS: Record<PiiType, string> = {
  ip: "IP Address",
  email: "Email Address",
  credit_card: "Credit Card",
  api_key: "API Key / Token",
}
