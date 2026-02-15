"use client"

import { useEffect, useMemo, useRef, useState } from "react"
import { AlertTriangle, ArrowRightLeft, Loader2, Sparkles } from "lucide-react"
import { toast } from "sonner"
import { explainIncidentEli5 } from "@/app/actions/explain-incident-eli5"
import { generateClientResponse } from "@/app/actions/generate-client-response"
import { ClientResponseEditor } from "@/components/incident-bridge/client-response-editor"
import { Eli5ExplanationDialog } from "@/components/incident-bridge/eli5-explanation-dialog"
import { ProcessConfirmDialog } from "@/components/incident-bridge/process-confirm-dialog"
import { RawLogEditor } from "@/components/incident-bridge/raw-log-editor"
import { SecurityStatusBadge } from "@/components/incident-bridge/security-status-badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import type {
  Audience,
  GenerateClientResponseResult,
  Tone,
} from "@/lib/incident-bridge-types"
import {
  AUDIENCE_OPTIONS,
  TONE_OPTIONS,
} from "@/lib/incident-bridge-types"
import { scrubSensitiveData } from "@/lib/pii-scrubber"

const sampleInput = `2026-02-15T11:18:17Z ERROR PaymentService: Gateway timeout after 30000ms
TraceId=8f52f94f-a31d-4d42-b92b-c2dff0f4384b
UserEmail=jane.doe@enterprise-example.com
client_ip=172.16.12.48
Authorization: Bearer sk-prod-MOCKTOKEN1234567890ABCDEF
StackTrace: System.TimeoutException: Request timed out while waiting for downstream dependency`

const initialOutput =
  "<p>Processed communication will appear here. Update audience/tone and click Process &amp; Translate.</p>"

const initialResponse: GenerateClientResponseResult = {
  subject: "Incident Status Update",
  summary: "No incident summary generated yet.",
  plainText: "",
  html: initialOutput,
}

function createProcessingErrorMessage(error: unknown): string {
  if (error instanceof Error && error.message.trim().length > 0) {
    return error.message
  }

  return "We could not process the input. Please retry."
}

export function IncidentBridgeDashboard() {
  const [rawInput, setRawInput] = useState(sampleInput)
  const [tone, setTone] = useState<Tone>("Informative")
  const [audience, setAudience] = useState<Audience>(
    "Technical Project Manager"
  )
  const [generatedResponse, setGeneratedResponse] =
    useState<GenerateClientResponseResult>(initialResponse)
  const [generatedHtml, setGeneratedHtml] = useState(initialOutput)
  const [isProcessing, setIsProcessing] = useState(false)
  const [isExplaining, setIsExplaining] = useState(false)
  const [isConfirmOpen, setIsConfirmOpen] = useState(false)
  const [isEli5Open, setIsEli5Open] = useState(false)
  const [eli5Explanation, setEli5Explanation] = useState("")
  const [errorMessage, setErrorMessage] = useState<string | null>(null)
  const previousSensitiveState = useRef<boolean | null>(null)

  const scrubResult = useMemo(() => scrubSensitiveData(rawInput), [rawInput])

  useEffect(() => {
    if (previousSensitiveState.current === null) {
      previousSensitiveState.current = scrubResult.hasSensitiveData
      return
    }

    if (!previousSensitiveState.current && scrubResult.hasSensitiveData) {
      toast.warning("Sensitive data removed from input.")
    }

    previousSensitiveState.current = scrubResult.hasSensitiveData
  }, [scrubResult.hasSensitiveData])

  async function runGeneration() {
    const logToProcess = scrubResult.redactedText.trim()
    if (!logToProcess) {
      setErrorMessage("Please provide technical input before processing.")
      return
    }

    setErrorMessage(null)
    setIsProcessing(true)

    try {
      const result: GenerateClientResponseResult = await generateClientResponse(
        logToProcess,
        tone,
        audience
      )
      setGeneratedResponse(result)
      setGeneratedHtml(result.html)
      toast.success("Response generated successfully.")
    } catch (error) {
      const message = createProcessingErrorMessage(error)
      setErrorMessage(message)
      toast.error(message)
    } finally {
      setIsProcessing(false)
      setIsConfirmOpen(false)
    }
  }

  async function handleExplainClick() {
    const logToProcess = scrubResult.redactedText.trim()
    if (!logToProcess) {
      const message = "Please provide technical input before requesting explanation."
      setErrorMessage(message)
      toast.error(message)
      return
    }

    setErrorMessage(null)
    setIsExplaining(true)

    try {
      const explanation = await explainIncidentEli5(logToProcess)
      setEli5Explanation(explanation)
      setIsEli5Open(true)
    } catch (error) {
      const message = createProcessingErrorMessage(error)
      setErrorMessage(message)
      toast.error(message)
    } finally {
      setIsExplaining(false)
    }
  }

  function handleProcessClick() {
    if (scrubResult.hasSensitiveData) {
      setIsConfirmOpen(true)
      return
    }

    void runGeneration()
  }

  return (
    <div className="min-h-screen bg-[radial-gradient(circle_at_20%_20%,#dbeafe_0%,#f8fafc_40%,#f8fafc_100%)]">
      <main className="mx-auto w-full max-w-[1440px] px-4 py-6 sm:px-6 lg:px-8 lg:py-8">
        <Card className="mb-6 border-slate-200/80 bg-white/90 shadow-sm backdrop-blur">
          <CardHeader className="gap-2">
            <CardTitle className="text-2xl font-semibold text-slate-900">
              Incident Bridge
            </CardTitle>
            <p className="text-sm text-slate-600">
              Convert dense technical incidents into professional, empathetic,
              client-ready communication.
            </p>
          </CardHeader>
          <CardContent className="grid gap-4 md:grid-cols-3">
            <div className="space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Audience
              </p>
              <Select
                value={audience}
                onValueChange={(value) => setAudience(value as Audience)}
              >
                <SelectTrigger className="w-full bg-white">
                  <SelectValue placeholder="Select audience" />
                </SelectTrigger>
                <SelectContent>
                  {AUDIENCE_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Tone
              </p>
              <Select
                value={tone}
                onValueChange={(value) => setTone(value as Tone)}
              >
                <SelectTrigger className="w-full bg-white">
                  <SelectValue placeholder="Select tone" />
                </SelectTrigger>
                <SelectContent>
                  {TONE_OPTIONS.map((option) => (
                    <SelectItem key={option} value={option}>
                      {option}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">
                Security Status
              </p>
              <div className="flex h-9 items-center">
                <SecurityStatusBadge
                  hasSensitiveData={scrubResult.hasSensitiveData}
                />
              </div>
            </div>
          </CardContent>
        </Card>

        {errorMessage ? (
          <div className="mb-4 flex items-center gap-2 rounded-md border border-rose-200 bg-rose-50 px-3 py-2 text-sm text-rose-900">
            <AlertTriangle className="size-4" />
            {errorMessage}
          </div>
        ) : null}

        <section className="space-y-4 lg:grid lg:grid-cols-[1fr_auto_1fr] lg:items-stretch lg:gap-5 lg:space-y-0">
          <RawLogEditor value={rawInput} onChange={setRawInput} />

          <div className="flex flex-col items-stretch justify-center gap-2">
            <Button
              type="button"
              size="lg"
              onClick={handleProcessClick}
              disabled={isProcessing}
              className="w-full rounded-xl px-5 py-6 text-sm shadow-sm lg:w-auto"
            >
              {isProcessing ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Processing...
                </>
              ) : (
                <>
                  <ArrowRightLeft className="size-4" />
                  Process & Translate
                </>
              )}
            </Button>
            <Button
              type="button"
              variant="outline"
              onClick={() => void handleExplainClick()}
              disabled={isExplaining}
              className="w-full rounded-xl border-slate-300 px-4 py-5 text-sm lg:w-auto"
            >
              {isExplaining ? (
                <>
                  <Loader2 className="size-4 animate-spin" />
                  Explaining...
                </>
              ) : (
                <>
                  <Sparkles className="size-4" />
                  Explain it to me first
                </>
              )}
            </Button>
          </div>

          <ClientResponseEditor
            value={generatedHtml}
            onChange={setGeneratedHtml}
            canonicalMarkdown={generatedResponse.plainText}
          />
        </section>
      </main>

      <ProcessConfirmDialog
        open={isConfirmOpen}
        isProcessing={isProcessing}
        counts={scrubResult.counts}
        onOpenChange={setIsConfirmOpen}
        onConfirm={() => void runGeneration()}
      />

      <Eli5ExplanationDialog
        open={isEli5Open}
        isLoading={isExplaining}
        explanation={eli5Explanation}
        onOpenChange={setIsEli5Open}
      />
    </div>
  )
}
