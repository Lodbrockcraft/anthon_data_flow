import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { dagsApi } from '../api'
import DAGEditor from '../components/DAGEditor'
import StatusBadge from '../components/common/StatusBadge'
import { ArrowLeft, Play, List } from 'lucide-react'
import { useState } from 'react'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'
import toast from 'react-hot-toast'

export default function DAGDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const [tab, setTab] = useState<'editor' | 'runs'>('editor')

  const dagId = parseInt(id!)

  const { data: dag, isLoading } = useQuery({
    queryKey: ['dag', dagId],
    queryFn: () => dagsApi.getOne(dagId).then((r) => r.data),
  })

  const { data: runs = [] } = useQuery({
    queryKey: ['dag-runs', dagId],
    queryFn: () => dagsApi.getRuns(dagId).then((r) => r.data),
    enabled: tab === 'runs',
    refetchInterval: tab === 'runs' ? 5000 : false,
  })

  const saveMutation = useMutation({
    mutationFn: (definition: any) => dagsApi.update(dagId, { dag_definition: definition }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dag', dagId] }),
  })

  const triggerMutation = useMutation({
    mutationFn: () => dagsApi.trigger(dagId),
    onSuccess: () => { toast.success('DAG iniciada!'); setTab('runs') },
    onError: () => toast.error('Erro ao iniciar DAG'),
  })

  if (isLoading) return <div className="text-center py-12 text-gray-400">Carregando...</div>
  if (!dag) return <div className="text-center py-12 text-gray-400">DAG não encontrada</div>

  return (
    <div className="flex flex-col h-full -m-6 overflow-hidden">
      {/* Toolbar */}
      <div className="flex items-center justify-between px-6 py-3 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center gap-3">
          <button onClick={() => navigate('/dags')} className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
            <ArrowLeft size={18} />
          </button>
          <div>
            <h2 className="font-semibold text-gray-900 dark:text-white">{dag.name}</h2>
            {dag.schedule && <p className="text-xs text-gray-400">{dag.schedule}</p>}
          </div>
          <StatusBadge status={dag.is_active ? 'success' : 'stopped'} />
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={() => setTab(tab === 'editor' ? 'runs' : 'editor')}
            className="btn-secondary text-xs"
          >
            <List size={14} /> {tab === 'editor' ? 'Ver Execuções' : 'Editor'}
          </button>
          <button onClick={() => triggerMutation.mutate()} className="btn-primary text-xs">
            <Play size={14} /> Executar
          </button>
        </div>
      </div>

      {/* Content */}
      {tab === 'editor' ? (
        <div className="flex-1 overflow-hidden">
          <DAGEditor
            dag={dag}
            onSave={(def) => saveMutation.mutate(def)}
            onTrigger={() => triggerMutation.mutate()}
          />
        </div>
      ) : (
        <div className="flex-1 overflow-auto p-6">
          <div className="space-y-2">
            {runs.length === 0 ? (
              <div className="text-center py-12 text-gray-400">Nenhuma execução ainda</div>
            ) : (
              runs.map((run: any) => (
                <div key={run.id} className="card p-4 flex items-center justify-between">
                  <div className="flex items-center gap-3">
                    <StatusBadge status={run.status} />
                    <div>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        {run.triggered_by === 'scheduler' ? 'Automático' : 'Manual'}
                      </p>
                      {run.start_time && (
                        <p className="text-xs text-gray-400">
                          {formatDistanceToNow(new Date(run.start_time), { addSuffix: true, locale: ptBR })}
                        </p>
                      )}
                    </div>
                  </div>
                  {run.end_time && run.start_time && (
                    <span className="text-xs text-gray-400">
                      {Math.round((new Date(run.end_time).getTime() - new Date(run.start_time).getTime()) / 1000)}s
                    </span>
                  )}
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  )
}
