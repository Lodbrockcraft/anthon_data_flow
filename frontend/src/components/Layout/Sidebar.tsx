import { NavLink, useLocation } from 'react-router-dom'
import {
  LayoutDashboard, GitBranch, Workflow, BookOpen,
  FileCode, Database, Zap, Settings, ChevronDown, ChevronRight,
  Layers
} from 'lucide-react'
import { useState } from 'react'
import clsx from 'clsx'

interface NavItem {
  label: string
  to: string
  icon: React.ReactNode
}

interface NavSection {
  title: string
  items: NavItem[]
}

const navSections: NavSection[] = [
  {
    title: 'Orquestração',
    items: [
      { label: 'Dashboard', to: '/', icon: <LayoutDashboard size={16} /> },
      { label: 'DAGs', to: '/dags', icon: <GitBranch size={16} /> },
    ],
  },
  {
    title: 'Pipelines de Dados',
    items: [
      { label: 'Copy Data', to: '/pipelines', icon: <Workflow size={16} /> },
    ],
  },
  {
    title: 'Desenvolvimento',
    items: [
      { label: 'Notebooks', to: '/notebooks', icon: <BookOpen size={16} /> },
      { label: 'Python Files', to: '/python-files', icon: <FileCode size={16} /> },
    ],
  },
  {
    title: 'Infraestrutura',
    items: [
      { label: 'Conexões', to: '/connections', icon: <Database size={16} /> },
      { label: 'Spark Clusters', to: '/spark', icon: <Zap size={16} /> },
    ],
  },
  {
    title: 'Sistema',
    items: [
      { label: 'Configurações', to: '/settings', icon: <Settings size={16} /> },
    ],
  },
]

function NavSection({ section }: { section: NavSection }) {
  const [open, setOpen] = useState(true)
  const location = useLocation()
  const isActive = section.items.some(
    (item) => item.to === '/' ? location.pathname === '/' : location.pathname.startsWith(item.to)
  )

  return (
    <div className="mb-1">
      <button
        onClick={() => setOpen(!open)}
        className="flex items-center justify-between w-full px-3 py-1.5 text-xs font-semibold uppercase tracking-wider text-gray-400 dark:text-gray-500 hover:text-gray-600 dark:hover:text-gray-400 transition-colors"
      >
        {section.title}
        {open ? <ChevronDown size={12} /> : <ChevronRight size={12} />}
      </button>
      {open && (
        <div className="mt-0.5 space-y-0.5">
          {section.items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === '/'}
              className={({ isActive }) =>
                clsx('sidebar-link', isActive && 'active')
              }
            >
              {item.icon}
              {item.label}
            </NavLink>
          ))}
        </div>
      )}
    </div>
  )
}

export default function Sidebar() {
  return (
    <aside className="flex flex-col w-64 bg-white dark:bg-gray-900 border-r border-gray-200 dark:border-gray-800 h-full">
      {/* Logo */}
      <div className="flex items-center gap-2.5 px-4 h-14 border-b border-gray-200 dark:border-gray-800">
        <div className="flex items-center justify-center w-8 h-8 bg-primary-600 rounded-lg">
          <Layers size={18} className="text-white" />
        </div>
        <div>
          <div className="text-sm font-bold text-gray-900 dark:text-white">Anthon</div>
          <div className="text-xs text-gray-500 dark:text-gray-400 -mt-0.5">Data Flow</div>
        </div>
      </div>

      {/* Navigation */}
      <nav className="flex-1 overflow-y-auto p-3 space-y-2">
        {navSections.map((section) => (
          <NavSection key={section.title} section={section} />
        ))}
      </nav>

      {/* Version */}
      <div className="px-4 py-3 border-t border-gray-200 dark:border-gray-800">
        <p className="text-xs text-gray-400 dark:text-gray-600">v1.0.0</p>
      </div>
    </aside>
  )
}
