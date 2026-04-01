import client from './client'

// --- Auth ---
export const authApi = {
  login: (username: string, password: string) => {
    const form = new FormData()
    form.append('username', username)
    form.append('password', password)
    return client.post('/auth/token', form, { headers: { 'Content-Type': 'multipart/form-data' } })
  },
  me: () => client.get('/auth/me'),
}

// --- Dashboard ---
export const dashboardApi = {
  getStats: () => client.get('/dashboard/stats'),
}

// --- Folders ---
export const foldersApi = {
  getAll: (folder_type?: string) => client.get('/folders', { params: { folder_type } }),
  create: (data: any) => client.post('/folders', data),
  update: (id: number, data: any) => client.put(`/folders/${id}`, data),
  delete: (id: number) => client.delete(`/folders/${id}`),
}

// --- Connections ---
export const connectionsApi = {
  getAll: (conn_type?: string) => client.get('/connections', { params: { conn_type } }),
  getOne: (id: number) => client.get(`/connections/${id}`),
  create: (data: any) => client.post('/connections', data),
  update: (id: number, data: any) => client.put(`/connections/${id}`, data),
  delete: (id: number) => client.delete(`/connections/${id}`),
  test: (id: number) => client.post(`/connections/${id}/test`),
}

// --- DAGs ---
export const dagsApi = {
  getAll: (folder_id?: number) => client.get('/dags', { params: { folder_id } }),
  getOne: (id: number) => client.get(`/dags/${id}`),
  create: (data: any) => client.post('/dags', data),
  update: (id: number, data: any) => client.put(`/dags/${id}`, data),
  delete: (id: number) => client.delete(`/dags/${id}`),
  trigger: (id: number) => client.post(`/dags/${id}/trigger`),
  getRuns: (id: number, limit = 20) => client.get(`/dags/${id}/runs`, { params: { limit } }),
  getRun: (dagId: number, runId: number) => client.get(`/dags/${dagId}/runs/${runId}`),
}

// --- Pipelines ---
export const pipelinesApi = {
  getAll: (folder_id?: number) => client.get('/pipelines', { params: { folder_id } }),
  getOne: (id: number) => client.get(`/pipelines/${id}`),
  create: (data: any) => client.post('/pipelines', data),
  update: (id: number, data: any) => client.put(`/pipelines/${id}`, data),
  delete: (id: number) => client.delete(`/pipelines/${id}`),
  run: (id: number) => client.post(`/pipelines/${id}/run`),
  getRuns: (id: number, limit = 20) => client.get(`/pipelines/${id}/runs`, { params: { limit } }),
  preview: (id: number, limit = 100) => client.post(`/pipelines/${id}/preview`, null, { params: { limit } }),
}

// --- Notebooks ---
export const notebooksApi = {
  getAll: (folder_id?: number) => client.get('/notebooks', { params: { folder_id } }),
  getOne: (id: number) => client.get(`/notebooks/${id}`),
  create: (data: any) => client.post('/notebooks', data),
  update: (id: number, data: any) => client.put(`/notebooks/${id}`, data),
  delete: (id: number) => client.delete(`/notebooks/${id}`),
  run: (id: number, cluster_id?: number) => client.post(`/notebooks/${id}/run`, null, { params: { cluster_id } }),
  runCell: (id: number, source: string, context?: any) =>
    client.post(`/notebooks/${id}/run-cell`, { source, context }),
  getRuns: (id: number, limit = 20) => client.get(`/notebooks/${id}/runs`, { params: { limit } }),
}

// --- Python Files ---
export const pythonFilesApi = {
  getAll: (folder_id?: number) => client.get('/python-files', { params: { folder_id } }),
  getOne: (id: number) => client.get(`/python-files/${id}`),
  create: (data: any) => client.post('/python-files', data),
  update: (id: number, data: any) => client.put(`/python-files/${id}`, data),
  delete: (id: number) => client.delete(`/python-files/${id}`),
  run: (id: number) => client.post(`/python-files/${id}/run`),
  getRuns: (id: number, limit = 20) => client.get(`/python-files/${id}/runs`, { params: { limit } }),
}

// --- Spark ---
export const sparkApi = {
  getClusters: () => client.get('/spark/clusters'),
  createCluster: (data: any) => client.post('/spark/clusters', data),
  startCluster: (id: number) => client.post(`/spark/clusters/${id}/start`),
  stopCluster: (id: number) => client.post(`/spark/clusters/${id}/stop`),
  getStatus: (id: number) => client.get(`/spark/clusters/${id}/status`),
  deleteCluster: (id: number) => client.delete(`/spark/clusters/${id}`),
}
