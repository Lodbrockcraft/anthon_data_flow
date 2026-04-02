import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { pythonFilesApi } from '../api'
import { ArrowLeft, Play, Save, ChevronDown, ChevronRight } from 'lucide-react'
import { useState } from 'react'
import Editor from '@monaco-editor/react'
import { useThemeStore } from '../store/themeStore'
import toast from 'react-hot-toast'

export default function PythonFileDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const { isDark } = useThemeStore()
  const fileId = parseInt(id!)

  const [content, setContent] = useState<string | undefined>(undefined)
  const [output, setOutput] = useState<{ stdout: string; error: string | null } | null>(null)
  const [outputOpen, setOutputOpen] = useState(true)
  const [running, setRunning] = useState(false)

  const { data: file, isLoading } = useQuery<{ id: number; name: string; content: string; description?: string }>({
    queryKey: ['python-file', fileId],
    queryFn: () => pythonFilesApi.getOne(fileId).then((r) => {
      setContent(r.data.content || '')
      return r.data
    }),
  })

  const saveMutation = useMutation({
    mutationFn: () => pythonFilesApi.update(fileId, { content }),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['python-file', fileId] }); toast.success('Salvo!') },
  })

  const handleRun = async () => {
    // Save first, then run
    await pythonFilesApi.update(fileId, { content })
    setRunning(true)
    try {
      const res = await pythonFilesApi.run(fileId)
      // Poll for result
      await new Promise((r) => setTimeout(r, 1000))
      const runsRes = await pythonFilesApi.getRuns(fileId, 1)
      const lastRun = runsRes.data[0]
      setOutput({ stdout: lastRun?.output || '', error: lastRun?.error || null })
      setOutputOpen(true)
    } catch (e: any) {
      toast.error('Erro ao executar')
    } finally {
      setRunning(false)
    }
  }

  if (isLoading) return <div className="text-center py-12 text-gray-400">Carregando...</div>
  if (!file) return <div className="text-center py-12 text-gray-400">Arquivo não encontrado</div>

  return (
    <div className="flex flex-col h-full -m-6 overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-6 py-3 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/python-files')} className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
            <ArrowLeft size={18} />
          </button>
          <h2 className="font-semibold text-gray-900 dark:text-white">{file.name}</h2>
        </div>
        <div className="flex gap-2">
          <button onClick={() => saveMutation.mutate()} className="btn-secondary text-xs">
            <Save size={14} /> Salvar
          </button>
          <button onClick={handleRun} disabled={running} className="btn-primary text-xs">
            <Play size={14} /> {running ? 'Executando...' : 'Executar'}
          </button>
        </div>
      </div>

      {/* Editor + Output */}
      <div className="flex-1 flex flex-col overflow-hidden">
        <div className="flex-1 overflow-hidden">
          <Editor
            height="100%"
            language="python"
            value={content ?? file?.content ?? ''}
            onChange={(v) => setContent(v || '')}
            theme={isDark ? 'vs-dark' : 'light'}
            options={{
              minimap: { enabled: true },
              fontSize: 14,
              fontFamily: 'JetBrains Mono, Fira Code, monospace',
              lineNumbers: 'on',
              scrollBeyondLastLine: false,
              wordWrap: 'off',
              padding: { top: 12 },
            }}
          />
        </div>

        {/* Output panel */}
        {output && (
          <div className="border-t border-gray-200 dark:border-gray-800 bg-gray-50 dark:bg-gray-900">
            <button
              onClick={() => setOutputOpen(!outputOpen)}
              className="flex items-center gap-2 w-full px-4 py-2 text-xs text-gray-500 dark:text-gray-400 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors"
            >
              {outputOpen ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
              Output
              {output.error && <span className="text-red-500">• erro</span>}
            </button>
            {outputOpen && (
              <div className={`px-4 py-3 font-mono text-xs whitespace-pre-wrap max-h-48 overflow-auto ${
                output.error ? 'text-red-500' : 'text-gray-700 dark:text-gray-300'
              }`}>
                {output.error || output.stdout || '(sem output)'}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  )
}
