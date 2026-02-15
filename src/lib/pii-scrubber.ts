import type { PiiType, ScrubMatch, ScrubResult } from "@/lib/incident-bridge-types"
import { PII_PLACEHOLDERS } from "@/lib/incident-bridge-types"

type MatchCandidate = Omit<ScrubMatch, "placeholder"> & {
  placeholder: string
}

const IPV4_REGEX =
  /\b(?:(?:25[0-5]|2[0-4]\d|1?\d{1,2})\.){3}(?:25[0-5]|2[0-4]\d|1?\d{1,2})\b/g
const IPV6_REGEX =
  /\b(?:(?:[A-F0-9]{1,4}:){7}[A-F0-9]{1,4}|(?:[A-F0-9]{1,4}:){1,7}:|(?:[A-F0-9]{1,4}:){1,6}:[A-F0-9]{1,4}|(?:[A-F0-9]{1,4}:){1,5}(?::[A-F0-9]{1,4}){1,2}|(?:[A-F0-9]{1,4}:){1,4}(?::[A-F0-9]{1,4}){1,3}|(?:[A-F0-9]{1,4}:){1,3}(?::[A-F0-9]{1,4}){1,4}|(?:[A-F0-9]{1,4}:){1,2}(?::[A-F0-9]{1,4}){1,5}|[A-F0-9]{1,4}:(?::[A-F0-9]{1,4}){1,6}|:(?::[A-F0-9]{1,4}){1,7}|::)\b/gi
const EMAIL_REGEX = /\b[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}\b/gi
const CREDIT_CARD_REGEX = /\b(?:\d[ -]*){13,19}\b/g
const OPENAI_KEY_REGEX = /\bsk-[A-Za-z0-9_-]{16,}\b/g
const ASSIGNED_SECRET_REGEX =
  /\b(?:api[_-]?key|access[_-]?token|refresh[_-]?token|token|secret)\b\s*[:=]\s*["']?([A-Za-z0-9._-]{16,})["']?/gi
const BEARER_TOKEN_REGEX = /\bbearer\s+([A-Za-z0-9._-]{20,})\b/gi

function luhnCheck(value: string): boolean {
  let sum = 0
  let shouldDouble = false

  for (let index = value.length - 1; index >= 0; index -= 1) {
    let digit = Number.parseInt(value[index], 10)
    if (Number.isNaN(digit)) {
      return false
    }

    if (shouldDouble) {
      digit *= 2
      if (digit > 9) {
        digit -= 9
      }
    }

    sum += digit
    shouldDouble = !shouldDouble
  }

  return sum % 10 === 0
}

function collectFullMatch(
  input: string,
  regex: RegExp,
  type: PiiType
): MatchCandidate[] {
  const matches: MatchCandidate[] = []
  regex.lastIndex = 0

  for (const match of input.matchAll(regex)) {
    const value = match[0]
    const start = match.index ?? -1
    if (!value || start < 0) {
      continue
    }

    matches.push({
      type,
      value,
      start,
      end: start + value.length,
      placeholder: PII_PLACEHOLDERS[type],
    })
  }

  return matches
}

function collectCaptureMatch(
  input: string,
  regex: RegExp,
  captureIndex: number,
  type: PiiType
): MatchCandidate[] {
  const matches: MatchCandidate[] = []
  regex.lastIndex = 0

  for (const match of input.matchAll(regex)) {
    const fullMatch = match[0]
    const capturedValue = match[captureIndex]
    const matchIndex = match.index ?? -1

    if (!fullMatch || !capturedValue || matchIndex < 0) {
      continue
    }

    const capturedOffset = fullMatch.indexOf(capturedValue)
    if (capturedOffset < 0) {
      continue
    }

    const start = matchIndex + capturedOffset
    matches.push({
      type,
      value: capturedValue,
      start,
      end: start + capturedValue.length,
      placeholder: PII_PLACEHOLDERS[type],
    })
  }

  return matches
}

function collectCreditCardMatches(input: string): MatchCandidate[] {
  const matches: MatchCandidate[] = []
  CREDIT_CARD_REGEX.lastIndex = 0

  for (const match of input.matchAll(CREDIT_CARD_REGEX)) {
    const value = match[0]
    const start = match.index ?? -1
    if (!value || start < 0) {
      continue
    }

    const normalized = value.replace(/[ -]/g, "")
    if (normalized.length < 13 || normalized.length > 19) {
      continue
    }

    if (!luhnCheck(normalized)) {
      continue
    }

    matches.push({
      type: "credit_card",
      value,
      start,
      end: start + value.length,
      placeholder: PII_PLACEHOLDERS.credit_card,
    })
  }

  return matches
}

function removeOverlaps(matches: MatchCandidate[]): ScrubMatch[] {
  const uniqueByRange = new Map<string, MatchCandidate>()
  for (const match of matches) {
    const key = `${match.start}:${match.end}:${match.type}`
    if (!uniqueByRange.has(key)) {
      uniqueByRange.set(key, match)
    }
  }

  const sorted = [...uniqueByRange.values()].sort((left, right) => {
    if (left.start !== right.start) {
      return left.start - right.start
    }

    return right.end - left.end
  })

  const nonOverlapping: ScrubMatch[] = []
  let lastEnd = -1
  for (const match of sorted) {
    if (match.start < lastEnd) {
      continue
    }

    nonOverlapping.push(match)
    lastEnd = match.end
  }

  return nonOverlapping
}

function applyRedactions(input: string, matches: ScrubMatch[]): string {
  if (matches.length === 0) {
    return input
  }

  let output = ""
  let cursor = 0

  for (const match of matches) {
    output += input.slice(cursor, match.start)
    output += match.placeholder
    cursor = match.end
  }

  output += input.slice(cursor)
  return output
}

function buildCounts(matches: ScrubMatch[]): Record<PiiType, number> {
  const counts: Record<PiiType, number> = {
    ip: 0,
    email: 0,
    credit_card: 0,
    api_key: 0,
  }

  for (const match of matches) {
    counts[match.type] += 1
  }

  return counts
}

export function scrubSensitiveData(input: string): ScrubResult {
  if (!input) {
    return {
      redactedText: "",
      matches: [],
      counts: {
        ip: 0,
        email: 0,
        credit_card: 0,
        api_key: 0,
      },
      hasSensitiveData: false,
    }
  }

  const candidates: MatchCandidate[] = [
    ...collectFullMatch(input, IPV4_REGEX, "ip"),
    ...collectFullMatch(input, IPV6_REGEX, "ip"),
    ...collectFullMatch(input, EMAIL_REGEX, "email"),
    ...collectCreditCardMatches(input),
    ...collectFullMatch(input, OPENAI_KEY_REGEX, "api_key"),
    ...collectCaptureMatch(input, ASSIGNED_SECRET_REGEX, 1, "api_key"),
    ...collectCaptureMatch(input, BEARER_TOKEN_REGEX, 1, "api_key"),
  ]

  const matches = removeOverlaps(candidates)
  const counts = buildCounts(matches)

  return {
    redactedText: applyRedactions(input, matches),
    matches,
    counts,
    hasSensitiveData: matches.length > 0,
  }
}
