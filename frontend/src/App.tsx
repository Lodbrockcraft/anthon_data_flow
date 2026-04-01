import { Routes, Route, Navigate } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import DAGs from './pages/DAGs'
import DAGDetail from './pages/DAGDetail'
import Pipelines from './pages/Pipelines'
import PipelineDetail from './pages/PipelineDetail'
import Notebooks from './pages/Notebooks'
import NotebookDetail from './pages/NotebookDetail'
import PythonFiles from './pages/PythonFiles'
import PythonFileDetail from './pages/PythonFileDetail'
import Connections from './pages/Connections'
import SparkClusters from './pages/SparkClusters'
import Settings from './pages/Settings'
import Login from './pages/Login'
import { useAuthStore } from './store/authStore'

function PrivateRoute({ children }: { children: React.ReactNode }) {
  const { isAuthenticated } = useAuthStore()
  return isAuthenticated ? <>{children}</> : <Navigate to="/login" replace />
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route
        path="/"
        element={
          <PrivateRoute>
            <Layout />
          </PrivateRoute>
        }
      >
        <Route index element={<Dashboard />} />
        <Route path="dags" element={<DAGs />} />
        <Route path="dags/:id" element={<DAGDetail />} />
        <Route path="pipelines" element={<Pipelines />} />
        <Route path="pipelines/:id" element={<PipelineDetail />} />
        <Route path="notebooks" element={<Notebooks />} />
        <Route path="notebooks/:id" element={<NotebookDetail />} />
        <Route path="python-files" element={<PythonFiles />} />
        <Route path="python-files/:id" element={<PythonFileDetail />} />
        <Route path="connections" element={<Connections />} />
        <Route path="spark" element={<SparkClusters />} />
        <Route path="settings" element={<Settings />} />
      </Route>
    </Routes>
  )
}
