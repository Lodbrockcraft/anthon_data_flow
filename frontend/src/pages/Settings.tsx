import { useThemeStore } from '../store/themeStore'
import { Moon, Sun, Info } from 'lucide-react'

export default function Settings() {
  const { isDark, toggle } = useThemeStore()

  return (
    <div className="max-w-2xl space-y-6">
      <div className="card p-6 space-y-4">
        <h3 className="text-base font-semibold text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-800 pb-3">
          Aparência
        </h3>
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm font-medium text-gray-700 dark:text-gray-300">Tema Escuro</p>
            <p className="text-xs text-gray-400 mt-0.5">Ativar modo escuro na interface</p>
          </div>
          <button
            onClick={toggle}
            className={`relative w-12 h-6 rounded-full transition-colors ${isDark ? 'bg-primary-600' : 'bg-gray-200 dark:bg-gray-700'}`}
          >
            <div className={`absolute top-1 w-4 h-4 bg-white rounded-full shadow transition-transform ${isDark ? 'translate-x-7' : 'translate-x-1'}`} />
          </button>
        </div>
        <div className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-lg">
          {isDark ? <Moon size={18} className="text-primary-400" /> : <Sun size={18} className="text-yellow-500" />}
          <span className="text-sm text-gray-600 dark:text-gray-400">
            {isDark ? 'Modo escuro ativado' : 'Modo claro ativado'}
          </span>
        </div>
      </div>

      <div className="card p-6 space-y-4">
        <h3 className="text-base font-semibold text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-800 pb-3">
          Sobre
        </h3>
        <div className="flex items-start gap-3">
          <Info size={18} className="text-primary-500 mt-0.5 shrink-0" />
          <div className="space-y-1 text-sm text-gray-600 dark:text-gray-400">
            <p><strong className="text-gray-900 dark:text-white">Anthon Data Flow</strong> v1.0.0</p>
            <p>Plataforma enterprise de orquestração e pipelines de dados.</p>
            <p className="mt-2">Funcionalidades:</p>
            <ul className="list-disc list-inside space-y-0.5 ml-2">
              <li>Orquestração de DAGs (estilo Apache Airflow)</li>
              <li>Pipelines low-code Copy Data (estilo Azure Data Factory)</li>
              <li>Editor de Notebooks (estilo Databricks/Synapse)</li>
              <li>Editor de Scripts Python</li>
              <li>Integração com Spark (Local, Databricks, Synapse)</li>
              <li>Conectores: SQL Server, Oracle, MySQL, PostgreSQL, Snowflake, BigQuery, Azure Blob, S3, GCS, SharePoint, REST API</li>
            </ul>
          </div>
        </div>
      </div>

      <div className="card p-6 space-y-4">
        <h3 className="text-base font-semibold text-gray-900 dark:text-white border-b border-gray-200 dark:border-gray-800 pb-3">
          Acesso Padrão
        </h3>
        <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 dark:border-yellow-800 rounded-lg p-3 text-sm text-yellow-800 dark:text-yellow-300">
          <strong>Usuário padrão:</strong> admin / admin<br />
          Altere a senha e a chave SECRET_KEY no arquivo <code className="font-mono bg-yellow-100 dark:bg-yellow-900/40 px-1 rounded">.env</code> para produção.
        </div>
      </div>
    </div>
  )
}
