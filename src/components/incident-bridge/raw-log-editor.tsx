"use client"

import Editor, { type OnMount } from "@monaco-editor/react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"

const editorOptions = {
  minimap: { enabled: false },
  wordWrap: "on" as const,
  lineNumbers: "on" as const,
  scrollBeyondLastLine: false,
  automaticLayout: true,
  fontSize: 13,
  renderLineHighlight: "line" as const,
  quickSuggestions: false,
  suggestOnTriggerCharacters: false,
  folding: true,
  glyphMargin: false,
  stickyScroll: { enabled: false },
  tabSize: 2,
}

export function RawLogEditor({
  value,
  onChange,
}: {
  value: string
  onChange: (nextValue: string) => void
}) {
  const handleMount: OnMount = (_, monaco) => {
    monaco.languages.typescript.typescriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: true,
      noSyntaxValidation: true,
    })
    monaco.languages.typescript.javascriptDefaults.setDiagnosticsOptions({
      noSemanticValidation: true,
      noSyntaxValidation: true,
    })
  }

  return (
    <Card className="h-full border-slate-200 bg-white/95 shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg text-slate-900">Raw Technical Input</CardTitle>
        <CardDescription>
          Paste stack traces, JSON errors, or dump snippets.
        </CardDescription>
      </CardHeader>
      <CardContent className="h-[420px] pt-0 lg:h-[560px]">
        <div className="h-full overflow-hidden rounded-md border border-slate-200">
          <Editor
            value={value}
            onChange={(nextValue) => onChange(nextValue ?? "")}
            defaultLanguage="plaintext"
            theme="vs-light"
            height="100%"
            loading={
              <div className="flex h-full items-center justify-center text-sm text-slate-500">
                Loading editor...
              </div>
            }
            options={editorOptions}
            onMount={handleMount}
          />
        </div>
      </CardContent>
    </Card>
  )
}
