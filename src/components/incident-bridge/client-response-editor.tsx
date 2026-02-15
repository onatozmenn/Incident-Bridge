"use client"

import { useEffect, useRef, useState } from "react"
import { EditorContent, useEditor } from "@tiptap/react"
import Placeholder from "@tiptap/extension-placeholder"
import StarterKit from "@tiptap/starter-kit"
import {
  Bold,
  Check,
  Copy,
  Italic,
  List,
  ListOrdered,
  Mail,
  Redo2,
  RotateCcw,
  Strikethrough,
} from "lucide-react"
import { Button } from "@/components/ui/button"
import { Separator } from "@/components/ui/separator"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { buildOutlookMailtoHref, extractSubjectFromMarkdown } from "@/lib/mailto"
import { toast } from "sonner"

const editorPlaceholder =
  "Client-ready communication will appear here after processing."

export function ClientResponseEditor({
  value,
  onChange,
  canonicalMarkdown,
}: {
  value: string
  onChange: (nextValue: string) => void
  canonicalMarkdown: string
}) {
  const [copied, setCopied] = useState(false)
  const resetCopyTimer = useRef<ReturnType<typeof setTimeout> | null>(null)

  const editor = useEditor({
    immediatelyRender: false,
    extensions: [
      StarterKit.configure({
        heading: {
          levels: [2, 3],
        },
      }),
      Placeholder.configure({
        placeholder: editorPlaceholder,
      }),
    ],
    content: value || "<p></p>",
    editorProps: {
      attributes: {
        class:
          "min-h-[350px] lg:min-h-[490px] rounded-md border border-slate-200 bg-white px-3 py-2 text-sm text-slate-800 focus-visible:outline-none",
      },
    },
    onUpdate: ({ editor: activeEditor }) => {
      onChange(activeEditor.getHTML())
    },
  })

  useEffect(() => {
    if (!editor) {
      return
    }

    const currentContent = editor.getHTML()
    if (currentContent !== value) {
      editor.commands.setContent(value || "<p></p>", { emitUpdate: false })
    }
  }, [editor, value])

  useEffect(() => {
    return () => {
      if (resetCopyTimer.current) {
        clearTimeout(resetCopyTimer.current)
      }
    }
  }, [])

  async function handleCopyToClipboard() {
    if (!editor) {
      return
    }

    const htmlContent = editor.getHTML()
    const plainTextContent =
      editor.getText({ blockSeparator: "\n\n" }).trim() || canonicalMarkdown

    try {
      if (
        typeof window !== "undefined" &&
        "ClipboardItem" in window &&
        navigator.clipboard?.write
      ) {
        const clipboardItem = new ClipboardItem({
          "text/html": new Blob([htmlContent], { type: "text/html" }),
          "text/plain": new Blob([plainTextContent], { type: "text/plain" }),
        })

        await navigator.clipboard.write([clipboardItem])
      } else if (navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(plainTextContent)
      } else {
        throw new Error("Clipboard API is not available.")
      }

      setCopied(true)
      if (resetCopyTimer.current) {
        clearTimeout(resetCopyTimer.current)
      }
      resetCopyTimer.current = setTimeout(() => setCopied(false), 1400)
      toast.success("Copied to clipboard.")
    } catch {
      toast.error("Unable to copy to clipboard.")
    }
  }

  function handleDraftOutlook() {
    const body = canonicalMarkdown.trim()
    if (!body) {
      toast.error("Generate a response before drafting an email.")
      return
    }

    const subject = extractSubjectFromMarkdown(canonicalMarkdown) ?? "Incident Update"
    const href = buildOutlookMailtoHref({ subject, body })
    window.location.href = href
  }

  return (
    <Card className="h-full border-slate-200 bg-white/95 shadow-sm">
      <CardHeader className="pb-3">
        <CardTitle className="text-lg text-slate-900">
          Client-Ready Communication
        </CardTitle>
        <CardDescription>
          Edit generated output before sharing with the customer.
        </CardDescription>
      </CardHeader>
      <CardContent className="space-y-3 pt-0">
        <div className="flex flex-wrap items-center gap-2 rounded-md border border-slate-200 bg-slate-50 p-2">
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => editor?.chain().focus().toggleBold().run()}
            disabled={!editor?.can().chain().focus().toggleBold().run()}
            aria-label="Toggle bold"
          >
            <Bold />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => editor?.chain().focus().toggleItalic().run()}
            disabled={!editor?.can().chain().focus().toggleItalic().run()}
            aria-label="Toggle italic"
          >
            <Italic />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => editor?.chain().focus().toggleStrike().run()}
            disabled={!editor?.can().chain().focus().toggleStrike().run()}
            aria-label="Toggle strikethrough"
          >
            <Strikethrough />
          </Button>
          <Separator orientation="vertical" className="h-6" />
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => editor?.chain().focus().toggleBulletList().run()}
            disabled={!editor?.can().chain().focus().toggleBulletList().run()}
            aria-label="Toggle bullet list"
          >
            <List />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => editor?.chain().focus().toggleOrderedList().run()}
            disabled={!editor?.can().chain().focus().toggleOrderedList().run()}
            aria-label="Toggle ordered list"
          >
            <ListOrdered />
          </Button>
          <Separator orientation="vertical" className="h-6" />
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => editor?.chain().focus().undo().run()}
            disabled={!editor?.can().chain().focus().undo().run()}
            aria-label="Undo"
          >
            <RotateCcw />
          </Button>
          <Button
            type="button"
            variant="outline"
            size="icon-sm"
            onClick={() => editor?.chain().focus().redo().run()}
            disabled={!editor?.can().chain().focus().redo().run()}
            aria-label="Redo"
          >
            <Redo2 />
          </Button>
          <Separator orientation="vertical" className="h-6" />
          <div className="ml-auto flex flex-wrap items-center gap-2">
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => void handleCopyToClipboard()}
              disabled={!editor}
            >
              {copied ? (
                <Check className="size-4 text-emerald-600 transition-all duration-200" />
              ) : (
                <Copy className="size-4" />
              )}
              Copy to Clipboard
            </Button>
            <Button
              type="button"
              size="sm"
              onClick={handleDraftOutlook}
              disabled={!canonicalMarkdown.trim()}
            >
              <Mail className="size-4" />
              Draft in Outlook
            </Button>
          </div>
        </div>

        <EditorContent editor={editor} />
      </CardContent>
    </Card>
  )
}
