const SUBJECT_REGEX = /^\*\*Subject Line:\*\*\s*(.+)$/im
const MARKDOWN_BOLD_REGEX = /\*\*(.*?)\*\*/g
const HEADING_LINE_REGEX = /^\*\*[^*]+:\*\*\s*.*$/

export function extractSubjectFromMarkdown(markdown: string): string | null {
  const match = markdown.match(SUBJECT_REGEX)
  const subject = match?.[1]?.trim()
  if (!subject) {
    return null
  }

  return subject
}

function stripMarkdownBolding(value: string): string {
  return value.replaceAll(MARKDOWN_BOLD_REGEX, "$1")
}

function normalizeLineBreaks(value: string): string {
  return value.replaceAll("\r\n", "\n")
}

function collectSectionLines(markdown: string, heading: string): string[] {
  const lines = normalizeLineBreaks(markdown).split("\n")
  const headingRegex = new RegExp(
    `^\\*\\*${heading.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}:\\*\\*\\s*(.*)$`,
    "i"
  )

  const collected: string[] = []
  let inSection = false

  for (const rawLine of lines) {
    const line = rawLine.trim()
    if (!inSection) {
      const match = line.match(headingRegex)
      if (match) {
        inSection = true
        const trailing = match[1]?.trim()
        if (trailing) {
          collected.push(trailing)
        }
      }
      continue
    }

    if (HEADING_LINE_REGEX.test(line)) {
      break
    }

    if (!line) {
      continue
    }

    collected.push(line)
  }

  return collected
}

function normalizeBullets(lines: string[]): string[] {
  return lines
    .map((line) => line.replace(/^[-*]\s+/, "").trim())
    .filter(Boolean)
}

function formatSection(title: string, content: string): string {
  return `${title}\n${"-".repeat(title.length)}\n${content.trim()}`
}

export function formatMailtoBody(markdownBody: string): string {
  const summaryLines = collectSectionLines(markdownBody, "Executive Summary")
  const technicalLines = normalizeBullets(
    collectSectionLines(markdownBody, "Technical Context")
  )
  const nextStepsLines = normalizeBullets(
    collectSectionLines(markdownBody, "Next Steps/ETA")
  )

  const sections: string[] = []

  if (summaryLines.length > 0) {
    sections.push(
      formatSection("EXECUTIVE SUMMARY", stripMarkdownBolding(summaryLines.join(" ")))
    )
  }

  if (technicalLines.length > 0) {
    sections.push(
      formatSection(
        "TECHNICAL CONTEXT",
        stripMarkdownBolding(technicalLines.map((line) => `- ${line}`).join("\n"))
      )
    )
  }

  if (nextStepsLines.length > 0) {
    sections.push(
      formatSection(
        "NEXT STEPS/ETA",
        stripMarkdownBolding(nextStepsLines.map((line) => `- ${line}`).join("\n"))
      )
    )
  }

  if (sections.length === 0) {
    return stripMarkdownBolding(markdownBody)
      .split("\n")
      .filter((line) => !/^Subject Line:\s*/i.test(line.trim()))
      .join("\n")
      .trim()
  }

  return sections.join("\n\n")
}

export function buildOutlookMailtoHref({
  subject,
  body,
}: {
  subject: string
  body: string
}): string {
  const resolvedSubject = subject.trim() || "Incident Update"
  const resolvedBody = formatMailtoBody(body ?? "")
  return `mailto:?subject=${encodeURIComponent(resolvedSubject)}&body=${encodeURIComponent(resolvedBody)}`
}
