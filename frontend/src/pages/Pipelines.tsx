import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { pipelinesApi, foldersApi } from '../api'
import { Plus, Play, Trash2, Edit, Search, Workflow } from 'lucide-react'
import StatusBadge from '../components/common/StatusBadge'
import FolderTree, { FolderNode } from '../components/common/FolderTree'
import toast from 'react-hot-toast'

export default function Pipelines() {
  const [search, setSearch] = useState('')
  const [selectedFolder, setSelectedFolder] = useState<FolderNode | null | undefined>(undefined)
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data: folders = [] } = useQuery({
    queryKey: ['folders', 'pipeline'],
    queryFn: () => foldersApi.getAll('pipeline').then((r) => r.data),
  })

  const { data: pipelines = [], isLoading } = useQuery({
    queryKey: ['pipelines', selectedFolder?.id],
    queryFn: () => pipelinesApi.getAll(selectedFolder?.id).then((r) => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => pipelinesApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['pipelines'] })
      toast.success('Pipeline criada!')
      setShowCreate(false)
      navigate(`/pipelines/${res.data.id}`)
    },
    onError: () => toast.error('Erro ao criar pipeline'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => pipelinesApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['pipelines'] }); toast.success('Pipeline excluída') },
  })

  const runMutation = useMutation({
    mutationFn: (id: number) => pipelinesApi.run(id),
    onSuccess: () => toast.success('Pipeline iniciada!'),
    onError: () => toast.error('Erro ao iniciar pipeline'),
  })

  const handleCreateFolder = async (parentId: number | null) => {
    const name = prompt('Nome da pasta:')
    if (!name) return
    await foldersApi.create({ name, parent_id: parentId, folder_type: 'pipeline' })
    qc.invalidateQueries({ queryKey: ['folders'] })
  }

  const filtered = pipelines.filter((p: any) => p.name.toLowerCase().includes(search.toLowerCase()))

  return (
    <div className="flex gap-6 h-full">
      <div className="w-56 shrink-0 card p-3 h-fit">
        <FolderTree
          folders={folders}
          selectedId={selectedFolder === undefined ? undefined : selectedFolder?.id ?? null}
          onSelect={(f) => setSelectedFolder(f)}
          onCreateFolder={handleCreateFolder}
        />
      </div>

      <div className="flex-1 space-y-4">
        <div className="flex items-center justify-between">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input className="input pl-9 w-64" placeholder="Buscar pipelines..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button onClick={() => setShowCreate(true)} className="btn-primary">
            <Plus size={16} /> Nova Pipeline
          </button>
        </div>

        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="card w-full max-w-md p-6 space-y-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Nova Pipeline</h2>
              <div>
                <label className="label">Nome</label>
                <input className="input" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="minha_pipeline" />
              </div>
              <div className="flex gap-2 justify-end">
                <button className="btn-secondary" onClick={() => setShowCreate(false)}>Cancelar</button>
                <button className="btn-primary" onClick={() => createMutation.mutate({ name: newName, folder_id: selectedFolder?.id || null })} disabled={createMutation.isPending || !newName.trim()}>
                  Criar
                </button>
              </div>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Carregando...</div>
        ) : filtered.length === 0 ? (
          <div className="card py-16 text-center">
            <Workflow size={40} className="mx-auto text-gray-300 dark:text-gray-700 mb-3" />
            <p className="text-gray-500 dark:text-gray-400">Nenhuma pipeline encontrada</p>
            <button onClick={() => setShowCreate(true)} className="btn-primary mt-4">
              <Plus size={16} /> Criar pipeline
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((p: any) => (
              <div key={p.id} className="card p-4 flex items-center gap-4 hover:border-primary-200 dark:hover:border-primary-800 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-purple-50 dark:bg-purple-900/30 flex items-center justify-center shrink-0">
                  <Workflow size={18} className="text-purple-600 dark:text-purple-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900 dark:text-white truncate">{p.name}</span>
                    <StatusBadge status={p.is_active ? 'success' : 'stopped'} />
                  </div>
                  <p className="text-xs text-gray-400 mt-0.5">
                    {p.source_type && p.destination_type
                      ? `${p.source_type} → ${p.destination_type}`
                      : 'Pipeline não configurada'}
                  </p>
                </div>
                <div className="flex items-center gap-1">
                  <button onClick={() => runMutation.mutate(p.id)} className="p-2 text-gray-400 hover:text-green-600 transition-colors" title="Executar">
                    <Play size={16} />
                  </button>
                  <button onClick={() => navigate(`/pipelines/${p.id}`)} className="p-2 text-gray-400 hover:text-primary-600 transition-colors" title="Configurar">
                    <Edit size={16} />
                  </button>
                  <button onClick={() => { if (confirm('Excluir?')) deleteMutation.mutate(p.id) }} className="p-2 text-gray-400 hover:text-red-500 transition-colors">
                    <Trash2 size={16} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
