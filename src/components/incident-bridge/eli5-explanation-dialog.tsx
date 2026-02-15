"use client"

import { Loader2 } from "lucide-react"
import { Button } from "@/components/ui/button"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"

export function Eli5ExplanationDialog({
  open,
  isLoading,
  explanation,
  onOpenChange,
}: {
  open: boolean
  isLoading: boolean
  explanation: string
  onOpenChange: (open: boolean) => void
}) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-xl">
        <DialogHeader>
          <DialogTitle>Explain it to me first</DialogTitle>
          <DialogDescription>
            Quick internal context before you send client-facing communication.
          </DialogDescription>
        </DialogHeader>

        <div className="min-h-32 rounded-lg border bg-slate-50 p-4">
          {isLoading ? (
            <div className="flex items-center gap-2 text-sm text-slate-600">
              <Loader2 className="size-4 animate-spin" />
              Generating a simple explanation...
            </div>
          ) : (
            <p className="text-sm leading-6 whitespace-pre-wrap text-slate-700">
              {explanation || "No explanation available."}
            </p>
          )}
        </div>

        <DialogFooter>
          <Button type="button" variant="outline" onClick={() => onOpenChange(false)}>
            Close
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
