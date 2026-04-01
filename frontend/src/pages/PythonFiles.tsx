import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { pythonFilesApi, foldersApi } from '../api'
import { Plus, Trash2, Search, FileCode } from 'lucide-react'
import FolderTree, { FolderNode } from '../components/common/FolderTree'
import toast from 'react-hot-toast'

export default function PythonFiles() {
  const [search, setSearch] = useState('')
  const [selectedFolder, setSelectedFolder] = useState<FolderNode | null | undefined>(undefined)
  const [showCreate, setShowCreate] = useState(false)
  const [newName, setNewName] = useState('')
  const navigate = useNavigate()
  const qc = useQueryClient()

  const { data: folders = [] } = useQuery({
    queryKey: ['folders', 'python_file'],
    queryFn: () => foldersApi.getAll('python_file').then((r) => r.data),
  })

  const { data: files = [], isLoading } = useQuery({
    queryKey: ['python-files', selectedFolder?.id],
    queryFn: () => pythonFilesApi.getAll(selectedFolder?.id).then((r) => r.data),
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => pythonFilesApi.create(data),
    onSuccess: (res) => {
      qc.invalidateQueries({ queryKey: ['python-files'] })
      toast.success('Arquivo criado!')
      setShowCreate(false)
      navigate(`/python-files/${res.data.id}`)
    },
    onError: () => toast.error('Erro ao criar arquivo'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => pythonFilesApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['python-files'] }); toast.success('Arquivo excluído') },
  })

  const handleCreateFolder = async (parentId: number | null) => {
    const name = prompt('Nome da pasta:')
    if (!name) return
    await foldersApi.create({ name, parent_id: parentId, folder_type: 'python_file' })
    qc.invalidateQueries({ queryKey: ['folders'] })
  }

  const filtered = files.filter((f: any) => f.name.toLowerCase().includes(search.toLowerCase()))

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
            <input className="input pl-9 w-64" placeholder="Buscar arquivos..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <button onClick={() => setShowCreate(true)} className="btn-primary">
            <Plus size={16} /> Novo Arquivo
          </button>
        </div>

        {showCreate && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50">
            <div className="card w-full max-w-md p-6 space-y-4">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Novo Arquivo Python</h2>
              <div>
                <label className="label">Nome</label>
                <input className="input" value={newName} onChange={(e) => setNewName(e.target.value)} placeholder="script.py" />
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
            <FileCode size={40} className="mx-auto text-gray-300 dark:text-gray-700 mb-3" />
            <p className="text-gray-500 dark:text-gray-400">Nenhum arquivo encontrado</p>
            <button onClick={() => setShowCreate(true)} className="btn-primary mt-4">
              <Plus size={16} /> Criar arquivo
            </button>
          </div>
        ) : (
          <div className="space-y-2">
            {filtered.map((f: any) => (
              <div key={f.id} className="card p-4 flex items-center gap-4 hover:border-primary-200 dark:hover:border-primary-800 transition-colors cursor-pointer" onClick={() => navigate(`/python-files/${f.id}`)}>
                <div className="w-10 h-10 rounded-xl bg-green-50 dark:bg-green-900/30 flex items-center justify-center shrink-0">
                  <FileCode size={18} className="text-green-600 dark:text-green-400" />
                </div>
                <div className="flex-1 min-w-0">
                  <p className="font-medium text-gray-900 dark:text-white truncate">{f.name}</p>
                  <p className="text-xs text-gray-400 mt-0.5">{f.content?.length || 0} caracteres</p>
                </div>
                <button
                  onClick={(e) => { e.stopPropagation(); if (confirm('Excluir?')) deleteMutation.mutate(f.id) }}
                  className="p-2 text-gray-400 hover:text-red-500 transition-colors"
                >
                  <Trash2 size={16} />
                </button>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  )
}
