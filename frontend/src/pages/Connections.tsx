import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { connectionsApi } from '../api'
import { Plus, Trash2, TestTube, Database, Cloud, Globe, CheckCircle, XCircle, Search, Edit, X } from 'lucide-react'
import toast from 'react-hot-toast'

const CONN_TYPES = [
  { value: 'sqlserver', label: 'SQL Server', group: 'SQL' },
  { value: 'mysql', label: 'MySQL', group: 'SQL' },
  { value: 'oracle', label: 'Oracle', group: 'SQL' },
  { value: 'postgresql', label: 'PostgreSQL', group: 'SQL' },
  { value: 'snowflake', label: 'Snowflake', group: 'SQL' },
  { value: 'bigquery', label: 'BigQuery', group: 'SQL' },
  { value: 'azure_blob', label: 'Azure Blob Storage', group: 'Storage' },
  { value: 's3', label: 'AWS S3', group: 'Storage' },
  { value: 'gcs', label: 'Google Cloud Storage', group: 'Storage' },
  { value: 'sharepoint', label: 'SharePoint', group: 'Microsoft' },
  { value: 'rest_api', label: 'REST API', group: 'API' },
  { value: 'soap_api', label: 'SOAP API', group: 'API' },
  { value: 'databricks', label: 'Databricks', group: 'Spark' },
  { value: 'synapse', label: 'Azure Synapse', group: 'Spark' },
]

function ConnectionIcon({ type }: { type: string }) {
  if (['sqlserver', 'mysql', 'oracle', 'postgresql', 'snowflake', 'bigquery'].includes(type))
    return <Database size={18} className="text-blue-500" />
  if (['azure_blob', 's3', 'gcs'].includes(type))
    return <Cloud size={18} className="text-green-500" />
  return <Globe size={18} className="text-purple-500" />
}

const defaultForm = {
  name: '', conn_type: 'sqlserver', host: '', port: '', database: '',
  username: '', password: '', description: '', extra_params: {},
}

export default function Connections() {
  const [search, setSearch] = useState('')
  const [showForm, setShowForm] = useState(false)
  const [editId, setEditId] = useState<number | null>(null)
  const [form, setForm] = useState({ ...defaultForm })
  const [testResults, setTestResults] = useState<Record<number, any>>({})
  const [testingId, setTestingId] = useState<number | null>(null)
  const qc = useQueryClient()

  const { data: connections = [], isLoading } = useQuery({
    queryKey: ['connections'],
    queryFn: () => connectionsApi.getAll().then((r) => r.data),
  })

  const saveMutation = useMutation({
    mutationFn: (data: any) => editId
      ? connectionsApi.update(editId, data)
      : connectionsApi.create(data),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['connections'] })
      toast.success(editId ? 'Conexão atualizada!' : 'Conexão criada!')
      setShowForm(false)
      setForm({ ...defaultForm })
      setEditId(null)
    },
    onError: () => toast.error('Erro ao salvar conexão'),
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => connectionsApi.delete(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['connections'] }); toast.success('Conexão excluída') },
  })

  const handleTest = async (id: number) => {
    setTestingId(id)
    try {
      const res = await connectionsApi.test(id)
      setTestResults((prev) => ({ ...prev, [id]: res.data }))
      if (res.data.success) toast.success('Conexão bem-sucedida!')
      else toast.error(`Falha: ${res.data.message}`)
    } finally {
      setTestingId(null)
    }
  }

  const openEdit = (conn: any) => {
    setForm({ ...defaultForm, ...conn, port: conn.port?.toString() || '' })
    setEditId(conn.id)
    setShowForm(true)
  }

  const setField = (k: string, v: any) => setForm((prev) => ({ ...prev, [k]: v }))

  const handleSubmit = () => {
    const payload = {
      ...form,
      port: form.port ? parseInt(form.port) : null,
    }
    saveMutation.mutate(payload)
  }

  const filtered = connections.filter((c: any) =>
    c.name.toLowerCase().includes(search.toLowerCase()) ||
    c.conn_type.toLowerCase().includes(search.toLowerCase())
  )

  const sqlTypes = ['sqlserver', 'mysql', 'oracle', 'postgresql', 'snowflake', 'bigquery']
  const isSql = sqlTypes.includes(form.conn_type)
  const isStorage = ['azure_blob', 's3', 'gcs'].includes(form.conn_type)

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="relative">
          <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
          <input className="input pl-9 w-64" placeholder="Buscar conexões..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
        <button onClick={() => { setForm({ ...defaultForm }); setEditId(null); setShowForm(true) }} className="btn-primary">
          <Plus size={16} /> Nova Conexão
        </button>
      </div>

      {/* Form modal */}
      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card w-full max-w-lg p-6 space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">
                {editId ? 'Editar Conexão' : 'Nova Conexão'}
              </h2>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div className="col-span-2">
                <label className="label">Nome</label>
                <input className="input" value={form.name} onChange={(e) => setField('name', e.target.value)} placeholder="minha_conexao" />
              </div>
              <div className="col-span-2">
                <label className="label">Tipo</label>
                <select className="select" value={form.conn_type} onChange={(e) => setField('conn_type', e.target.value)}>
                  {['SQL', 'Storage', 'Microsoft', 'API', 'Spark'].map((group) => (
                    <optgroup key={group} label={group}>
                      {CONN_TYPES.filter((t) => t.group === group).map((t) => (
                        <option key={t.value} value={t.value}>{t.label}</option>
                      ))}
                    </optgroup>
                  ))}
                </select>
              </div>
              {(isSql || isStorage || form.conn_type === 'sharepoint') && (
                <>
                  <div className="col-span-2">
                    <label className="label">{isSql ? 'Host / Servidor' : isStorage ? 'Account Name / Endpoint' : 'URL do Site'}</label>
                    <input className="input" value={form.host} onChange={(e) => setField('host', e.target.value)} />
                  </div>
                  {isSql && (
                    <>
                      <div>
                        <label className="label">Porta</label>
                        <input className="input" type="number" value={form.port} onChange={(e) => setField('port', e.target.value)} />
                      </div>
                      <div>
                        <label className="label">Database</label>
                        <input className="input" value={form.database} onChange={(e) => setField('database', e.target.value)} />
                      </div>
                    </>
                  )}
                  <div>
                    <label className="label">{isStorage ? 'Access Key / Account Key' : 'Usuário'}</label>
                    <input className="input" value={form.username} onChange={(e) => setField('username', e.target.value)} />
                  </div>
                  <div>
                    <label className="label">Senha / Secret Key</label>
                    <input className="input" type="password" value={form.password} onChange={(e) => setField('password', e.target.value)} />
                  </div>
                </>
              )}
              {['rest_api', 'soap_api'].includes(form.conn_type) && (
                <div className="col-span-2">
                  <label className="label">Base URL</label>
                  <input className="input" value={form.host} onChange={(e) => setField('host', e.target.value)} placeholder="https://api.exemplo.com" />
                </div>
              )}
              <div className="col-span-2">
                <label className="label">Descrição</label>
                <input className="input" value={form.description} onChange={(e) => setField('description', e.target.value)} />
              </div>
            </div>
            <div className="flex gap-2 justify-end pt-2">
              <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancelar</button>
              <button className="btn-primary" onClick={handleSubmit} disabled={saveMutation.isPending || !form.name.trim()}>
                {saveMutation.isPending ? 'Salvando...' : 'Salvar'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Connection list */}
      {isLoading ? (
        <div className="text-center py-12 text-gray-400">Carregando...</div>
      ) : filtered.length === 0 ? (
        <div className="card py-16 text-center">
          <Database size={40} className="mx-auto text-gray-300 dark:text-gray-700 mb-3" />
          <p className="text-gray-500 dark:text-gray-400">Nenhuma conexão configurada</p>
        </div>
      ) : (
        <div className="space-y-2">
          {filtered.map((conn: any) => (
            <div key={conn.id} className="card p-4 flex items-center gap-4">
              <div className="w-10 h-10 rounded-xl bg-gray-50 dark:bg-gray-800 flex items-center justify-center shrink-0">
                <ConnectionIcon type={conn.conn_type} />
              </div>
              <div className="flex-1 min-w-0">
                <div className="flex items-center gap-2">
                  <span className="font-medium text-gray-900 dark:text-white truncate">{conn.name}</span>
                  <span className="text-xs text-gray-400 bg-gray-100 dark:bg-gray-800 px-1.5 py-0.5 rounded">{conn.conn_type}</span>
                </div>
                {conn.host && (
                  <p className="text-xs text-gray-400 truncate mt-0.5">{conn.host}{conn.port ? `:${conn.port}` : ''}{conn.database ? `/${conn.database}` : ''}</p>
                )}
              </div>
              {testResults[conn.id] && (
                <div className={`flex items-center gap-1 text-xs ${testResults[conn.id].success ? 'text-green-500' : 'text-red-500'}`}>
                  {testResults[conn.id].success ? <CheckCircle size={14} /> : <XCircle size={14} />}
                  {testResults[conn.id].success ? 'OK' : 'Falhou'}
                </div>
              )}
              <div className="flex items-center gap-1">
                <button
                  onClick={() => handleTest(conn.id)}
                  disabled={testingId === conn.id}
                  className="p-2 text-gray-400 hover:text-blue-500 transition-colors"
                  title="Testar conexão"
                >
                  <TestTube size={16} />
                </button>
                <button onClick={() => openEdit(conn)} className="p-2 text-gray-400 hover:text-primary-600 transition-colors" title="Editar">
                  <Edit size={16} />
                </button>
                <button onClick={() => { if (confirm('Excluir conexão?')) deleteMutation.mutate(conn.id) }} className="p-2 text-gray-400 hover:text-red-500 transition-colors">
                  <Trash2 size={16} />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
