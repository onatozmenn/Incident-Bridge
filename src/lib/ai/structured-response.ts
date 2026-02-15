import type {
  Audience,
  GenerateClientResponseResult,
  Tone,
} from "@/lib/incident-bridge-types"
import { scrubSensitiveData } from "@/lib/pii-scrubber"

type StructuredSections = {
  subjectLine: string
  executiveSummary: string
  technicalContext: string[]
  nextSteps: string[]
}

type ResponseContext = {
  log: string
  tone: Tone
  audience: Audience
}

const headingRegex = /^\*\*[^*]+:\*\*/i
const subjectInlineRegex = /^\*\*Subject Line:\*\*\s*(.+)$/i
const summaryInlineRegex = /^\*\*Executive Summary:\*\*\s*(.+)$/i

const technicalHeadingRegex = /^\*\*Technical Context:\*\*\s*$/i
const nextStepsHeadingRegex = /^\*\*Next Steps\/ETA:\*\*\s*$/i

function normalizeLineBreaks(value: string): string {
  return value.replaceAll("\r\n", "\n")
}

function cleanInlineText(value: string): string {
  return value
    .replaceAll(/\*\*/g, "")
    .replaceAll(/`/g, "")
    .replaceAll(/\s+/g, " ")
    .trim()
}

function cleanBullet(value: string): string {
  return cleanInlineText(value.replace(/^[-*]\s+/, ""))
}

function escapeHtml(value: string): string {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;")
}

function takeSignalLines(log: string, limit: number): string[] {
  const lines = normalizeLineBreaks(log)
    .split("\n")
    .map((line) => cleanInlineText(line))
    .filter(Boolean)
  if (lines.length === 0) {
    return []
  }

  const priority = lines.filter((line) =>
    /error|exception|timeout|failed|failure|critical|degraded|latency/i.test(
      line
    )
  )
  const chosen = priority.length > 0 ? priority : lines
  return chosen.slice(0, limit).map((line) => line.slice(0, 160))
}

function subjectForTone(tone: Tone): string {
  if (tone === "Urgent") {
    return "Incident Update: Active Mitigation Underway"
  }

  if (tone === "Apologetic") {
    return "Incident Update and Service Impact Acknowledgement"
  }

  if (tone === "Reassuring") {
    return "Incident Update: Stabilization in Progress"
  }

  return "Incident Status Update"
}

function summaryForContext(tone: Tone, audience: Audience): string {
  const openerByTone: Record<Tone, string> = {
    Apologetic:
      "We understand this caused a disruption and we are sorry for the impact.",
    Informative:
      "We are sharing a clear status update on the incident and mitigation work.",
    Urgent:
      "This is a priority incident and active mitigation is underway now.",
    Reassuring:
      "The incident is under active management and service stabilization is in progress.",
  }

  const audienceClause: Record<Audience, string> = {
    "Non-Technical Stakeholder (C-Level)":
      "Current focus is business impact containment, service uptime recovery, and a reliable ETA for full restoration.",
    "Technical Project Manager":
      "Current focus is execution visibility, owner-aligned actions, and time-bound checkpoints to recovery.",
    Developer:
      "Current focus is isolating the technical failure path, validating mitigation, and confirming recovery criteria.",
  }

  return `${openerByTone[tone]} ${audienceClause[audience]}`
}

function nextStepsForAudience(audience: Audience): string[] {
  if (audience === "Non-Technical Stakeholder (C-Level)") {
    return [
      "Incident command remains active until service health is fully stabilized.",
      "Next executive update will be shared within 60 minutes with confirmed uptime status and ETA confidence.",
    ]
  }

  if (audience === "Technical Project Manager") {
    return [
      "Assigned owners are executing mitigation tasks against a tracked recovery checklist.",
      "Next status checkpoint will be shared within 45 minutes with progress by workstream and ETA updates.",
    ]
  }

  return [
    "Engineering is validating the mitigation against reproducible failure conditions before broad rollout.",
    "Next technical update will be shared within 30 minutes with validation outcome and rollout decision.",
  ]
}

function buildFallbackTechnicalContext(log: string): string[] {
  const signals = takeSignalLines(log, 3)
  const defaults = [
    "Incident telemetry indicates an active fault condition affecting reliability.",
    "Potentially sensitive identifiers have been redacted before communication generation.",
  ]

  if (signals.length === 0) {
    return defaults
  }

  const mapped = signals.map((line) => `Observed signal: ${line}`)
  return [...mapped, defaults[1]]
}

export function buildFallbackSections(context: ResponseContext): StructuredSections {
  return {
    subjectLine: subjectForTone(context.tone),
    executiveSummary: summaryForContext(context.tone, context.audience),
    technicalContext: buildFallbackTechnicalContext(context.log),
    nextSteps: nextStepsForAudience(context.audience),
  }
}

function extractInlineValue(markdown: string, regex: RegExp): string | null {
  const lines = normalizeLineBreaks(markdown).split("\n")
  for (const line of lines) {
    const match = line.trim().match(regex)
    if (match && match[1]) {
      return cleanInlineText(match[1])
    }
  }

  return null
}

function collectSectionBullets(markdown: string, section: "technical" | "next"): string[] {
  const lines = normalizeLineBreaks(markdown).split("\n")
  const heading = section === "technical" ? technicalHeadingRegex : nextStepsHeadingRegex

  let inSection = false
  const bullets: string[] = []

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!line) {
      continue
    }

    if (!inSection) {
      if (heading.test(line)) {
        inSection = true
      }
      continue
    }

    if (headingRegex.test(line)) {
      break
    }

    if (/^[-*]\s+/.test(line)) {
      const cleaned = cleanBullet(line)
      if (cleaned) {
        bullets.push(cleaned)
      }
      continue
    }

    const cleaned = cleanInlineText(line)
    if (cleaned) {
      bullets.push(cleaned)
    }
  }

  return bullets
}

function dedupeAndTrim(items: string[]): string[] {
  const unique = new Set<string>()
  for (const item of items) {
    const cleaned = cleanInlineText(item)
    if (cleaned) {
      unique.add(cleaned)
    }
  }

  return [...unique]
}

function normalizeSections(
  rawMarkdown: string,
  fallback: StructuredSections
): StructuredSections {
  const normalized = normalizeLineBreaks(rawMarkdown).trim()

  const subjectLine =
    extractInlineValue(normalized, subjectInlineRegex) ?? fallback.subjectLine
  const executiveSummary =
    extractInlineValue(normalized, summaryInlineRegex) ?? fallback.executiveSummary

  const technicalContext = dedupeAndTrim(
    collectSectionBullets(normalized, "technical")
  )
  const nextSteps = dedupeAndTrim(collectSectionBullets(normalized, "next"))

  return {
    subjectLine: subjectLine || fallback.subjectLine,
    executiveSummary: executiveSummary || fallback.executiveSummary,
    technicalContext:
      technicalContext.length > 0 ? technicalContext : fallback.technicalContext,
    nextSteps: nextSteps.length > 0 ? nextSteps : fallback.nextSteps,
  }
}

function sectionsToMarkdown(sections: StructuredSections): string {
  const technicalBullets = sections.technicalContext.map(
    (item) => `- ${cleanInlineText(item)}`
  )
  const nextStepBullets = sections.nextSteps.map(
    (item) => `- ${cleanInlineText(item)}`
  )

  return [
    `**Subject Line:** ${cleanInlineText(sections.subjectLine)}`,
    "",
    `**Executive Summary:** ${cleanInlineText(sections.executiveSummary)}`,
    "",
    "**Technical Context:**",
    ...technicalBullets,
    "",
    "**Next Steps/ETA:**",
    ...nextStepBullets,
  ].join("\n")
}

function sectionsToHtml(sections: StructuredSections): string {
  const technicalItems = sections.technicalContext
    .map((item) => `<li>${escapeHtml(cleanInlineText(item))}</li>`)
    .join("")
  const nextStepItems = sections.nextSteps
    .map((item) => `<li>${escapeHtml(cleanInlineText(item))}</li>`)
    .join("")

  return [
    `<p><strong>Subject Line:</strong> ${escapeHtml(
      cleanInlineText(sections.subjectLine)
    )}</p>`,
    `<p><strong>Executive Summary:</strong> ${escapeHtml(
      cleanInlineText(sections.executiveSummary)
    )}</p>`,
    "<p><strong>Technical Context:</strong></p>",
    `<ul>${technicalItems}</ul>`,
    "<p><strong>Next Steps/ETA:</strong></p>",
    `<ul>${nextStepItems}</ul>`,
  ].join("")
}

export function buildStructuredResultFromMarkdown(
  rawMarkdown: string,
  context: ResponseContext
): GenerateClientResponseResult {
  const fallback = buildFallbackSections(context)
  const firstPass = normalizeSections(rawMarkdown, fallback)
  const canonicalMarkdown = sectionsToMarkdown(firstPass)

  const scrubbedMarkdown = scrubSensitiveData(canonicalMarkdown).redactedText
  const finalSections = normalizeSections(scrubbedMarkdown, firstPass)
  const finalMarkdown = sectionsToMarkdown(finalSections)

  return {
    subject: finalSections.subjectLine,
    summary: finalSections.executiveSummary,
    plainText: finalMarkdown,
    html: sectionsToHtml(finalSections),
  }
}
