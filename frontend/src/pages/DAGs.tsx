import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { dagsApi, foldersApi } from '../api'
import { Plus, Play, Trash2, Edit, Search, GitBranch, Calendar, ToggleLeft, ToggleRight } from 'lucide-react'
import StatusBadge from '../components/common/StatusBadge'
import FolderTree, { FolderNode } from '../components/common/FolderTree'
import toast from 'react-hot-toast'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'

export default function DAGs() {
  const [search, setSearch] = useState('')
  const [selectedFolder, setSelectedFolder] = useState<FolderNode | null | undefined>(undefined)
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [newSchedule, setNewSchedule] = useState('')
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data: folders = [] } = useQuery({
    queryKey: ['folders', 'dag'],
    queryFn: () => foldersApi.getAll('dag').then((r) => r.data),
  })

  const { data: dags = [], isLoading } = useQuery({
    queryKey: ['dags', selectedFolder?.id],
    queryFn: () => dagsApi.getAll(selectedFolder?.id).then((r) => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => dagsApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['dags'] })
      toast.success('DAG criada!')
      setShowCreate(false)
      navigate(`/dags/${res.data.id}`)
    },
    onError: () => toast.error('Erro ao criar DAG'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => dagsApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['dags'] }); toast.success('DAG excluída') },
    onError: () => toast.error('Erro ao excluir DAG'),
  })

  const triggerMutation = useMutation({
    mutationFn: (id: number) => dagsApi.trigger(id),
    onSuccess: () => toast.success('DAG iniciada!'),
    onError: () => toast.error('Erro ao iniciar DAG'),
  })

  const toggleMutation = useMutation({
    mutationFn: ({ id, is_active }: { id: number; is_active: boolean }) =>
      dagsApi.update(id, { is_active }),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['dags'] }),
  })

  const filtered = dags.filter((d: any) =>
    d.name.toLowerCase().includes(search.toLowerCase())
  )

  const handleCreate = () => {
    if (!newName.trim()) return
    createMutation.mutate({
      name: newName.trim(),
      schedule: newSchedule || null,
      folder_id: selectedFolder?.id || null,
    })
  }

  const handleCreateFolder = async (parentId: number | null) => {
    const name = prompt('Nome da pasta:')
    if (!name) return
    await foldersApi.create({ name, parent_id: parentId, folder_type: 'dag' })
    qc.invalidateQueries({ queryKey: ['folders'] })
  }

  return (
    <div className="flex gap-6 h-full">
      {/* Sidebar folder tree */}
      <div className="w-56 shrink-0 card p-3 h-fit">
        <FolderTree
          folders={folders}
          selectedId={selectedFolder === undefined ? undefined : selectedFolder?.id ?? null}
          onSelect={(f) => setSelectedFolder(f)}
          onCreateFolder={handleCreateFolder}
        />
      </div>

      {/* Main content */}
      <div className="flex-1 space-y-4">
        <div className="flex items-center justify-between">
          <div className="relative">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
            <input
              className="input pl-9 w-64"
              placeholder="Buscar DAGs..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <button onClick={() => setShowCreate(true)} className="btn-primary">
            <Plus size={16} /> Nova DAG
          </button>
        </div>

        {/* Create modal */}
        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="card w-full max-w-md p-6 space-y-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Nova DAG</h2>
              <div>
                <label className="label">Nome</label>
                <input className="input" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="minha_dag" />
              </div>
              <div>
                <label className="label">Schedule (cron)</label>
                <input className="input" value={newSchedule} onChange={(e) => setNewSchedule(e.target.value)} placeholder="0 * * * * (opcional)" />
              </div>
              <div className="flex gap-2 justify-end">
                <button className="btn-secondary" onClick={() => setShowCreate(false)}>Cancelar</button>
                <button className="btn-primary" onClick={handleCreate} disabled={createMutation.isPending}>
                  Criar
                </button>
              </div>
            </div>
          </div>
        )}

        {/* DAG list */}
        {isLoading ? (
          <div className="text-center py-12 text-gray-400">Carregando...</div>
        ) : filtered.length === 0 ? (
          <div className="card py-16 text-center">
            <GitBranch size={40} className="mx-auto text-gray-300 dark:text-gray-700 mb-3" />
            <p className="text-gray-500 dark:text-gray-400">Nenhuma DAG encontrada</p>
            <button onClick={() => setShowCreate(true)} className="btn-primary mt-4">
              <Plus size={16} /> Criar primeira DAG
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((dag: any) => (
              <div key={dag.id} className="card p-4 flex items-center gap-4 hover:border-primary-200 dark:hover:border-primary-800 transition-colors">
                <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-900/30 flex items-center justify-center shrink-0">
                  <GitBranch size={18} className="text-indigo-600 dark:text-indigo-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <div className="flex items-center gap-2">
                    <span className="font-medium text-gray-900 dark:text-white truncate">{dag.name}</span>
                    <StatusBadge status={dag.is_active ? 'success' : 'stopped'} />
                  </div>
                  {dag.schedule && (
                    <div className="flex items-center gap-1 text-xs text-gray-400 mt-0.5">
                      <Calendar size={11} />
                      {dag.schedule}
                    </div>
                  )}
                </div>
                {dag.last_run && (
                  <div className="text-xs text-gray-400 hidden md:block">
                    {formatDistanceToNow(new Date(dag.last_run), { addSuffix: true, locale: ptBR })}
                  </div>
                )}
                <div className="flex items-center gap-1">
                  <button
                    onClick={() => toggleMutation.mutate({ id: dag.id, is_active: !dag.is_active })}
                    className="p-2 text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                    title={dag.is_active ? 'Desativar' : 'Ativar'}
                  >
                    {dag.is_active ? <ToggleRight size={18} className="text-green-500" /> : <ToggleLeft size={18} />}
                  </button>
                  <button
                    onClick={() => triggerMutation.mutate(dag.id)}
                    className="p-2 text-gray-400 hover:text-green-600 dark:hover:text-green-400 transition-colors"
                    title="Executar agora"
                  >
                    <Play size={16} />
                  </button>
                  <button
                    onClick={() => navigate(`/dags/${dag.id}`)}
                    className="p-2 text-gray-400 hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
                    title="Editar"
                  >
                    <Edit size={16} />
                  </button>
                  <button
                    onClick={() => { if (confirm('Excluir DAG?')) deleteMutation.mutate(dag.id) }}
                    className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                    title="Excluir"
                  >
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
