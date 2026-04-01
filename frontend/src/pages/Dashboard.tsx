import { useQuery } from '@tanstack/react-query'
import { dashboardApi } from '../api'
import { GitBranch, Workflow, BookOpen, FileCode, TrendingUp, Activity } from 'lucide-react'
import StatusBadge from '../components/common/StatusBadge'
import { formatDistanceToNow } from 'date-fns'
import { ptBR } from 'date-fns/locale'

function StatCard({ label, value, icon, color }: { label: string; value: number; icon: React.ReactNode; color: string }) {
  return (
    <div className="card p-5 flex items-center gap-4">
      <div className={`w-12 h-12 rounded-xl flex items-center justify-center ${color}`}>
        {icon}
      </div>
      <div>
        <p className="text-2xl font-bold text-gray-900 dark:text-white">{value}</p>
        <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
      </div>
    </div>
  )
}

export default function Dashboard() {
  const { data, isLoading } = useQuery({
    queryKey: ['dashboard-stats'],
    queryFn: () => dashboardApi.getStats().then((r) => r.data),
    refetchInterval: 30_000,
  })

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="text-gray-400 dark:text-gray-600">Carregando...</div>
      </div>
    )
  }

  const counts = data?.counts || {}
  const activity = data?.recent_activity || []

  return (
    <div className="space-y-6">
      {/* Stats */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <StatCard
          label="DAGs"
          value={counts.dags || 0}
          icon={<GitBranch size={22} className="text-indigo-600" />}
          color="bg-indigo-50 dark:bg-indigo-900/30"
        />
        <StatCard
          label="Pipelines"
          value={counts.pipelines || 0}
          icon={<Workflow size={22} className="text-blue-600" />}
          color="bg-blue-50 dark:bg-blue-900/30"
        />
        <StatCard
          label="Notebooks"
          value={counts.notebooks || 0}
          icon={<BookOpen size={22} className="text-purple-600" />}
          color="bg-purple-50 dark:bg-purple-900/30"
        />
        <StatCard
          label="Python Files"
          value={counts.python_files || 0}
          icon={<FileCode size={22} className="text-green-600" />}
          color="bg-green-50 dark:bg-green-900/30"
        />
      </div>

      {/* Metrics row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <TrendingUp size={16} className="text-green-500" />
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Taxa de Sucesso (30 dias)</h3>
          </div>
          <div className="flex items-end gap-3">
            <span className="text-3xl font-bold text-gray-900 dark:text-white">{data?.success_rate || 0}%</span>
            <span className="text-sm text-gray-500 mb-1">{data?.total_runs_30d || 0} execuções</span>
          </div>
          <div className="mt-3 h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-green-500 rounded-full transition-all"
              style={{ width: `${data?.success_rate || 0}%` }}
            />
          </div>
        </div>

        <div className="card p-5">
          <div className="flex items-center gap-2 mb-3">
            <Activity size={16} className="text-primary-500" />
            <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">DAGs Ativos</h3>
          </div>
          <div className="flex items-end gap-3">
            <span className="text-3xl font-bold text-gray-900 dark:text-white">{counts.active_dags || 0}</span>
            <span className="text-sm text-gray-500 mb-1">de {counts.dags || 0} total</span>
          </div>
          <div className="mt-3 h-2 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
            <div
              className="h-full bg-primary-500 rounded-full transition-all"
              style={{ width: counts.dags ? `${(counts.active_dags / counts.dags) * 100}%` : '0%' }}
            />
          </div>
        </div>
      </div>

      {/* Recent Activity */}
      <div className="card">
        <div className="px-5 py-4 border-b border-gray-200 dark:border-gray-800">
          <h3 className="text-sm font-semibold text-gray-700 dark:text-gray-300">Atividade Recente</h3>
        </div>
        <div className="divide-y divide-gray-100 dark:divide-gray-800">
          {activity.length === 0 ? (
            <div className="px-5 py-8 text-center text-sm text-gray-400 dark:text-gray-600">
              Nenhuma execução recente
            </div>
          ) : (
            activity.map((item: any, i: number) => (
              <div key={i} className="flex items-center justify-between px-5 py-3">
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-gray-100 dark:bg-gray-800 flex items-center justify-center">
                    {item.type === 'dag'
                      ? <GitBranch size={14} className="text-indigo-500" />
                      : <Workflow size={14} className="text-blue-500" />
                    }
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-900 dark:text-white">{item.name}</p>
                    <p className="text-xs text-gray-400 dark:text-gray-600 capitalize">{item.type}</p>
                  </div>
                </div>
                <div className="flex items-center gap-3">
                  <StatusBadge status={item.status} />
                  {item.start_time && (
                    <span className="text-xs text-gray-400">
                      {formatDistanceToNow(new Date(item.start_time), { addSuffix: true, locale: ptBR })}
                    </span>
                  )}
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  )
}
