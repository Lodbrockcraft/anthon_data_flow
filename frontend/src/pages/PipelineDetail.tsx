import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { pipelinesApi } from '../api'
import PipelineBuilder from '../components/PipelineBuilder'
import { ArrowLeft } from 'lucide-react'
import toast from 'react-hot-toast'

export default function PipelineDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const pipelineId = parseInt(id!)

  const { data: pipeline, isLoading } = useQuery({
    queryKey: ['pipeline', pipelineId],
    queryFn: () => pipelinesApi.getOne(pipelineId).then((r) => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data: any) => pipelinesApi.update(pipelineId, data),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['pipeline', pipelineId] }),
  })

  const runMutation = useMutation({
    mutationFn: () => pipelinesApi.run(pipelineId),
    onSuccess: () => toast.success('Pipeline iniciada!'),
    onError: () => toast.error('Erro ao iniciar pipeline'),
  })

  if (isLoading) return <div className="text-center py-12 text-gray-400">Carregando...</div>
  if (!pipeline) return <div className="text-center py-12 text-gray-400">Pipeline não encontrada</div>

  return (
    <div className="flex flex-col h-full -m-6 overflow-hidden">
      <div className="flex items-center gap-3 px-6 py-3 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <button onClick={() => navigate('/pipelines')} className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
          <ArrowLeft size={18} />
        </button>
        <h2 className="font-semibold text-gray-900 dark:text-white">{pipeline.name}</h2>
      </div>
      <div className="flex-1 overflow-auto">
        <PipelineBuilder
          pipeline={pipeline}
          onSave={(data) => saveMutation.mutate(data)}
          onRun={() => runMutation.mutate()}
        />
      </div>
    </div>
  )
}
