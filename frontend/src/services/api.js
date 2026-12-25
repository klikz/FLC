import axios from 'axios'
import { getErrorMessage, getSuccessMessage } from '../utils/apiMessages'

const api = axios.create({
  baseURL: '/api',
})

let toastHandlers = null
let unauthorizedHandler = null

export function registerToastHandlers(handlers) {
  toastHandlers = handlers
}

export function registerUnauthorizedHandler(handler) {
  unauthorizedHandler = handler
}

api.interceptors.request.use((config) => {
  const token = localStorage.getItem('token')
  if (token) {
    config.headers.Authorization = `Bearer ${token}`
  }
  return config
})

api.interceptors.response.use(
  (response) => {
    try {
      const method = response.config.method?.toUpperCase()
      if (['POST', 'PATCH', 'PUT', 'DELETE'].includes(method) && toastHandlers) {
        toastHandlers.showSuccess(getSuccessMessage(response))
      }
    } catch {
      // toast xatosi API javobini buzmasligi kerak
    }
    return response
  },
  (error) => {
    try {
      const status = error.response?.status
      const url = error.config?.url || ''
      const method = (error.config?.method || '').toUpperCase()
      const rawError = error.response?.data?.error
      const toastMessage = getErrorMessage(error)
      console.error('[api]', {
        status,
        method,
        url,
        error: rawError || error.message,
        data: error.response?.data,
        toast: toastMessage,
      })
      const isLoginRequest = url.includes('/auth/login')
      if (status === 401 && !isLoginRequest && unauthorizedHandler) {
        unauthorizedHandler()
      } else if (toastHandlers) {
        toastHandlers.showError(toastMessage)
      }
    } catch {
      // toast xatosi API xatosini yashirmasligi kerak
    }
    return Promise.reject(error)
  },
)

export async function loginRequest(username, password) {
  const { data } = await api.post('/auth/login', { username, password })
  return data
}

export async function fetchProfile() {
  const { data } = await api.get('/profile')
  return data
}

export async function fetchUsers() {
  const { data } = await api.get('/admin/users')
  return data.users
}

export async function createUser(payload) {
  const { data } = await api.post('/admin/users', payload)
  return data.user
}

export async function fetchUser(id) {
  const { data } = await api.get(`/admin/users/${id}`)
  return data
}

export async function updateUserRole(id, role) {
  const { data } = await api.patch(`/admin/users/${id}`, { role })
  return data
}

export async function updateUserPassword(id, password) {
  const { data } = await api.patch(`/admin/users/${id}/password`, { password })
  return data
}

export async function wipeData() {
  const { data } = await api.post('/admin/wipe')
  return data
}

export async function deleteUser(id) {
  const { data } = await api.delete(`/admin/users/${id}`)
  return data
}

export async function createZayavka(payload) {
  const { data } = await api.post('/zayavkas', payload)
  return data.zayavka
}

export async function fetchActiveZayavkas() {
  const { data } = await api.get('/zayavkas/active')
  return data.zayavkas
}

export async function fetchDashboard() {
  const { data } = await api.get('/dashboard')
  return data
}

export async function fetchZayavkaAlerts() {
  const { data } = await api.get('/zayavkas/alerts')
  return data
}

export async function fetchZayavkasForTracking() {
  const { data } = await api.get('/zayavkas/active', { params: { for_tracking: true } })
  return data.zayavkas
}

export async function fetchZayavka(id) {
  const { data } = await api.get(`/zayavkas/${id}`)
  return data
}

export async function fetchZayavkaExceptions(zayavkaId, params = {}) {
  const { data } = await api.get(`/zayavkas/${zayavkaId}/exceptions`, { params })
  return data
}

export async function fetchZayavkaCargoDetail(zayavkaId, cargoItemId) {
  const { data } = await api.get(`/zayavkas/${zayavkaId}/cargo/${cargoItemId}/detail`)
  return data
}

export async function fetchSignedUploadURL(path) {
  const { data } = await api.get('/uploads/sign', { params: { path } })
  return data.url
}

export async function uploadZayavkaDocuments(id, documentType, files) {
  const formData = new FormData()
  formData.append('document_type', documentType)
  files.forEach((file) => {
    formData.append('images', file)
  })
  const { data } = await api.post(`/zayavkas/${id}/documents`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function deleteZayavkaDocument(id, path) {
  const { data } = await api.delete(`/zayavkas/${id}/documents`, { data: { path } })
  return data
}

export async function fetchZayavkaDocuments(id) {
  const { data } = await api.get(`/zayavkas/${id}/documents`)
  return data.documents
}

export async function fetchYurTypes() {
  const { data } = await api.get('/yur-types')
  return data.yur_types
}

export async function createYurType(payload) {
  const { data } = await api.post('/yur-types', payload)
  return data.yur_type
}

export async function deleteYurType(id) {
  const { data } = await api.delete(`/yur-types/${id}`)
  return data
}

export async function fetchSuppliers() {
  const { data } = await api.get('/suppliers')
  return data.suppliers
}

export async function createSupplier(payload) {
  const { data } = await api.post('/suppliers', payload)
  return data.supplier
}

export async function deleteSupplier(id) {
  const { data } = await api.delete(`/suppliers/${id}`)
  return data
}

export async function fetchReceivers() {
  const { data } = await api.get('/receivers')
  return data.receivers
}

export async function createReceiver(payload) {
  const { data } = await api.post('/receivers', payload)
  return data.receiver
}

export async function deleteReceiver(id) {
  const { data } = await api.delete(`/receivers/${id}`)
  return data
}

export async function fetchWarehouses(warehouseType) {
  const params = warehouseType ? { type: warehouseType } : undefined
  const { data } = await api.get('/warehouses', { params })
  return data.warehouses
}

export async function createWarehouse(payload) {
  const { data } = await api.post('/warehouses', payload)
  return data.warehouse
}

export async function deleteWarehouse(id) {
  const { data } = await api.delete(`/warehouses/${id}`)
  return data
}

export async function fetchWarehouseCargo(warehouseId) {
  const { data } = await api.get(`/warehouses/${warehouseId}/cargo`)
  return data
}

export async function fetchWarehouseRecentKirim(warehouseId) {
  const { data } = await api.get(`/warehouses/${warehouseId}/kirim/recent`)
  return data
}

export async function fetchWarehouseKirimTransactions(warehouseId, limit = 0) {
  const params = limit > 0 ? { limit } : undefined
  const { data } = await api.get(`/warehouses/${warehouseId}/kirim/transactions`, { params })
  return data
}

export async function fetchWarehouseZayavkaKirim(warehouseId, zayavkaId) {
  const { data } = await api.get(`/warehouses/${warehouseId}/zayavkas/${zayavkaId}`)
  return data
}

export async function acceptWarehouseKirim(warehouseId, payload) {
  const { data } = await api.post(`/warehouses/${warehouseId}/kirim`, payload)
  return data
}

export async function fetchWarehouseBalance(warehouseId) {
  const { data } = await api.get(`/warehouses/${warehouseId}/balance`)
  return data
}

export async function fetchWarehouseBalanceItem(warehouseId, balanceItemId) {
  const { data } = await api.get(`/warehouses/${warehouseId}/balance/${balanceItemId}`)
  return data
}

export async function dispatchWarehouseChiqim(warehouseId, payload) {
  const { data } = await api.post(`/warehouses/${warehouseId}/chiqim`, payload)
  return data
}

export async function fetchWarehouseRecentChiqim(warehouseId) {
  const { data } = await api.get(`/warehouses/${warehouseId}/chiqim/recent`)
  return data
}

export async function createWarehouseTransfer(payload) {
  const { data } = await api.post('/warehouse-transfers', payload)
  return data.transfer
}

export async function fetchInTransitWarehouseTransfers() {
  const { data } = await api.get('/warehouse-transfers/in-transit')
  return data
}

export async function fetchWarehouseTransfer(id) {
  const { data } = await api.get(`/warehouse-transfers/${id}`)
  return data
}

export async function addWarehouseTransferExtraCost(id, amountUsd, comment, amountCny = 0) {
  const { data } = await api.post(`/warehouse-transfers/${id}/extra-costs`, {
    amount_usd: Number(amountUsd) || 0,
    amount_cny: Number(amountCny) || 0,
    comment: String(comment || '').trim(),
  })
  return data
}

export async function addWarehouseTransferFuraCost(id, amountUsd, comment, amountCny = 0) {
  const { data } = await api.post(`/warehouse-transfers/${id}/fura-costs`, {
    amount_usd: Number(amountUsd) || 0,
    amount_cny: Number(amountCny) || 0,
    comment: String(comment || '').trim(),
  })
  return data
}

export async function uploadWarehouseTransferFiles(id, fileType, files) {
  const formData = new FormData()
  formData.append('file_type', fileType)
  files.forEach((file) => {
    formData.append('files', file)
  })
  const { data } = await api.post(`/warehouse-transfers/${id}/files`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function fetchPendingWarehouseTransfers(warehouseId) {
  const { data } = await api.get(`/warehouses/${warehouseId}/transfers/pending`)
  return data
}

export async function acceptWarehouseTransferKirim(warehouseId, transferId, payload) {
  const { data } = await api.post(
    `/warehouses/${warehouseId}/transfers/${transferId}/kirim`,
    payload,
  )
  return data
}

export async function fetchWarehouseExceptions(warehouseId, params = {}) {
  const { data } = await api.get(`/warehouses/${warehouseId}/exceptions`, { params })
  return data
}

export async function resolveWarehouseException(exceptionId, payload) {
  const { data } = await api.patch(`/warehouse-exceptions/${exceptionId}/resolve`, payload)
  return data
}

export async function fetchAgents(agentType = '') {
  const params = agentType ? { type: agentType } : undefined
  const { data } = await api.get('/agents', { params })
  return data.agents
}

export async function fetchTrucks() {
  const { data } = await api.get('/trucks')
  return data.trucks
}

export async function fetchTruck(id) {
  const { data } = await api.get(`/trucks/${id}`)
  return data.truck
}

export async function createTruck(payload) {
  const { data } = await api.post('/trucks', payload)
  return data.truck
}

export async function updateTruck(id, payload) {
  const { data } = await api.put(`/trucks/${id}`, payload)
  return data.truck
}

export async function deleteTruck(id) {
  const { data } = await api.delete(`/trucks/${id}`)
  return data
}

export async function uploadTruckFiles(id, fileType, files) {
  const formData = new FormData()
  formData.append('file_type', fileType)
  files.forEach((file) => formData.append('files', file))
  const { data } = await api.post(`/trucks/${id}/files`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data.files
}

export async function deleteTruckFile(id, path) {
  const { data } = await api.delete(`/trucks/${id}/files`, { data: { path } })
  return data.files
}

export async function fetchTruckReport(params = {}) {
  const { data } = await api.get('/reports/trucks', { params })
  return data
}

export async function fetchZayavkaReport(params = {}) {
  const { data } = await api.get('/reports/zayavkas', { params })
  return data
}

export async function fetchZayavkaReportDetail(id) {
  const { data } = await api.get(`/reports/zayavkas/${id}`)
  return data
}

export async function rateTruckTrip(kind, id, payload) {
  const { data } = await api.patch(`/reports/trucks/${kind}/${id}/rating`, payload)
  return data
}

export async function updateTruckTripArrival(kind, id, arrivedAt) {
  const { data } = await api.patch(`/reports/trucks/${kind}/${id}/arrival`, { arrived_at: arrivedAt || '' })
  return data
}

export async function fetchAgentReport(params = {}) {
  const { data } = await api.get('/reports/agents', { params })
  return data
}

export async function fetchCashMovements(params = {}) {
  const { scope, ...query } = params
  const path =
    scope === 'kirim'
      ? '/cash-movements/kirim'
      : scope === 'chiqim'
        ? '/cash-movements/chiqim'
        : scope === 'ombor'
          ? '/cash-movements/ombor'
          : '/cash-movements'
  const { data } = await api.get(path, { params: query })
  return data
}

export async function fetchCashPayableItems(agentId) {
  const params = {}
  if (agentId) params.agent_id = agentId
  const { data } = await api.get('/cash-movements/payable', { params })
  return data
}

export async function fetchCashWarehousePayableItems(warehouseId) {
  const params = {}
  if (warehouseId) params.warehouse_id = warehouseId
  const { data } = await api.get('/cash-movements/payable-warehouse', { params })
  return data
}

export async function fetchCashPayableDetail(params = {}) {
  const { data } = await api.get('/cash-movements/payable-detail', { params })
  return data
}

export async function fetchCashWarehousePayableDetail(params = {}) {
  const { data } = await api.get('/cash-movements/payable-warehouse-detail', { params })
  return data
}

export async function fetchCashReceiverUnpaid(receiverId) {
  const params = {}
  if (receiverId) params.receiver_id = receiverId
  const { data } = await api.get('/cash-movements/receiver-unpaid', { params })
  return data
}

export async function createCashMovement(payload, scope) {
  const path =
    scope === 'kirim'
      ? '/cash-movements/kirim'
      : scope === 'chiqim'
        ? '/cash-movements/chiqim'
        : scope === 'ombor'
          ? '/cash-movements/ombor'
          : '/cash-movements'
  const { data } = await api.post(path, payload)
  return data
}

/** Kompaniya mijoz balansidan agent va/yoki omborga to'laydi (bitta tranzaksiya). */
export async function payForReceiver(payload) {
  const { data } = await api.post('/cash-movements/receiver-pay', payload)
  return data
}

export async function updateZayavka(id, payload) {
  const { data } = await api.put(`/zayavkas/${id}`, payload)
  return data.zayavka
}

/** Yuk ortilgandan keyin faqat nom/model/izoh tahrirlash (alohida ruxsat kerak). */
export async function updateZayavkaCargoNames(id, payload) {
  const { data } = await api.put(`/zayavkas/${id}/rename`, payload)
  return data.zayavka
}

export async function voidCashMovement(id) {
  const { data } = await api.post(`/cash-movements/${id}/void`)
  return data.movement
}

export async function createAgent(payload) {
  const { data } = await api.post('/agents', payload)
  return data.agent
}

export async function deleteAgent(id) {
  const { data } = await api.delete(`/agents/${id}`)
  return data
}

export async function fetchRegions() {
  const { data } = await api.get('/regions')
  return data.regions
}

export async function fetchChinaTruckSettings() {
  const { data } = await api.get('/china-truck-settings')
  return data.settings
}

export async function updateChinaTruckSettings(payload) {
  const { data } = await api.put('/china-truck-settings', payload)
  return data.settings
}

export async function fetchUzbekistanTruckSettings() {
  const { data } = await api.get('/uzbekistan-truck-settings')
  return data.settings
}

export async function updateUzbekistanTruckSettings(payload) {
  const { data } = await api.put('/uzbekistan-truck-settings', payload)
  return data.settings
}

export async function fetchCargoUnitCosts(params = {}) {
  const { data } = await api.get('/cargo-unit-costs', { params })
  return data.items || []
}

export async function createRegion(payload) {
  const { data } = await api.post('/regions', payload)
  return data.region
}

export async function deleteRegion(id) {
  const { data } = await api.delete(`/regions/${id}`)
  return data
}

export async function fetchMeasurementUnits() {
  const { data } = await api.get('/measurement-units')
  return data.units
}

export async function createMeasurementUnit(payload) {
  const { data } = await api.post('/measurement-units', payload)
  return data.unit
}

export async function deleteMeasurementUnit(id) {
  const { data } = await api.delete(`/measurement-units/${id}`)
  return data
}

export async function fetchZayavkaStatuses() {
  const { data } = await api.get('/zayavka-statuses')
  return data.statuses
}

export async function createZayavkaStatus(payload) {
  const { data } = await api.post('/zayavka-statuses', payload)
  return data.status
}

export async function deleteZayavkaStatus(code) {
  const { data } = await api.delete(`/zayavka-statuses/${code}`)
  return data
}

export async function fetchGpsLocations() {
  const { data } = await api.get('/gps/locations')
  return data
}

export async function ecoGpsDevice(imei, minutes) {
  const { data } = await api.post('/gps/eco', { imei, minutes })
  return data
}

export async function fetchGpsUsb() {
  const { data } = await api.get('/gps/usb')
  return data
}

export async function configureGpsUsb(server) {
  const { data } = await api.post('/gps/usb/configure', { server }, { timeout: 60000 })
  return data.result
}

export async function fetchZayavkaGps(zayavkaId) {
  const { data } = await api.get(`/gps/zayavka/${zayavkaId}`)
  return data.tracks || []
}

export async function fetchTrackingGps(trackingId) {
  const { data } = await api.get(`/gps/tracking/${trackingId}`)
  return data.tracks || []
}

export async function fetchTrackings() {
  const { data } = await api.get('/trackings')
  return data.trackings
}

export async function fetchTracking(id) {
  const { data } = await api.get(`/trackings/${id}`)
  return data
}

export async function createTracking(payload) {
  const { data } = await api.post('/trackings', payload)
  return data.tracking
}

export async function updateTracking(id, payload) {
  const { data } = await api.put(`/trackings/${id}`, payload)
  return data.tracking
}

export async function uploadTrackingFiles(id, fileType, files) {
  const formData = new FormData()
  formData.append('file_type', fileType)
  files.forEach((file) => {
    formData.append('files', file)
  })
  const { data } = await api.post(`/trackings/${id}/files`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  })
  return data
}

export async function deleteTrackingFile(id, path) {
  const { data } = await api.delete(`/trackings/${id}/files`, { data: { path } })
  return data
}

export async function addTrackingExtraCost(id, amountUsd, amountCny, comment) {
  const { data } = await api.post(`/trackings/${id}/extra-costs`, {
    amount_usd: Number(amountUsd) || 0,
    amount_cny: Number(amountCny) || 0,
    comment: String(comment || '').trim(),
  })
  return data
}

export async function updateUserPermission(userId, routeId, status) {
  const { data } = await api.post(`/admin/users/permission/${userId}`, {
    route_id: routeId,
    status,
  })
  return data
}
