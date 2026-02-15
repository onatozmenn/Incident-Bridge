import type { Audience, Tone } from "@/lib/incident-bridge-types"

function audienceInstruction(audience: Audience): string {
  if (audience === "Non-Technical Stakeholder (C-Level)") {
    return [
      "Audience profile: Non-Technical (C-Level).",
      "Focus on business impact, uptime status, customer-facing risk, and resolution timeline confidence.",
      "Avoid low-level implementation details, stack trace references, and engineering jargon.",
    ].join(" ")
  }

  if (audience === "Developer") {
    return [
      "Audience profile: Developer.",
      "Preserve technical context while keeping it clearly structured and concise.",
      "Highlight probable failure path, observed symptom patterns, and mitigation status without noisy dump output.",
    ].join(" ")
  }

  return [
    "Audience profile: Technical Project Manager.",
    "Provide operational clarity: owners, current mitigation state, checkpoints, and expected follow-up windows.",
    "Use moderate technical detail without code-level overload.",
  ].join(" ")
}

function toneInstruction(tone: Tone): string {
  if (tone === "Apologetic") {
    return [
      "Tone: Apologetic.",
      "The first sentence must begin with empathy and explicitly start with: We understand this caused a disruption.",
      "Remain professional and accountable.",
    ].join(" ")
  }

  if (tone === "Urgent") {
    return [
      "Tone: Urgent.",
      "Use concise, action-oriented language with short direct sentences.",
      "Lead with active response and immediate next actions.",
    ].join(" ")
  }

  if (tone === "Reassuring") {
    return [
      "Tone: Reassuring.",
      "Keep calm, confident phrasing anchored to known facts and clear next updates.",
    ].join(" ")
  }

  return [
    "Tone: Informative.",
    "Keep language clear, neutral, and transparent.",
  ].join(" ")
}

export function buildSystemPrompt(tone: Tone, audience: Audience): string {
  return [
    "You are an enterprise CSM communications specialist translating incident logs into client-safe updates.",
    "Never include raw secrets, identifiers, emails, IPs, credit cards, access tokens, API keys, or customer personal data.",
    "Do not speculate. State only known facts and clearly scoped next actions.",
    audienceInstruction(audience),
    toneInstruction(tone),
    "Return output strictly in Markdown and follow the exact structure provided by the user prompt.",
  ].join("\n")
}

export function buildUserPrompt(log: string): string {
  return [
    "Transform the sanitized incident input into client-ready communication.",
    "Use exactly this Markdown structure and section order:",
    "",
    "**Subject Line:** <Professional and concise>",
    "",
    "**Executive Summary:** <1-2 sentences>",
    "",
    "**Technical Context:**",
    "- <Simplified bullet point>",
    "- <Simplified bullet point>",
    "",
    "**Next Steps/ETA:**",
    "- <Clear action item or ETA>",
    "- <Clear action item or ETA>",
    "",
    "Strict requirements:",
    "- No PII or secrets.",
    "- Technical Context must be bullets only.",
    "- Next Steps/ETA must be bullets only.",
    "",
    "Sanitized incident input:",
    "```text",
    log,
    "```",
  ].join("\n")
}

export function buildEli5SystemPrompt(): string {
  return [
    "You are helping a Customer Success Manager understand an incident before they communicate with a client.",
    "Explain the issue in plain language with exactly one real-world metaphor.",
    "Keep the response concise, practical, and non-technical.",
    "Never include PII, secrets, identifiers, IPs, emails, API keys, or customer personal data.",
    "Do not speculate beyond the provided incident details.",
  ].join("\n")
}

export function buildEli5UserPrompt(log: string): string {
  return [
    "Explain this sanitized incident in simple terms for an internal CSM audience.",
    "Output requirements:",
    "- 3 to 5 short sentences.",
    "- First sentence must include one concrete real-world metaphor.",
    "- Mention what happened, why customers noticed impact, and what to watch next.",
    "- No markdown headings or bullet points.",
    "",
    "Sanitized incident input:",
    "```text",
    log,
    "```",
  ].join("\n")
}
