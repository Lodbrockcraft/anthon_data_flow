import { useState } from 'react'
import { Plus, Trash2, Wand2, Loader2 } from 'lucide-react'

interface Mapping {
  source: string
  destination: string
}

interface ColumnMappingProps {
  mapping: Mapping[]
  onChange: (mapping: Mapping[]) => void
  onPreview: () => void
  previewData: any
  previewLoading: boolean
}

export default function ColumnMapping({ mapping, onChange, onPreview, previewData, previewLoading }: ColumnMappingProps) {
  const [newSource, setNewSource] = useState('')
  const [newDest, setNewDest] = useState('')

  const addRow = () => {
    if (!newSource.trim()) return
    onChange([...mapping, { source: newSource.trim(), destination: newDest.trim() || newSource.trim() }])
    setNewSource('')
    setNewDest('')
  }

  const removeRow = (i: number) => onChange(mapping.filter((_, idx) => idx !== i))

  const updateRow = (i: number, key: 'source' | 'destination', val: string) => {
    const updated = [...mapping]
    updated[i] = { ...updated[i], [key]: val }
    onChange(updated)
  }

  const autoMap = () => {
    if (!previewData?.columns) return
    const auto = previewData.columns.map((col: string) => ({ source: col, destination: col }))
    onChange(auto)
  }

  return (
    <div className="max-w-2xl space-y-4">
      <div className="flex items-center justify-between">
        <h3 className="font-semibold text-gray-900 dark:text-white">Mapeamento de Colunas</h3>
        <div className="flex gap-2">
          <button onClick={onPreview} disabled={previewLoading} className="btn-secondary text-xs">
            {previewLoading ? <Loader2 size={14} className="animate-spin" /> : null}
            Carregar schema
          </button>
          {previewData?.columns && (
            <button onClick={autoMap} className="btn-secondary text-xs">
              <Wand2 size={14} /> Auto-mapear
            </button>
          )}
        </div>
      </div>

      {/* Headers */}
      <div className="grid grid-cols-[1fr_1fr_40px] gap-2 text-xs font-medium text-gray-500 dark:text-gray-400 px-1">
        <span>Coluna Origem</span>
        <span>Coluna Destino</span>
        <span />
      </div>

      {/* Mappings */}
      <div className="space-y-2">
        {mapping.map((row, i) => (
          <div key={i} className="grid grid-cols-[1fr_1fr_40px] gap-2 items-center">
            {previewData?.columns ? (
              <select className="select text-sm" value={row.source} onChange={(e) => updateRow(i, 'source', e.target.value)}>
                <option value="">Selecionar...</option>
                {previewData.columns.map((col: string) => <option key={col} value={col}>{col}</option>)}
              </select>
            ) : (
              <input className="input text-sm" value={row.source} onChange={(e) => updateRow(i, 'source', e.target.value)} placeholder="coluna_origem" />
            )}
            <input className="input text-sm" value={row.destination} onChange={(e) => updateRow(i, 'destination', e.target.value)} placeholder="coluna_destino" />
            <button onClick={() => removeRow(i)} className="p-2 text-gray-400 hover:text-red-500 transition-colors">
              <Trash2 size={14} />
            </button>
          </div>
        ))}
      </div>

      {/* Add new row */}
      <div className="grid grid-cols-[1fr_1fr_40px] gap-2 items-center pt-2 border-t border-gray-200 dark:border-gray-800">
        {previewData?.columns ? (
          <select className="select text-sm" value={newSource} onChange={(e) => setNewSource(e.target.value)}>
            <option value="">Selecionar...</option>
            {previewData.columns.map((col: string) => <option key={col} value={col}>{col}</option>)}
          </select>
        ) : (
          <input className="input text-sm" value={newSource} onChange={(e) => setNewSource(e.target.value)} placeholder="coluna_origem" />
        )}
        <input className="input text-sm" value={newDest} onChange={(e) => setNewDest(e.target.value)} placeholder="coluna_destino (opcional)" />
        <button onClick={addRow} className="p-2 text-primary-600 hover:text-primary-700 dark:text-primary-400 transition-colors">
          <Plus size={16} />
        </button>
      </div>

      {mapping.length === 0 && (
        <p className="text-sm text-gray-400 dark:text-gray-600 text-center py-4">
          Adicione mapeamentos acima ou use "Auto-mapear" após carregar o schema
        </p>
      )}
    </div>
  )
}
