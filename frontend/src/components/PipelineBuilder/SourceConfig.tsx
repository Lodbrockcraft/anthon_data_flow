const SQL_TYPES = ['sqlserver', 'mysql', 'oracle', 'postgresql', 'snowflake', 'bigquery']
const STORAGE_TYPES = ['azure_blob', 's3', 'gcs']
const OTHER_TYPES = ['sharepoint', 'rest_api', 'soap_api']
const FILE_FORMATS = ['csv', 'excel', 'json', 'parquet', 'txt']

interface SourceConfigProps {
  connections: any[]
  value: any
  onChange: (v: any) => void
}

export default function SourceConfig({ connections, value, onChange }: SourceConfigProps) {
  const conn = connections.find((c) => c.id === value.source_connection_id)
  const isSql = SQL_TYPES.includes(value.source_type)
  const isStorage = STORAGE_TYPES.includes(value.source_type)
  const isSharepoint = value.source_type === 'sharepoint'
  const isApi = ['rest_api', 'soap_api'].includes(value.source_type)

  const setConfig = (k: string, v: any) =>
    onChange({ source_config: { ...value.source_config, [k]: v } })

  return (
    <div className="grid grid-cols-2 gap-6 max-w-3xl">
      <div className="space-y-4 col-span-2 md:col-span-1">
        <h3 className="font-semibold text-gray-900 dark:text-white">Configuração da Origem</h3>
        <div>
          <label className="label">Conexão de Origem</label>
          <select
            className="select"
            value={value.source_connection_id || ''}
            onChange={(e) => {
              const id = parseInt(e.target.value)
              const selected = connections.find((c) => c.id === id)
              onChange({ source_connection_id: id, source_type: selected?.conn_type || '' })
            }}
          >
            <option value="">Selecione uma conexão...</option>
            {connections.map((c) => (
              <option key={c.id} value={c.id}>{c.name} ({c.conn_type})</option>
            ))}
          </select>
        </div>

        {isSql && (
          <>
            <div>
              <label className="label">Modo</label>
              <select className="select" value={value.source_config.mode || 'table'} onChange={(e) => setConfig('mode', e.target.value)}>
                <option value="table">Tabela</option>
                <option value="query">Query SQL</option>
              </select>
            </div>
            {(value.source_config.mode || 'table') === 'table' ? (
              <>
                <div>
                  <label className="label">Schema</label>
                  <input className="input" placeholder="dbo" value={value.source_config.schema || ''} onChange={(e) => setConfig('schema', e.target.value)} />
                </div>
                <div>
                  <label className="label">Tabela</label>
                  <input className="input" placeholder="minha_tabela" value={value.source_config.table || ''} onChange={(e) => setConfig('table', e.target.value)} />
                </div>
              </>
            ) : (
              <div>
                <label className="label">Query SQL</label>
                <textarea className="input font-mono text-xs" rows={5} placeholder="SELECT * FROM tabela WHERE ..." value={value.source_config.query || ''} onChange={(e) => setConfig('query', e.target.value)} />
              </div>
            )}
          </>
        )}

        {isStorage && (
          <>
            <div>
              <label className="label">{value.source_type === 'azure_blob' ? 'Container' : 'Bucket'}</label>
              <input className="input" value={value.source_config.container || value.source_config.bucket || ''} onChange={(e) => setConfig(value.source_type === 'azure_blob' ? 'container' : 'bucket', e.target.value)} />
            </div>
            <div>
              <label className="label">Caminho do Arquivo</label>
              <input className="input" placeholder="pasta/arquivo.csv" value={value.source_config.file_path || ''} onChange={(e) => setConfig('file_path', e.target.value)} />
            </div>
            <div>
              <label className="label">Formato</label>
              <select className="select" value={value.source_config.format || 'csv'} onChange={(e) => setConfig('format', e.target.value)}>
                {FILE_FORMATS.map((f) => <option key={f} value={f}>{f.toUpperCase()}</option>)}
              </select>
            </div>
            {(value.source_config.format || 'csv') === 'csv' && (
              <div>
                <label className="label">Delimitador</label>
                <input className="input w-24" placeholder="," value={value.source_config.delimiter || ','} onChange={(e) => setConfig('delimiter', e.target.value)} />
              </div>
            )}
          </>
        )}

        {isSharepoint && (
          <>
            <div>
              <label className="label">Tipo de Fonte</label>
              <select className="select" value={value.source_config.source_type || 'list'} onChange={(e) => setConfig('source_type', e.target.value)}>
                <option value="list">Lista do SharePoint</option>
                <option value="file">Arquivo</option>
              </select>
            </div>
            {value.source_config.source_type === 'list' ? (
              <div>
                <label className="label">Nome da Lista</label>
                <input className="input" value={value.source_config.list_name || ''} onChange={(e) => setConfig('list_name', e.target.value)} />
              </div>
            ) : (
              <div>
                <label className="label">Caminho do Arquivo</label>
                <input className="input" placeholder="/sites/MySite/Docs/file.csv" value={value.source_config.file_path || ''} onChange={(e) => setConfig('file_path', e.target.value)} />
              </div>
            )}
          </>
        )}

        {isApi && (
          <>
            <div>
              <label className="label">Endpoint</label>
              <input className="input" placeholder="/api/data" value={value.source_config.endpoint || ''} onChange={(e) => setConfig('endpoint', e.target.value)} />
            </div>
            <div>
              <label className="label">Método</label>
              <select className="select" value={value.source_config.method || 'GET'} onChange={(e) => setConfig('method', e.target.value)}>
                <option>GET</option><option>POST</option>
              </select>
            </div>
            <div>
              <label className="label">Caminho dos dados no JSON (ex: data.items)</label>
              <input className="input" placeholder="data" value={value.source_config.data_path || ''} onChange={(e) => setConfig('data_path', e.target.value)} />
            </div>
          </>
        )}
      </div>
    </div>
  )
}
