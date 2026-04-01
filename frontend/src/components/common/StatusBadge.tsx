import { Loader2 } from 'lucide-react'
import clsx from 'clsx'

interface StatusBadgeProps {
  status: string
  className?: string
}

const statusConfig: Record<string, { label: string; className: string; spin?: boolean }> = {
  pending: { label: 'Pendente', className: 'badge-neutral' },
  running: { label: 'Executando', className: 'badge-info', spin: true },
  success: { label: 'Sucesso', className: 'badge-success' },
  failed: { label: 'Falhou', className: 'badge-error' },
  stopped: { label: 'Parado', className: 'badge-neutral' },
  starting: { label: 'Iniciando', className: 'badge-warning', spin: true },
  error: { label: 'Erro', className: 'badge-error' },
  unknown: { label: 'Desconhecido', className: 'badge-neutral' },
}

export default function StatusBadge({ status, className }: StatusBadgeProps) {
  const config = statusConfig[status] || { label: status, className: 'badge-neutral' }
  return (
    <span className={clsx(config.className, className)}>
      {config.spin && <Loader2 size={10} className="animate-spin mr-1" />}
      {config.label}
    </span>
  )
}
