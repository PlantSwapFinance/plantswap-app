import React, { lazy, useMemo } from 'react'
import type EasyMDE from 'easymde'
import useIsAdmin from 'hooks/useIsAdmin'

const EasyMde = lazy(() => import('components/EasyMde'))

const HIDDEN_ICONS: EasyMDE.Options['hideIcons'] = ['guide', 'fullscreen', 'preview', 'side-by-side', 'image']

interface MarkdownFieldProps {
  id: string
  value: string
  onTextChange: (value: string) => void
}

/** The Markdown editor of a proposal. The admin wallet gets every tool. */
const MarkdownField: React.FC<MarkdownFieldProps> = ({ id, value, onTextChange }) => {
  const isAdmin = useIsAdmin()
  // The editor is built again when the options change identity.
  const options = useMemo<EasyMDE.Options>(() => ({ hideIcons: isAdmin ? [] : HIDDEN_ICONS }), [isAdmin])

  return <EasyMde id={id} name={id} onTextChange={onTextChange} value={value} options={options} required />
}

export default MarkdownField
