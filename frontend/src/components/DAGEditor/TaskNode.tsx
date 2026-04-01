import { Handle, Position, NodeProps } from 'reactflow'
import { Terminal, Code2, Workflow, Database, Zap } from 'lucide-react'
import clsx from 'clsx'

const taskIcons: Record<string, React.ReactNode> = {
  python: <Code2 size={14} />,
  bash: <Terminal size={14} />,
  pipeline: <Workflow size={14} />,
  sql: <Database size={14} />,
  spark: <Zap size={14} />,
}

const taskColors: Record<string, string> = {
  python: 'bg-blue-50 dark:bg-blue-900/30 border-blue-200 dark:border-blue-800 text-blue-700 dark:text-blue-300',
  bash: 'bg-gray-50 dark:bg-gray-800 border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300',
  pipeline: 'bg-purple-50 dark:bg-purple-900/30 border-purple-200 dark:border-purple-800 text-purple-700 dark:text-purple-300',
  sql: 'bg-green-50 dark:bg-green-900/30 border-green-200 dark:border-green-800 text-green-700 dark:text-green-300',
  spark: 'bg-orange-50 dark:bg-orange-900/30 border-orange-200 dark:border-orange-800 text-orange-700 dark:text-orange-300',
}

export default function TaskNode({ data, selected }: NodeProps) {
  const taskType = data.task_type || 'python'
  const colorClass = taskColors[taskType] || taskColors.python
  const icon = taskIcons[taskType] || taskIcons.python

  return (
    <div
      className={clsx(
        'px-4 py-3 rounded-xl border-2 shadow-sm min-w-[140px] transition-all',
        colorClass,
        selected && 'ring-2 ring-primary-500 ring-offset-1'
      )}
    >
      <Handle type="target" position={Position.Top} className="!bg-primary-500 !border-white !w-3 !h-3" />
      <div className="flex items-center gap-2">
        <div className="shrink-0 opacity-80">{icon}</div>
        <div>
          <p className="text-xs font-semibold leading-tight">{data.label || 'Task'}</p>
          <p className="text-xs opacity-60 capitalize">{taskType}</p>
        </div>
      </div>
      <Handle type="source" position={Position.Bottom} className="!bg-primary-500 !border-white !w-3 !h-3" />
    </div>
  )
}
