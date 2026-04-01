import { Sun, Moon, User, LogOut, Bell } from 'lucide-react'
import { useThemeStore } from '../../store/themeStore'
import { useAuthStore } from '../../store/authStore'
import { useNavigate, useLocation } from 'react-router-dom'
import { useState } from 'react'

const breadcrumbMap: Record<string, string> = {
  '/': 'Dashboard',
  '/dags': 'DAGs',
  '/pipelines': 'Copy Data Pipelines',
  '/notebooks': 'Notebooks',
  '/python-files': 'Python Files',
  '/connections': 'Conexões',
  '/spark': 'Spark Clusters',
  '/settings': 'Configurações',
}

export default function Header() {
  const { isDark, toggle } = useThemeStore()
  const { username, logout } = useAuthStore()
  const navigate = useNavigate()
  const location = useLocation()
  const [showMenu, setShowMenu] = useState(false)

  const pageName = breadcrumbMap[location.pathname] ||
    Object.entries(breadcrumbMap).find(([key]) => location.pathname.startsWith(key + '/') && key !== '/')?.[1] ||
    'Anthon Data Flow'

  const handleLogout = () => {
    logout()
    navigate('/login')
  }

  return (
    <header className="flex items-center justify-between h-14 px-6 bg-white dark:bg-gray-900 border-b border-gray-200 dark:border-gray-800">
      <div>
        <h1 className="text-base font-semibold text-gray-900 dark:text-white">{pageName}</h1>
      </div>

      <div className="flex items-center gap-2">
        <button
          onClick={toggle}
          className="p-2 text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
          title={isDark ? 'Modo claro' : 'Modo escuro'}
        >
          {isDark ? <Sun size={18} /> : <Moon size={18} />}
        </button>

        <div className="relative">
          <button
            onClick={() => setShowMenu(!showMenu)}
            className="flex items-center gap-2 px-3 py-1.5 text-sm text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 rounded-lg transition-colors"
          >
            <div className="w-7 h-7 bg-primary-600 rounded-full flex items-center justify-center">
              <User size={14} className="text-white" />
            </div>
            <span className="font-medium">{username}</span>
          </button>

          {showMenu && (
            <>
              <div className="fixed inset-0 z-10" onClick={() => setShowMenu(false)} />
              <div className="absolute right-0 top-10 z-20 w-44 bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 rounded-lg shadow-lg py-1">
                <button
                  onClick={handleLogout}
                  className="flex items-center gap-2 w-full px-4 py-2 text-sm text-red-600 dark:text-red-400 hover:bg-gray-50 dark:hover:bg-gray-700 transition-colors"
                >
                  <LogOut size={14} />
                  Sair
                </button>
              </div>
            </>
          )}
        </div>
      </div>
    </header>
  )
}
