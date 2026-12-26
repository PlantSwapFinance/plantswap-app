import { useCallback, useEffect, useRef, useState } from 'react'

/** `execCommand` still works where the Clipboard API is missing: older wallet browsers and pages without HTTPS. */
const copyWithSelection = (text: string): boolean => {
  const textarea = document.createElement('textarea')
  textarea.value = text
  document.body.appendChild(textarea)
  textarea.select()
  try {
    return document.execCommand('copy')
  } finally {
    document.body.removeChild(textarea)
  }
}

const copyText = async (text: string): Promise<boolean> => {
  try {
    if (navigator.clipboard) {
      await navigator.clipboard.writeText(text)
      return true
    }
  } catch {
    // The browser refused the Clipboard API: try the older way.
  }
  return copyWithSelection(text)
}

/** Copies `text`, and says so for a moment. */
const useCopyToClipboard = (text: string, shownForMs = 1500) => {
  const [copied, setCopied] = useState(false)
  const timer = useRef<number | undefined>(undefined)

  useEffect(() => () => window.clearTimeout(timer.current), [])

  const copy = useCallback(async () => {
    if (!(await copyText(text))) return
    setCopied(true)
    window.clearTimeout(timer.current)
    timer.current = window.setTimeout(() => setCopied(false), shownForMs)
  }, [text, shownForMs])

  return { copied, copy }
}

export default useCopyToClipboard
