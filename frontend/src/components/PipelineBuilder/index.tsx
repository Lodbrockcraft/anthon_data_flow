import { useState } from 'react'
import { useQuery, useMutation } from '@tanstack/react-query'
import { connectionsApi, pipelinesApi } from '../../api'
import { ChevronRight, Database, HardDrive, Play, Save, Eye } from 'lucide-react'
import toast from 'react-hot-toast'
import SourceConfig from './SourceConfig'
import DestinationConfig from './DestinationConfig'
import ColumnMapping from './ColumnMapping'

const STEPS = ['Origem', 'Destino', 'Mapeamento', 'Configurações']

interface PipelineBuilderProps {
  pipeline: any
  onSave: (data: any) => void
  onRun: () => void
}

export default function PipelineBuilder({ pipeline, onSave, onRun }: PipelineBuilderProps) {
  const [step, setStep] = useState(0)
  const [form, setForm] = useState({
    source_connection_id: pipeline.source_connection_id || null,
    source_type: pipeline.source_type || '',
    source_config: pipeline.source_config || {},
    destination_connection_id: pipeline.destination_connection_id || null,
    destination_type: pipeline.destination_type || '',
    destination_config: pipeline.destination_config || {},
    mapping: pipeline.mapping || [],
    transformations: pipeline.transformations || [],
    schedule: pipeline.schedule || '',
  })
  const [previewData, setPreviewData] = useState<any>(null)
  const [previewLoading, setPreviewLoading] = useState(false)

  const { data: connections = [] } = useQuery({
    queryKey: ['connections'],
    queryFn: () => connectionsApi.getAll().then((r) => r.data),
  })

  const handlePreview = async () => {
    setPreviewLoading(true)
    try {
      const res = await pipelinesApi.preview(pipeline.id)
      setPreviewData(res.data)
    } catch {
      toast.error('Erro ao prévisualizar dados. Verifique a configuração de origem.')
    } finally {
      setPreviewLoading(false)
    }
  }

  const handleSave = () => {
    onSave(form)
    toast.success('Pipeline salva!')
  }

  return (
    <div className="flex flex-col h-full overflow-auto p-6 space-y-6">
      {/* Steps */}
      <div className="flex items-center gap-2">
        {STEPS.map((s, i) => (
          <div key={s} className="flex items-center gap-2">
            <button
              onClick={() => setStep(i)}
              className={`flex items-center gap-2 px-4 py-2 rounded-lg text-sm font-medium transition-colors ${
                i === step
                  ? 'bg-primary-600 text-white'
                  : i < step
                  ? 'bg-primary-50 dark:bg-primary-900/30 text-primary-700 dark:text-primary-400'
                  : 'bg-gray-100 dark:bg-gray-800 text-gray-500 dark:text-gray-400'
              }`}
            >
              <span className="w-5 h-5 rounded-full bg-white/20 flex items-center justify-center text-xs">
                {i + 1}
              </span>
              {s}
            </button>
            {i < STEPS.length - 1 && <ChevronRight size={14} className="text-gray-400" />}
          </div>
        ))}
      </div>

      {/* Step content */}
      <div className="flex-1">
        {step === 0 && (
          <SourceConfig
            connections={connections}
            value={form}
            onChange={(v) => setForm({ ...form, ...v })}
          />
        )}
        {step === 1 && (
          <DestinationConfig
            connections={connections}
            value={form}
            onChange={(v) => setForm({ ...form, ...v })}
          />
        )}
        {step === 2 && (
          <ColumnMapping
            mapping={form.mapping}
            onChange={(mapping) => setForm({ ...form, mapping })}
            onPreview={handlePreview}
            previewData={previewData}
            previewLoading={previewLoading}
          />
        )}
        {step === 3 && (
          <div className="card p-6 max-w-xl space-y-4">
            <h3 className="font-semibold text-gray-900 dark:text-white">Configurações</h3>
            <div>
              <label className="label">Schedule (cron)</label>
              <input
                className="input"
                placeholder="ex: 0 8 * * * (todo dia às 8h)"
                value={form.schedule}
                onChange={(e) => setForm({ ...form, schedule: e.target.value })}
              />
              <p className="text-xs text-gray-400 mt-1">Deixe vazio para executar apenas manualmente</p>
            </div>
            <div>
              <h4 className="text-sm font-medium text-gray-700 dark:text-gray-300 mb-2">Resumo</h4>
              <div className="bg-gray-50 dark:bg-gray-800 rounded-lg p-4 text-sm space-y-1">
                <div className="flex gap-2">
                  <span className="text-gray-400">Origem:</span>
                  <span className="text-gray-700 dark:text-gray-300">{form.source_type || '—'}</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-gray-400">Destino:</span>
                  <span className="text-gray-700 dark:text-gray-300">{form.destination_type || '—'}</span>
                </div>
                <div className="flex gap-2">
                  <span className="text-gray-400">Mapeamentos:</span>
                  <span className="text-gray-700 dark:text-gray-300">{form.mapping.length} colunas</span>
                </div>
              </div>
            </div>
          </div>
        )}
      </div>

      {/* Actions */}
      <div className="flex items-center justify-between pt-4 border-t border-gray-200 dark:border-gray-800">
        <div className="flex gap-2">
          {step > 0 && (
            <button onClick={() => setStep(step - 1)} className="btn-secondary">Anterior</button>
          )}
          {step < STEPS.length - 1 && (
            <button onClick={() => setStep(step + 1)} className="btn-primary">Próximo</button>
          )}
        </div>
        <div className="flex gap-2">
          <button onClick={handlePreview} disabled={previewLoading} className="btn-secondary">
            <Eye size={16} /> {previewLoading ? 'Carregando...' : 'Prévia'}
          </button>
          <button onClick={handleSave} className="btn-secondary">
            <Save size={16} /> Salvar
          </button>
          <button onClick={onRun} className="btn-primary">
            <Play size={16} /> Executar
          </button>
        </div>
      </div>

      {/* Preview table */}
      {previewData && (
        <div className="card overflow-hidden">
          <div className="px-4 py-3 border-b border-gray-200 dark:border-gray-800 text-sm font-medium text-gray-700 dark:text-gray-300">
            Prévia — {previewData.total_rows} linhas
          </div>
          <div className="overflow-auto max-h-72">
            <table className="w-full text-xs">
              <thead className="bg-gray-50 dark:bg-gray-800 sticky top-0">
                <tr>
                  {previewData.columns.map((col: string) => (
                    <th key={col} className="px-3 py-2 text-left text-gray-600 dark:text-gray-400 font-medium">{col}</th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-gray-100 dark:divide-gray-800">
                {previewData.rows.map((row: any, i: number) => (
                  <tr key={i} className="hover:bg-gray-50 dark:hover:bg-gray-800/50">
                    {previewData.columns.map((col: string) => (
                      <td key={col} className="px-3 py-2 text-gray-700 dark:text-gray-300 truncate max-w-[200px]">
                        {String(row[col] ?? '')}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}
    </div>
  )
}
