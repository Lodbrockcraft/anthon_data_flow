import { useState, useCallback } from 'react'
import { notebooksApi } from '../../api'
import Cell from './Cell'
import { Plus, Play, Save, Zap, Code2 } from 'lucide-react'
import toast from 'react-hot-toast'

interface NotebookEditorProps {
  notebook: any
  onSave: (content: any) => void
}

export default function NotebookEditor({ notebook, onSave }: NotebookEditorProps) {
  const initialCells = (notebook.content?.cells || []).map((c: any, i: number) => ({
    ...c,
    id: `cell_${i}`,
  }))
  const [cells, setCells] = useState(initialCells)
  const [outputs, setOutputs] = useState<Record<string, any>>({})
  const [runningCells, setRunningCells] = useState<Set<string>>(new Set())
  const [runningAll, setRunningAll] = useState(false)

  const addCell = (type: 'code' | 'markdown') => {
    const id = `cell_${Date.now()}`
    setCells((prev: any[]) => [...prev, { id, cell_type: type, source: '' }])
  }

  const updateCell = (id: string, source: string) => {
    setCells((prev: any[]) => prev.map((c) => (c.id === id ? { ...c, source } : c)))
  }

  const deleteCell = (id: string) => {
    setCells((prev: any[]) => prev.filter((c) => c.id !== id))
    setOutputs((prev) => { const next = { ...prev }; delete next[id]; return next })
  }

  const moveCell = (id: string, dir: 'up' | 'down') => {
    setCells((prev: any[]) => {
      const idx = prev.findIndex((c) => c.id === id)
      if (dir === 'up' && idx === 0) return prev
      if (dir === 'down' && idx === prev.length - 1) return prev
      const next = [...prev]
      const target = dir === 'up' ? idx - 1 : idx + 1
      ;[next[idx], next[target]] = [next[target], next[idx]]
      return next
    })
  }

  const changeCellType = (id: string, type: string) => {
    setCells((prev: any[]) => prev.map((c) => (c.id === id ? { ...c, cell_type: type } : c)))
  }

  const runCell = async (cell: any) => {
    if (cell.cell_type !== 'code') return
    setRunningCells((prev) => new Set(prev).add(cell.id))
    try {
      const res = await notebooksApi.runCell(notebook.id, cell.source)
      setOutputs((prev) => ({ ...prev, [cell.id]: res.data }))
    } catch (e: any) {
      setOutputs((prev) => ({ ...prev, [cell.id]: { error: e.message, type: 'error' } }))
    } finally {
      setRunningCells((prev) => { const next = new Set(prev); next.delete(cell.id); return next })
    }
  }

  const runAll = async () => {
    setRunningAll(true)
    const codeCells = cells.filter((c: any) => c.cell_type === 'code')
    for (const cell of codeCells) {
      await runCell(cell)
    }
    setRunningAll(false)
    toast.success('Notebook executado!')
  }

  const handleSave = () => {
    const content = { cells: cells.map(({ id, ...rest }: any) => rest) }
    onSave(content)
    toast.success('Notebook salvo!')
  }

  return (
    <div className="flex flex-col h-full">
      {/* Toolbar */}
      <div className="flex items-center gap-2 px-4 py-2 border-b border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900">
        <button onClick={() => addCell('code')} className="btn-secondary text-xs">
          <Plus size={13} /><Code2 size={13} /> Código
        </button>
        <button onClick={() => addCell('markdown')} className="btn-secondary text-xs">
          <Plus size={13} /> Markdown
        </button>
        <div className="flex-1" />
        <span className="text-xs text-gray-400 bg-gray-100 dark:bg-gray-800 px-2 py-1 rounded">
          {notebook.kernel === 'spark' ? '⚡ Spark' : '🐍 Python'}
        </span>
        <button onClick={runAll} disabled={runningAll} className="btn-secondary text-xs">
          <Play size={13} /> {runningAll ? 'Executando...' : 'Executar Tudo'}
        </button>
        <button onClick={handleSave} className="btn-primary text-xs">
          <Save size={13} /> Salvar
        </button>
      </div>

      {/* Cells */}
      <div className="flex-1 overflow-auto p-6 space-y-3">
        {cells.length === 0 && (
          <div className="text-center py-16 text-gray-400 dark:text-gray-600">
            <p className="mb-4">Notebook vazio</p>
            <button onClick={() => addCell('code')} className="btn-primary text-sm">
              <Plus size={15} /> Adicionar Célula
            </button>
          </div>
        )}
        {cells.map((cell: any, i: number) => (
          <Cell
            key={cell.id}
            cell={cell}
            index={i}
            output={outputs[cell.id]}
            isRunning={runningCells.has(cell.id)}
            onRun={() => runCell(cell)}
            onChange={(source) => updateCell(cell.id, source)}
            onDelete={() => deleteCell(cell.id)}
            onMoveUp={() => moveCell(cell.id, 'up')}
            onMoveDown={() => moveCell(cell.id, 'down')}
            onTypeChange={(type) => changeCellType(cell.id, type)}
          />
        ))}
        {cells.length > 0 && (
          <div className="flex gap-2 pt-2">
            <button onClick={() => addCell('code')} className="btn-secondary text-xs">
              <Plus size={13} /> Célula de Código
            </button>
            <button onClick={() => addCell('markdown')} className="btn-secondary text-xs">
              <Plus size={13} /> Markdown
            </button>
          </div>
        )}
      </div>
    </div>
  )
}
