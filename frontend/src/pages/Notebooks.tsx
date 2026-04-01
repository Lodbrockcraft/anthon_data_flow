import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { notebooksApi, foldersApi } from '../api'
import { Plus, Trash2, Edit, Search, BookOpen } from 'lucide-react'
import FolderTree, { FolderNode } from '../components/common/FolderTree'
import toast from 'react-hot-toast'

export default function Notebooks() {
  const [search, setSearch] = useState('')
  const [selectedFolder, setSelectedFolder] = useState<FolderNode | null | undefined>(undefined)
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const [newKernel, setNewKernel] = useState('python')
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data: folders = [] } = useQuery({
    queryKey: ['folders', 'notebook'],
    queryFn: () => foldersApi.getAll('notebook').then((r) => r.data),
  })

  const { data: notebooks = [], isLoading } = useQuery({
    queryKey: ['notebooks', selectedFolder?.id],
    queryFn: () => notebooksApi.getAll(selectedFolder?.id).then((r) => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => notebooksApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['notebooks'] })
      toast.success('Notebook criado!')
      setShowCreate(false)
      navigate(`/notebooks/${res.data.id}`)
    },
    onError: () => toast.error('Erro ao criar notebook'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => notebooksApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['notebooks'] }); toast.success('Notebook excluído') },
  })

  const handleCreateFolder = async (parentId: number | null) => {
    const name = prompt('Nome da pasta:')
    if (!name) return
    await foldersApi.create({ name, parent_id: parentId, folder_type: 'notebook' })
    qc.invalidateQueries({ queryKey: ['folders'] })
  }

  const filtered = notebooks.filter((n: any) => n.name.toLowerCase().includes(search.toLowerCase()))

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
            <input className="input pl-9 w-64" placeholder="Buscar notebooks..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button onClick={() => setShowCreate(true)} className="btn-primary">
            <Plus size={16} /> Novo Notebook
          </button>
        </div>

        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="card w-full max-w-md p-6 space-y-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Novo Notebook</h2>
              <div>
                <label className="label">Nome</label>
                <input className="input" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="meu_notebook" />
              </div>
              <div>
                <label className="label">Kernel</label>
                <select className="select" value={newKernel} onChange={(e) => setNewKernel(e.target.value)}>
                  <option value="python">🐍 Python</option>
                  <option value="spark">⚡ Spark</option>
                </select>
              </div>
              <div className="flex gap-2 justify-end">
                <button className="btn-secondary" onClick={() => setShowCreate(false)}>Cancelar</button>
                <button className="btn-primary" onClick={() => createMutation.mutate({ name: newName, kernel: newKernel, folder_id: selectedFolder?.id || null })} disabled={createMutation.isPending || !newName.trim()}>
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
            <BookOpen size={40} className="mx-auto text-gray-300 dark:text-gray-700 mb-3" />
            <p className="text-gray-500 dark:text-gray-400">Nenhum notebook encontrado</p>
            <button onClick={() => setShowCreate(true)} className="btn-primary mt-4">
              <Plus size={16} /> Criar notebook
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {filtered.map((nb: any) => (
              <div key={nb.id} className="card p-4 hover:border-primary-200 dark:hover:border-primary-800 transition-colors cursor-pointer" onClick={() => navigate(`/notebooks/${nb.id}`)}>
                <div className="flex items-start justify-between">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-purple-50 dark:bg-purple-900/30 flex items-center justify-center">
                      <BookOpen size={16} className="text-purple-600 dark:text-purple-400" />
                    </div>
                    <div>
                      <p className="font-medium text-gray-900 dark:text-white text-sm">{nb.name}</p>
                      <p className="text-xs text-gray-400">{nb.kernel === 'spark' ? '⚡ Spark' : '🐍 Python'}</p>
                    </div>
                  </div>
                  <button
                    onClick={(e) => { e.stopPropagation(); if (confirm('Excluir?')) deleteMutation.mutate(nb.id) }}
                    className="p-1.5 text-gray-400 hover:text-red-500 transition-colors"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
                <p className="text-xs text-gray-400 mt-2">
                  {nb.content?.cells?.length || 0} células
                </p>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
