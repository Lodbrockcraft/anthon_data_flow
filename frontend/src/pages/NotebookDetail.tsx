import { useParams, useNavigate } from 'react-router-dom'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { notebooksApi } from '../api'
import NotebookEditor from '../components/NotebookEditor'
import { ArrowLeft } from 'lucide-react'

export default function NotebookDetail() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const qc = useQueryClient()
  const nbId = parseInt(id!)

  const { data: notebook, isLoading } = useQuery({
    queryKey: ['notebook', nbId],
    queryFn: () => notebooksApi.getOne(nbId).then((r) => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (content: any) => notebooksApi.update(nbId, { content }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notebook', nbId] }),
  })

  if (isLoading) return <div className="text-center py-12 text-gray-400">Carregando...</div>
  if (!notebook) return <div className="text-center py-12 text-gray-400">Notebook não encontrado</div>

  return (
    <div className="flex flex-col h-full -m-6 overflow-hidden">
      <div className="flex items-center gap-3 px-6 py-3 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
        <button onClick={() => navigate('/notebooks')} className="p-1.5 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300">
          <ArrowLeft size={18} />
        </button>
        <h2 className="font-semibold text-gray-900 dark:text-white">{notebook.name}</h2>
      </div>
      <div className="flex-1 overflow-hidden">
        <NotebookEditor
          notebook={notebook}
          onSave={(content) => saveMutation.mutate(content)}
        />
      </div>
    </div>
  )
}
