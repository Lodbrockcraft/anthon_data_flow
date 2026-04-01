import { useState } from 'react'
import Editor from '@monaco-editor/react'
import { Play, Trash2, ArrowUp, ArrowDown, Code2, FileText, Loader2, ChevronDown, ChevronRight } from 'lucide-react'
import { useThemeStore } from '../../store/themeStore'
import clsx from 'clsx'

interface CellProps {
  cell: { cell_type: string; source: string }
  index: number
  output?: any
  isRunning?: boolean
  onRun: () => void
  onChange: (source: string) => void
  onDelete: () => void
  onMoveUp: () => void
  onMoveDown: () => void
  onTypeChange: (type: string) => void
}

export default function Cell({
  cell, index, output, isRunning, onRun, onChange, onDelete, onMoveUp, onMoveDown, onTypeChange,
}: CellProps) {
  const { isDark } = useThemeStore()
  const [outputOpen, setOutputOpen] = useState(true)
  const [focused, setFocused] = useState(false)
  const isCode = cell.cell_type === 'code'

  return (
    <div
      className={clsx(
        'border rounded-xl overflow-hidden transition-all',
        focused
          ? 'border-primary-400 dark:border-primary-600 shadow-sm'
          : 'border-gray-200 dark:border-gray-800'
      )}
    >
      {/* Cell toolbar */}
      <div className="flex items-center justify-between px-3 py-1.5 bg-gray-50 dark:bg-gray-800/50 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-1">
          <span className="text-xs text-gray-400 font-mono w-6 text-center">[{index + 1}]</span>
          <button
            onClick={() => onTypeChange(isCode ? 'markdown' : 'code')}
            className="flex items-center gap-1 px-2 py-0.5 text-xs text-gray-500 dark:text-gray-400 hover:bg-gray-200 dark:hover:bg-gray-700 rounded transition-colors"
          >
            {isCode ? <Code2 size={11} /> : <FileText size={11} />}
            {isCode ? 'Code' : 'Markdown'}
          </button>
        </div>
        <div className="flex items-center gap-0.5">
          {isCode && (
            <button
              onClick={onRun}
              disabled={isRunning}
              className="flex items-center gap-1 px-2 py-0.5 text-xs bg-primary-600 hover:bg-primary-700 text-white rounded transition-colors disabled:opacity-50"
            >
              {isRunning ? <Loader2 size={11} className="animate-spin" /> : <Play size={11} />}
            </button>
          )}
          <button onClick={onMoveUp} className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"><ArrowUp size={12} /></button>
          <button onClick={onMoveDown} className="p-1 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 transition-colors"><ArrowDown size={12} /></button>
          <button onClick={onDelete} className="p-1 text-gray-400 hover:text-red-500 transition-colors"><Trash2 size={12} /></button>
        </div>
      </div>

      {/* Editor area */}
      {isCode ? (
        <div onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}>
          <Editor
            height={Math.max(60, (cell.source.split('\n').length) * 20 + 24)}
            language="python"
            value={cell.source}
            onChange={(v) => onChange(v || '')}
            theme={isDark ? 'vs-dark' : 'light'}
            options={{
              minimap: { enabled: false },
              lineNumbers: 'on',
              scrollBeyondLastLine: false,
              wordWrap: 'on',
              fontSize: 13,
              fontFamily: 'JetBrains Mono, Fira Code, monospace',
              padding: { top: 8, bottom: 8 },
              overviewRulerLanes: 0,
              renderLineHighlight: 'none',
            }}
          />
        </div>
      ) : (
        <div className="p-4">
          <textarea
            className="w-full bg-transparent text-sm text-gray-700 dark:text-gray-300 resize-none outline-none font-mono"
            rows={3}
            value={cell.source}
            onChange={(e) => onChange(e.target.value)}
            placeholder="# Markdown..."
            onFocus={() => setFocused(true)}
            onBlur={() => setFocused(false)}
          />
        </div>
      )}

      {/* Output */}
      {output && (isCode) && (
        <div className="border-t border-gray-200 dark:border-gray-800">
          <button
            onClick={() => setOutputOpen(!outputOpen)}
            className="flex items-center gap-1 w-full px-3 py-1 text-xs text-gray-400 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
          >
            {outputOpen ? <ChevronDown size={11} /> : <ChevronRight size={11} />}
            Output
            {output.error && <span className="text-red-500 ml-1">• erro</span>}
          </button>
          {outputOpen && (
            <div className={clsx(
              'px-4 py-2 font-mono text-xs whitespace-pre-wrap max-h-48 overflow-auto',
              output.error ? 'text-red-500 bg-red-50 dark:bg-red-950/20' : 'text-gray-700 dark:text-gray-300 bg-gray-50 dark:bg-gray-900/50'
            )}>
              {output.error || output.output || '(sem output)'}
            </div>
          )}
        </div>
      )}
    </div>
  )
}
