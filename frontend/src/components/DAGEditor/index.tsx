import { useCallback, useState } from 'react'
import ReactFlow, {
  addEdge, Background, Controls, MiniMap,
  useNodesState, useEdgesState, Connection, Edge,
  BackgroundVariant, Panel,
} from 'reactflow'
import 'reactflow/dist/style.css'
import { Plus, Save, Play, Code2, Terminal, Workflow, Database, Zap, X } from 'lucide-react'
import TaskNode from './TaskNode'
import { useThemeStore } from '../../store/themeStore'
import toast from 'react-hot-toast'

const nodeTypes = { taskNode: TaskNode }

const TASK_TYPES = [
  { type: 'python', label: 'Python', icon: <Code2 size={14} /> },
  { type: 'bash', label: 'Bash', icon: <Terminal size={14} /> },
  { type: 'pipeline', label: 'Pipeline', icon: <Workflow size={14} /> },
  { type: 'sql', label: 'SQL', icon: <Database size={14} /> },
  { type: 'spark', label: 'Spark', icon: <Zap size={14} /> },
]

interface DAGEditorProps {
  dag: any
  onSave: (definition: any) => void
  onTrigger: () => void
}

let nodeId = 100

export default function DAGEditor({ dag, onSave, onTrigger }: DAGEditorProps) {
  const { isDark } = useThemeStore()
  const initialNodes = (dag?.dag_definition?.nodes || []).map((n: any) => ({
    ...n, type: 'taskNode',
  }))
  const [nodes, setNodes, onNodesChange] = useNodesState(initialNodes)
  const [edges, setEdges, onEdgesChange] = useEdgesState(dag?.dag_definition?.edges || [])
  const [selectedNode, setSelectedNode] = useState<any>(null)
  const [editLabel, setEditLabel] = useState('')
  const [editCode, setEditCode] = useState('')

  const onConnect = useCallback(
    (params: Connection | Edge) => setEdges((eds) => addEdge({ ...params, animated: true }, eds)),
    [setEdges]
  )

  const addNode = (taskType: string) => {
    const id = `node_${++nodeId}`
    const label = `${taskType}_task_${nodeId}`
    const newNode = {
      id,
      type: 'taskNode',
      position: { x: 100 + Math.random() * 300, y: 100 + Math.random() * 200 },
      data: { label, task_type: taskType, params: {} },
    }
    setNodes((nds) => [...nds, newNode])
  }

  const onNodeClick = useCallback((_: any, node: any) => {
    setSelectedNode(node)
    setEditLabel(node.data.label)
    setEditCode(node.data.params?.code || '')
  }, [])

  const updateNode = () => {
    setNodes((nds) =>
      nds.map((n) =>
        n.id === selectedNode.id
          ? { ...n, data: { ...n.data, label: editLabel, params: { ...n.data.params, code: editCode } } }
          : n
      )
    )
    setSelectedNode(null)
    toast.success('Task atualizada')
  }

  const handleSave = () => {
    onSave({ nodes, edges })
    toast.success('DAG salva!')
  }

  return (
    <div className="flex h-full">
      {/* Flow canvas */}
      <div className="flex-1 relative">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          onNodesChange={onNodesChange}
          onEdgesChange={onEdgesChange}
          onConnect={onConnect}
          onNodeClick={onNodeClick}
          nodeTypes={nodeTypes}
          fitView
          className={isDark ? 'dark' : ''}
        >
          <Background variant={BackgroundVariant.Dots} color={isDark ? '#374151' : '#e5e7eb'} gap={20} />
          <Controls />
          <MiniMap
            nodeColor={() => '#6366f1'}
            className={isDark ? '!bg-gray-900 !border-gray-700' : ''}
          />
          <Panel position="top-left" className="flex gap-2 flex-wrap">
            {TASK_TYPES.map((t) => (
              <button
                key={t.type}
                onClick={() => addNode(t.type)}
                className="flex items-center gap-1.5 px-3 py-1.5 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg text-xs font-medium text-gray-700 dark:text-gray-300 hover:border-primary-400 shadow-sm transition-colors"
              >
                {t.icon} {t.label}
              </button>
            ))}
          </Panel>
          <Panel position="top-right" className="flex gap-2">
            <button onClick={onTrigger} className="btn-secondary text-xs py-1.5">
              <Play size={14} /> Executar
            </button>
            <button onClick={handleSave} className="btn-primary text-xs py-1.5">
              <Save size={14} /> Salvar
            </button>
          </Panel>
        </ReactFlow>
      </div>

      {/* Node properties panel */}
      {selectedNode && (
        <div className="w-72 border-l border-gray-200 dark:border-gray-800 bg-white dark:bg-gray-900 p-4 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-semibold text-gray-900 dark:text-white">Propriedades</h3>
            <button onClick={() => setSelectedNode(null)} className="text-gray-400 hover:text-gray-600">
              <X size={16} />
            </button>
          </div>
          <div>
            <label className="label">Nome da Task</label>
            <input className="input" value={editLabel} onChange={(e) => setEditLabel(e.target.value)} />
          </div>
          <div>
            <label className="label">Tipo</label>
            <input className="input" value={selectedNode.data.task_type} disabled />
          </div>
          {selectedNode.data.task_type === 'python' && (
            <div>
              <label className="label">Código Python</label>
              <textarea
                className="input font-mono text-xs resize-none"
                rows={8}
                value={editCode}
                onChange={(e) => setEditCode(e.target.value)}
                placeholder="print('Hello!')"
              />
            </div>
          )}
          {selectedNode.data.task_type === 'bash' && (
            <div>
              <label className="label">Comando Bash</label>
              <textarea
                className="input font-mono text-xs resize-none"
                rows={4}
                value={editCode}
                onChange={(e) => setEditCode(e.target.value)}
                placeholder="echo 'Hello!'"
              />
            </div>
          )}
          <button onClick={updateNode} className="btn-primary w-full justify-center text-xs">
            <Save size={14} /> Aplicar
          </button>
          <button
            onClick={() => {
              setNodes((nds) => nds.filter((n) => n.id !== selectedNode.id))
              setEdges((eds) => eds.filter((e) => e.source !== selectedNode.id && e.target !== selectedNode.id))
              setSelectedNode(null)
            }}
            className="btn-danger w-full justify-center text-xs"
          >
            Remover Task
          </button>
        </div>
      )}
    </div>
  )
}
