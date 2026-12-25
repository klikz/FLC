import { useCallback, useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  acceptWarehouseTransferKirim,
  fetchChinaTruckSettings,
  fetchPendingWarehouseTransfers,
  fetchWarehouses,
} from '../services/api'
import KirimAcceptDialog from '../components/KirimAcceptDialog'
import { applyKirimField, buildKirimAcceptPayload, validateKirimAcceptPayload } from '../utils/kirimAccept'
import { Badge, Button, ButtonLink, Card, Dropdown, EmptyState, Page, PageHeader, Plate, Skeleton } from '../ui'

function IchkiKirimPage() {
  const [searchParams] = useSearchParams()
  const { canViewWarehouseCosts } = useAuth()
  const [warehouses, setWarehouses] = useState([])
  const [warehouseId, setWarehouseId] = useState(searchParams.get('warehouse_id') || '')
  const [loadingWarehouses, setLoadingWarehouses] = useState(true)
  const [transfers, setTransfers] = useState([])
  const [loading, setLoading] = useState(false)
  const [selectedTransfer, setSelectedTransfer] = useState(null)
  const [acceptDialog, setAcceptDialog] = useState(null)
  const [acceptValidationError, setAcceptValidationError] = useState('')
  const [acceptingId, setAcceptingId] = useState(null)
  const [usdCnyRate, setUsdCnyRate] = useState(7.2)
  const transferRequestIdRef = useRef(0)
  const warehouseIdRef = useRef(warehouseId)
  const selectedTransferIdRef = useRef(selectedTransfer?.id)
  const mountedRef = useRef(true)
  warehouseIdRef.current = warehouseId
  selectedTransferIdRef.current = selectedTransfer?.id

  const loadTransfers = useCallback(async (id) => {
    const requestId = ++transferRequestIdRef.current
    if (!id) {
      setTransfers([])
      setLoading(false)
      return null
    }
    setTransfers([])
    setLoading(true)
    try {
      const data = await fetchPendingWarehouseTransfers(id)
      if (requestId === transferRequestIdRef.current && id === warehouseIdRef.current) {
        setTransfers(data.transfers || [])
        return data
      }
    } catch {
      if (requestId === transferRequestIdRef.current && id === warehouseIdRef.current) {
        setTransfers([])
      }
    } finally {
      if (requestId === transferRequestIdRef.current && id === warehouseIdRef.current) {
        setLoading(false)
      }
    }
    return null
  }, [])

  useEffect(() => {
    mountedRef.current = true
    fetchChinaTruckSettings()
      .then((settings) => {
        if (mountedRef.current && Number(settings?.usd_cny_rate) > 0) {
          setUsdCnyRate(Number(settings.usd_cny_rate))
        }
      })
      .catch(() => {})
    return () => {
      mountedRef.current = false
      transferRequestIdRef.current += 1
    }
  }, [])

  useEffect(() => {
    let active = true
    async function loadWarehouses() {
      setLoadingWarehouses(true)
      try {
        const data = await fetchWarehouses('ichki')
        if (!active) return
        setWarehouses(data)
        setWarehouseId((current) => {
          if (current && data.some((item) => String(item.id) === String(current))) {
            return String(current)
          }
          return data.length > 0 ? String(data[0].id) : ''
        })
      } catch {
        if (active) {
          setWarehouses([])
          setWarehouseId('')
        }
      } finally {
        if (active) {
          setLoadingWarehouses(false)
        }
      }
    }
    loadWarehouses()
    return () => {
      active = false
    }
  }, [])

  useEffect(() => {
    loadTransfers(warehouseId)
    setSelectedTransfer(null)
    setAcceptDialog(null)
    return () => {
      transferRequestIdRef.current += 1
    }
  }, [warehouseId, loadTransfers])

  const openAccept = (line) => {
    const remaining = line.remaining_quantity ?? line.shipped_quantity - line.received_quantity
    setAcceptDialog({
      line,
      received_quantity: remaining,
      accepted_quantity: remaining,
      rejected_quantity: 0,
      amount_usd: '',
      usd_cny_rate: usdCnyRate,
      exception_code: 'damaged',
      comment: '',
    })
    setAcceptValidationError('')
  }

  const updateField = (field, value) => setAcceptDialog((current) => applyKirimField(current, field, value))

  const handleAccept = async () => {
    if (!acceptDialog || !selectedTransfer) return
    const { line } = acceptDialog
    const payload = buildKirimAcceptPayload(acceptDialog)
    if (!canViewWarehouseCosts) {
      payload.amount_usd = 0
    }
    const validationError = canViewWarehouseCosts
      ? validateKirimAcceptPayload(payload)
      : ''
    if (validationError) {
      setAcceptValidationError(validationError)
      return
    }
    setAcceptValidationError('')
    const requestWarehouseId = warehouseId
    const requestTransferId = selectedTransfer.id
    setAcceptingId(line.id)
    try {
      const data = await acceptWarehouseTransferKirim(requestWarehouseId, requestTransferId, {
        transfer_line_id: line.id,
        ...payload,
      })
      if (
        !mountedRef.current ||
        requestWarehouseId !== warehouseIdRef.current ||
        requestTransferId !== selectedTransferIdRef.current
      ) {
        return
      }
      setAcceptDialog(null)
      setSelectedTransfer(data.transfer)
      await loadTransfers(requestWarehouseId)
      if (
        !mountedRef.current ||
        requestWarehouseId !== warehouseIdRef.current ||
        requestTransferId !== selectedTransferIdRef.current
      ) {
        return
      }
      if (data.transfer?.status === 'received') {
        setSelectedTransfer(null)
      }
    } catch {
      // toast
    } finally {
      if (
        mountedRef.current &&
        requestWarehouseId === warehouseIdRef.current &&
        requestTransferId === selectedTransferIdRef.current
      ) {
        setAcceptingId(null)
      }
    }
  }

  return (
    <Page>
      <PageHeader
        title="Ichki ombor — Kirim"
        subtitle="Tashqi ombordan yo'ldagi transferlarni qabul qilish"
        actions={
          <div className="ui-page__picker">
            <Dropdown
              ariaLabel="Ichki ombor"
              items={warehouses}
              value={warehouseId}
              onChange={setWarehouseId}
              placeholder={loadingWarehouses ? 'Yuklanmoqda...' : 'Omborni tanlang'}
              emptyLabel="Ombor topilmadi"
            />
          </div>
        }
      />

      <Card title="Yo'ldagi transferlar" icon="🚚" count={transfers.length}>
        {!warehouseId && !loadingWarehouses && <EmptyState>Avval omborni tanlang</EmptyState>}
        {warehouseId && loading && <Skeleton rows={3} />}
        {warehouseId && !loading && transfers.length === 0 && <EmptyState>Yo&apos;ldagi transferlar yo&apos;q</EmptyState>}
        {warehouseId && !loading && transfers.length > 0 && (
          <div className="ui-table-wrap">
            <table className="ui-table ui-table--clickable">
              <thead>
                <tr>
                  <th>Transfer</th>
                  <th>Qayerdan</th>
                  <th>Mashina</th>
                  <th>Haydovchi</th>
                  <th>Ortilgan</th>
                  <th>Status</th>
                  <th className="ui-num">Qatorlar</th>
                </tr>
              </thead>
              <tbody>
                {transfers.map((item) => (
                  <tr
                    key={item.id}
                    className={selectedTransfer?.id === item.id ? 'is-selected' : undefined}
                    onClick={() => setSelectedTransfer(item)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        setSelectedTransfer(item)
                      }
                    }}
                    tabIndex={0}
                    role="button"
                  >
                    <td className="ui-muted">#{item.id}</td>
                    <td>{item.from_warehouse_name}</td>
                    <td>{item.car_number ? <Plate>{item.car_number}</Plate> : '—'}</td>
                    <td>{item.driver_name || '—'}</td>
                    <td className="ui-muted">{item.loading_date}</td>
                    <td>
                      <Badge tone={item.status === 'partially_received' ? 'warn' : 'info'}>{item.status}</Badge>
                    </td>
                    <td className="ui-num">{item.lines?.length || 0}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      {selectedTransfer && (
        <Card
          title={
            <>
              Transfer #{selectedTransfer.id} {selectedTransfer.car_number && <Plate>{selectedTransfer.car_number}</Plate>}
            </>
          }
          icon="📦"
          accent
          actions={
            <ButtonLink to={`/ombor/ichki/transfer/${selectedTransfer.id}`} variant="secondary" size="sm">
              📎 Hujjatlar
            </ButtonLink>
          }
        >
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Zayavka</th>
                  <th>Yuk</th>
                  <th className="ui-num">Ortilgan</th>
                  <th className="ui-num">Qabul</th>
                  <th className="ui-num">Rad</th>
                  <th className="ui-num">Qolgan</th>
                  <th className="ui-col-actions" />
                </tr>
              </thead>
              <tbody>
                {(selectedTransfer.lines || []).map((line) => (
                  <tr key={line.id} className={line.is_complete ? 'is-ok' : undefined}>
                    <td>
                      #{line.zayavka_id} {line.zayavka_name || ''}
                    </td>
                    <td>
                      <strong>{line.name}</strong>
                    </td>
                    <td className="ui-num">{line.shipped_quantity}</td>
                    <td className="ui-num">{line.accepted_quantity}</td>
                    <td className="ui-num">{line.rejected_quantity}</td>
                    <td className="ui-num">
                      <strong>{line.remaining_quantity}</strong>
                    </td>
                    <td className="ui-col-actions">
                      {line.is_complete ? (
                        <Badge tone="success">Yakunlangan</Badge>
                      ) : (
                        <Button variant="primary" size="sm" onClick={() => openAccept(line)}>
                          Qabul qilish
                        </Button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}

      <KirimAcceptDialog
        open={Boolean(acceptDialog)}
        title="Ichki kirim"
        subtitle={acceptDialog?.line.name}
        stats={
          acceptDialog
            ? [
                { label: 'Ortilgan', value: acceptDialog.line.shipped_quantity },
                { label: 'Avval qabul', value: acceptDialog.line.accepted_quantity ?? 0 },
                { label: 'Qolgan', value: acceptDialog.line.remaining_quantity },
              ]
            : []
        }
        maxReceived={acceptDialog?.line.remaining_quantity}
        state={acceptDialog}
        onChange={updateField}
        onCancel={() => setAcceptDialog(null)}
        onConfirm={handleAccept}
        busy={acceptingId !== null}
        error={acceptValidationError}
        canViewMoney={canViewWarehouseCosts}
        usdCnyRate={usdCnyRate}
      />
    </Page>
  )
}

export default IchkiKirimPage
