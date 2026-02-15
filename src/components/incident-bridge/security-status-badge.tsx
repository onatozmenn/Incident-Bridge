"use client"

import { ShieldAlert, ShieldCheck } from "lucide-react"
import { Badge } from "@/components/ui/badge"

export function SecurityStatusBadge({
  hasSensitiveData,
}: {
  hasSensitiveData: boolean
}) {
  if (hasSensitiveData) {
    return (
      <Badge className="gap-1.5 border border-amber-300/80 bg-amber-100 text-amber-900 hover:bg-amber-100">
        <ShieldAlert className="size-3.5" />
        Sensitive Data Detected
      </Badge>
    )
  }

  return (
    <Badge className="gap-1.5 border border-emerald-300/80 bg-emerald-100 text-emerald-900 hover:bg-emerald-100">
      <ShieldCheck className="size-3.5" />
      Safe to Process
    </Badge>
  )
}
