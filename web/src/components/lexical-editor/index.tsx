import { useCallback, useEffect, useRef } from 'react'
import { $getRoot, $getSelection, type EditorState, FORMAT_TEXT_COMMAND, UNDO_COMMAND, REDO_COMMAND, $isRangeSelection } from 'lexical'
import { LexicalComposer } from '@lexical/react/LexicalComposer'
import { ContentEditable } from '@lexical/react/LexicalContentEditable'
import { HistoryPlugin } from '@lexical/react/LexicalHistoryPlugin'
import { OnChangePlugin } from '@lexical/react/LexicalOnChangePlugin'
import { useLexicalComposerContext } from '@lexical/react/LexicalComposerContext'
import { LexicalErrorBoundary } from '@lexical/react/LexicalErrorBoundary'
import { RichTextPlugin } from '@lexical/react/LexicalRichTextPlugin'
import { ListPlugin } from '@lexical/react/LexicalListPlugin'
import { LinkPlugin } from '@lexical/react/LexicalLinkPlugin'
import { $createTextNode } from 'lexical'
import { $createHeadingNode, $createQuoteNode, HeadingNode, QuoteNode } from '@lexical/rich-text'
import { $setBlocksType } from '@lexical/selection'
import { $createListNode, $createListItemNode, ListNode, ListItemNode } from '@lexical/list'
import { LinkNode } from '@lexical/link'
import { $generateHtmlFromNodes, $generateNodesFromDOM } from '@lexical/html'
import { Button } from '@/components/ui/button'
import {
  Bold,
  Heading1,
  Heading2,
  Heading3,
  Italic,
  Link,
  List,
  ListOrdered,
  Quote,
  Redo2,
  Strikethrough,
  Underline,
  Undo2,
} from 'lucide-react'

interface LexicalEditorProps {
  value: string
  onChange: (newVal: string) => void
  placeholder?: string
}

const theme = {
  text: {
    bold: 'font-bold',
    italic: 'italic',
    underline: 'underline',
    strikethrough: 'line-through',
  },
  heading: {
    h1: 'text-2xl font-bold mb-2',
    h2: 'text-xl font-bold mb-2',
    h3: 'text-lg font-bold mb-2',
  },
  quote: 'border-l-4 border-border pl-4 italic bg-muted/40 py-2',
  list: {
    ul: 'list-disc ml-4',
    ol: 'list-decimal ml-4',
    listitem: 'mb-1',
  },
  link: 'text-primary underline cursor-pointer hover:text-primary/80',
}

function ToolbarPlugin() {
  const [editor] = useLexicalComposerContext()

  const formatText = useCallback((format: 'bold' | 'italic' | 'underline' | 'strikethrough') => {
    editor.dispatchCommand(FORMAT_TEXT_COMMAND, format)
  }, [editor])

  const formatHeading = useCallback((headingSize: 'h1' | 'h2' | 'h3') => {
    editor.update(() => {
      const selection = $getSelection()
      if ($isRangeSelection(selection)) {
        $setBlocksType(selection, () => $createHeadingNode(headingSize))
      }
    })
  }, [editor])

  const formatQuote = useCallback(() => {
    editor.update(() => {
      const selection = $getSelection()
      if ($isRangeSelection(selection)) {
        $setBlocksType(selection, () => $createQuoteNode())
      }
    })
  }, [editor])

  const formatList = useCallback((listType: 'bullet' | 'number') => {
    editor.update(() => {
      const selection = $getSelection()
      if (selection) {
        const list = $createListNode(listType)
        const listItem = $createListItemNode()
        list.append(listItem)
        selection.insertNodes([list])
      }
    })
  }, [editor])

  const insertLink = useCallback(() => {
    const url = prompt('Please enter link URL:')
    if (url) {
      editor.update(() => {
        const selection = $getSelection()
        if (selection) {
          const textNode = $createTextNode(url)
          selection.insertNodes([textNode])
        }
      })
    }
  }, [editor])

  const undo = useCallback(() => {
    editor.dispatchCommand(UNDO_COMMAND, undefined)
  }, [editor])

  const redo = useCallback(() => {
    editor.dispatchCommand(REDO_COMMAND, undefined)
  }, [editor])

  return (
    <div className="flex flex-wrap gap-0.5 border-b border-border px-3 py-2">
      <Button onClick={() => formatText('bold')} variant="ghost" size="icon-sm" aria-label="Bold">
        <Bold className="size-3.5" />
      </Button>
      <Button onClick={() => formatText('italic')} variant="ghost" size="icon-sm" aria-label="Italic">
        <Italic className="size-3.5" />
      </Button>
      <Button onClick={() => formatText('underline')} variant="ghost" size="icon-sm" aria-label="Underline">
        <Underline className="size-3.5" />
      </Button>
      <Button onClick={() => formatText('strikethrough')} variant="ghost" size="icon-sm" aria-label="Strikethrough">
        <Strikethrough className="size-3.5" />
      </Button>

      <div className="mx-2 h-4 w-px self-center bg-border" />

      <Button onClick={() => formatHeading('h1')} variant="ghost" size="icon-sm" aria-label="Heading 1">
        <Heading1 className="size-3.5" />
      </Button>
      <Button onClick={() => formatHeading('h2')} variant="ghost" size="icon-sm" aria-label="Heading 2">
        <Heading2 className="size-3.5" />
      </Button>
      <Button onClick={() => formatHeading('h3')} variant="ghost" size="icon-sm" aria-label="Heading 3">
        <Heading3 className="size-3.5" />
      </Button>

      <div className="mx-2 h-4 w-px self-center bg-border" />

      <Button onClick={() => formatQuote()} variant="ghost" size="icon-sm" aria-label="Quote">
        <Quote className="size-3.5" />
      </Button>
      <Button onClick={() => formatList('bullet')} variant="ghost" size="icon-sm" aria-label="Bullet list">
        <List className="size-3.5" />
      </Button>
      <Button onClick={() => formatList('number')} variant="ghost" size="icon-sm" aria-label="Numbered list">
        <ListOrdered className="size-3.5" />
      </Button>
      <Button onClick={insertLink} variant="ghost" size="icon-sm" aria-label="Insert link">
        <Link className="size-3.5" />
      </Button>

      <div className="mx-2 h-4 w-px self-center bg-border" />

      <Button onClick={undo} variant="ghost" size="icon-sm" aria-label="Undo">
        <Undo2 className="size-3.5" />
      </Button>
      <Button onClick={redo} variant="ghost" size="icon-sm" aria-label="Redo">
        <Redo2 className="size-3.5" />
      </Button>
    </div>
  )
}

function ValueUpdatePlugin({ value, onChange }: { value: string; onChange: (html: string) => void }) {
  const [editor] = useLexicalComposerContext()
  const isInternalUpdate = useRef(false)
  const lastValue = useRef('')
  const isFirstRender = useRef(true)

  useEffect(() => {
    if ((value !== lastValue.current && !isInternalUpdate.current) || isFirstRender.current) {
      lastValue.current = value
      isFirstRender.current = false

      editor.update(() => {
        const root = $getRoot()
        root.clear()

        if (value) {
          const parser = new DOMParser()
          const dom = parser.parseFromString(value, 'text/html')
          const nodes = $generateNodesFromDOM(editor, dom)
          root.append(...nodes)
        }
      })
    }
    isInternalUpdate.current = false
  }, [editor, value])

  const handleChange = useCallback((editorState: EditorState) => {
    isInternalUpdate.current = true
    editorState.read(() => {
      const htmlString = $generateHtmlFromNodes(editor, null)
      lastValue.current = htmlString
      onChange(htmlString)
    })
  }, [editor, onChange])

  return <OnChangePlugin onChange={handleChange} ignoreSelectionChange />
}

const initialConfig = {
  namespace: 'LexicalEditor',
  theme,
  nodes: [HeadingNode, QuoteNode, ListNode, ListItemNode, LinkNode],
  onError: (error: Error) => {
    console.error('Lexical error:', error)
  },
}

export default function LexicalEditor({
  value,
  onChange,
}: LexicalEditorProps) {
  return (
    <div
      className="overflow-hidden rounded-lg border border-border bg-background shadow-sm"
      data-editor-container
    >
      <LexicalComposer initialConfig={initialConfig}>
        <ToolbarPlugin />
        <div className="relative">
          <RichTextPlugin
            contentEditable={
              <ContentEditable
                className="min-h-32 px-4 focus:outline-none"
                style={{ caretColor: 'currentColor' }}
                spellcheck={false}
                autoCorrect="off"
                autoCapitalize="off"
              />
            }
            ErrorBoundary={LexicalErrorBoundary}
          />
          <HistoryPlugin />
          <ListPlugin />
          <LinkPlugin />
          <ValueUpdatePlugin value={value} onChange={onChange} />
        </div>
      </LexicalComposer>
    </div>
  )
}
