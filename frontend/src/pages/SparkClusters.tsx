import { useState } from 'react'
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { sparkApi } from '../api'
import { Zap, Plus, Play, Square, Trash2, X } from 'lucide-react'
import StatusBadge from '../components/common/StatusBadge'
import toast from 'react-hot-toast'

const CLUSTER_TYPES = [
  { value: 'local', label: '💻 Local (PySpark)' },
  { value: 'databricks', label: '🔷 Databricks' },
  { value: 'synapse', label: '🔵 Azure Synapse' },
]

const defaultForm = { name: '', cluster_type: 'local', config: {}, is_default: false }

export default function SparkClusters() {
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({ ...defaultForm })
  const qc = useQueryClient()

  const { data: clusters = [], isLoading } = useQuery({
    queryKey: ['spark-clusters'],
    queryFn: () => sparkApi.getClusters().then((r) => r.data),
    refetchInterval: 15_000,
  })

  const createMutation = useMutation({
    mutationFn: (data: any) => sparkApi.createCluster(data),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spark-clusters'] }); toast.success('Cluster criado!'); setShowForm(false) },
  })

  const startMutation = useMutation({
    mutationFn: (id: number) => sparkApi.startCluster(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spark-clusters'] }); toast.success('Cluster iniciado!') },
    onError: (e: any) => toast.error(e.response?.data?.detail || 'Erro ao iniciar cluster'),
  })

  const stopMutation = useMutation({
    mutationFn: (id: number) => sparkApi.stopCluster(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spark-clusters'] }); toast.success('Cluster parado') },
  })

  const deleteMutation = useMutation({
    mutationFn: (id: number) => sparkApi.deleteCluster(id),
    onSuccess: () => { qc.invalidateQueries({ queryKey: ['spark-clusters'] }); toast.success('Cluster excluído') },
  })

  const setConfig = (k: string, v: any) => setForm((prev) => ({ ...prev, config: { ...prev.config, [k]: v } }))

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Spark Clusters</h2>
        <button onClick={() => { setForm({ ...defaultForm }); setShowForm(true) }} className="btn-primary">
          <Plus size={16} /> Novo Cluster
        </button>
      </div>

      {showForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 p-4">
          <div className="card w-full max-w-lg p-6 space-y-4">
            <div className="flex items-center justify-between">
              <h2 className="text-lg font-semibold text-gray-900 dark:text-white">Configurar Cluster Spark</h2>
              <button onClick={() => setShowForm(false)} className="text-gray-400 hover:text-gray-600"><X size={18} /></button>
            </div>
            <div>
              <label className="label">Nome</label>
              <input className="input" value={form.name} onChange={(e) => setForm((p) => ({ ...p, name: e.target.value }))} placeholder="meu_cluster" />
            </div>
            <div>
              <label className="label">Tipo</label>
              <select className="select" value={form.cluster_type} onChange={(e) => setForm((p) => ({ ...p, cluster_type: e.target.value }))}>
                {CLUSTER_TYPES.map((t) => <option key={t.value} value={t.value}>{t.label}</option>)}
              </select>
            </div>
            {form.cluster_type === 'local' && (
              <>
                <div>
                  <label className="label">Master</label>
                  <input className="input" defaultValue="local[*]" onChange={(e) => setConfig('master', e.target.value)} placeholder="local[*]" />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="label">Driver Memory</label>
                    <input className="input" defaultValue="2g" onChange={(e) => setConfig('driver_memory', e.target.value)} />
                  </div>
                  <div>
                    <label className="label">Executor Memory</label>
                    <input className="input" defaultValue="2g" onChange={(e) => setConfig('executor_memory', e.target.value)} />
                  </div>
                </div>
              </>
            )}
            {form.cluster_type === 'databricks' && (
              <>
                <div>
                  <label className="label">Host</label>
                  <input className="input" placeholder="https://adb-xxx.azuredatabricks.net" onChange={(e) => setConfig('host', e.target.value)} />
                </div>
                <div>
                  <label className="label">Token</label>
                  <input className="input" type="password" onChange={(e) => setConfig('token', e.target.value)} />
                </div>
                <div>
                  <label className="label">Cluster ID</label>
                  <input className="input" placeholder="0101-xxxx-xxxx" onChange={(e) => setConfig('cluster_id', e.target.value)} />
                </div>
              </>
            )}
            {form.cluster_type === 'synapse' && (
              <>
                <div>
                  <label className="label">Workspace URL</label>
                  <input className="input" placeholder="https://xxx.dev.azuresynapse.net" onChange={(e) => setConfig('workspace_url', e.target.value)} />
                </div>
                <div>
                  <label className="label">Spark Pool Name</label>
                  <input className="input" onChange={(e) => setConfig('spark_pool', e.target.value)} />
                </div>
              </>
            )}
            <label className="flex items-center gap-2 cursor-pointer">
              <input type="checkbox" checked={form.is_default} onChange={(e) => setForm((p) => ({ ...p, is_default: e.target.checked }))} className="rounded" />
              <span className="text-sm text-gray-700 dark:text-gray-300">Definir como padrão</span>
            </label>
            <div className="flex gap-2 justify-end">
              <button className="btn-secondary" onClick={() => setShowForm(false)}>Cancelar</button>
              <button className="btn-primary" onClick={() => createMutation.mutate(form)} disabled={createMutation.isPending || !form.name.trim()}>
                Criar Cluster
              </button>
            </div>
          </div>
        </div>
      )}

      {isLoading ? (
        <div className="text-center py-12 text-gray-400">Carregando...</div>
      ) : clusters.length === 0 ? (
        <div className="card py-16 text-center">
          <Zap size={40} className="mx-auto text-gray-300 dark:text-gray-700 mb-3" />
          <p className="text-gray-500 dark:text-gray-400">Nenhum cluster configurado</p>
          <button onClick={() => setShowForm(true)} className="btn-primary mt-4">
            <Plus size={16} /> Criar primeiro cluster
          </button>
        </div>
      ) : (
        <div className="space-y-3">
          {clusters.map((cluster: any) => (
            <div key={cluster.id} className="card p-5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-11 h-11 rounded-xl bg-orange-50 dark:bg-orange-900/30 flex items-center justify-center">
                    <Zap size={20} className="text-orange-500" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-medium text-gray-900 dark:text-white">{cluster.name}</span>
                      {cluster.is_default && <span className="badge-info text-xs px-2">Padrão</span>}
                    </div>
                    <p className="text-xs text-gray-400 mt-0.5 capitalize">
                      {CLUSTER_TYPES.find((t) => t.value === cluster.cluster_type)?.label || cluster.cluster_type}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={cluster.status} />
                  <div className="flex items-center gap-1">
                    {cluster.status !== 'running' ? (
                      <button onClick={() => startMutation.mutate(cluster.id)} className="p-2 text-gray-400 hover:text-green-500 transition-colors" title="Iniciar">
                        <Play size={16} />
                      </button>
                    ) : (
                      <button onClick={() => stopMutation.mutate(cluster.id)} className="p-2 text-gray-400 hover:text-red-500 transition-colors" title="Parar">
                        <Square size={16} />
                      </button>
                    )}
                    <button onClick={() => { if (confirm('Excluir cluster?')) deleteMutation.mutate(cluster.id) }} className="p-2 text-gray-400 hover:text-red-500 transition-colors">
                      <Trash2 size={16} />
                    </button>
                  </div>
                </div>
              </div>
              {cluster.cluster_type === 'local' && cluster.config && (
                <div className="mt-3 flex gap-4 text-xs text-gray-400">
                  <span>Master: {cluster.config.master || 'local[*]'}</span>
                  <span>Driver: {cluster.config.driver_memory || '2g'}</span>
                  <span>Executor: {cluster.config.executor_memory || '2g'}</span>
                </div>
              )}
            </div>
          ))}
        </div>
      )}
    </div>
  )
}
