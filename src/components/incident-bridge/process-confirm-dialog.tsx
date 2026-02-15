"use client"

import type { PiiType } from "@/lib/incident-bridge-types"
import { PII_LABELS } from "@/lib/incident-bridge-types"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export function ProcessConfirmDialog({
  open,
  isProcessing,
  counts,
  onOpenChange,
  onConfirm,
}: {
  open: boolean
  isProcessing: boolean
  counts: Record<PiiType, number>
  onOpenChange: (open: boolean) => void
  onConfirm: () => void
}) {
  const detectedTypes = (Object.keys(counts) as PiiType[]).filter(
    (type) => counts[type] > 0
  )

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Sensitive data detected</DialogTitle>
          <DialogDescription>
            Incident Bridge will apply client-side redaction before processing.
            Review detected categories below and continue when ready.
          </DialogDescription>
        </DialogHeader>

        <div className="space-y-2 rounded-lg border bg-slate-50 p-3">
          {detectedTypes.length === 0 ? (
            <p className="text-sm text-slate-600">No sensitive data detected.</p>
          ) : (
            detectedTypes.map((type) => (
              <div
                key={type}
                className="flex items-center justify-between text-sm text-slate-700"
              >
                <span>{PII_LABELS[type]}</span>
                <span className="rounded bg-slate-200 px-2 py-0.5 font-medium">
                  {counts[type]}
                </span>
              </div>
            ))
          )}
        </div>

        <DialogFooter>
          <Button
            type="button"
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isProcessing}
          >
            Cancel
          </Button>
          <Button type="button" onClick={onConfirm} disabled={isProcessing}>
            Continue with Redaction
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
