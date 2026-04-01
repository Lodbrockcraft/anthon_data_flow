const SQL_TYPES = ['sqlserver', 'mysql', 'oracle', 'postgresql', 'snowflake', 'bigquery']
const STORAGE_TYPES = ['azure_blob', 's3', 'gcs']
const FILE_FORMATS = ['csv', 'excel', 'json', 'parquet']

interface DestinationConfigProps {
  connections: any[]
  value: any
  onChange: (v: any) => void
}

export default function DestinationConfig({ connections, value, onChange }: DestinationConfigProps) {
  const isSql = SQL_TYPES.includes(value.destination_type)
  const isStorage = STORAGE_TYPES.includes(value.destination_type)

  const setConfig = (k: string, v: any) =>
    onChange({ destination_config: { ...value.destination_config, [k]: v } })

  return (
    <div className="grid grid-cols-2 gap-6 max-w-3xl">
      <div className="space-y-4 col-span-2 md:col-span-1">
        <h3 className="font-semibold text-gray-900 dark:text-white">Configuração do Destino</h3>
        <div>
          <label className="label">Conexão de Destino</label>
          <select
            className="select"
            value={value.destination_connection_id || ''}
            onChange={(e) => {
              const id = parseInt(e.target.value)
              const selected = connections.find((c) => c.id === id)
              onChange({ destination_connection_id: id, destination_type: selected?.conn_type || '' })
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
              <label className="label">Schema</label>
              <input className="input" placeholder="dbo" value={value.destination_config.schema || ''} onChange={(e) => setConfig('schema', e.target.value)} />
            </div>
            <div>
              <label className="label">Tabela de Destino</label>
              <input className="input" value={value.destination_config.table || ''} onChange={(e) => setConfig('table', e.target.value)} />
            </div>
            <div>
              <label className="label">Modo de Escrita</label>
              <select className="select" value={value.destination_config.mode || 'append'} onChange={(e) => setConfig('mode', e.target.value)}>
                <option value="append">Adicionar (append)</option>
                <option value="overwrite">Substituir (overwrite)</option>
              </select>
            </div>
          </>
        )}

        {isStorage && (
          <>
            <div>
              <label className="label">{value.destination_type === 'azure_blob' ? 'Container' : 'Bucket'}</label>
              <input className="input" value={value.destination_config.container || value.destination_config.bucket || ''} onChange={(e) => setConfig(value.destination_type === 'azure_blob' ? 'container' : 'bucket', e.target.value)} />
            </div>
            <div>
              <label className="label">Caminho do Arquivo de Destino</label>
              <input className="input" placeholder="output/resultado.csv" value={value.destination_config.file_path || ''} onChange={(e) => setConfig('file_path', e.target.value)} />
            </div>
            <div>
              <label className="label">Formato</label>
              <select className="select" value={value.destination_config.format || 'csv'} onChange={(e) => setConfig('format', e.target.value)}>
                {FILE_FORMATS.map((f) => <option key={f} value={f}>{f.toUpperCase()}</option>)}
              </select>
            </div>
          </>
        )}
      </div>
    </div>
  )
}
