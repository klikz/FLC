import { useEffect, useMemo, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import {
  fetchWarehouseKirimTransactions,
  fetchWarehouses,
  fetchWarehouseExceptions,
  resolveWarehouseException,
} from '../services/api'
import {
  EXCEPTION_CODES,
  EXCEPTION_STATUSES,
  getExceptionCodeLabel,
  getExceptionStatusLabel,
} from '../utils/warehouseExceptions'
import { formatMoneyWithCny } from '../utils/agentReport'
import { MONEY_MASK } from '../utils/money'

function downloadCsv(filename, rows) {
  const content = rows.map((row) => row.map((cell) => `"${String(cell ?? '').replace(/"/g, '""')}"`).join(',')).join('\n')
  const blob = new Blob([content], { type: 'text/csv;charset=utf-8;' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  link.click()
  URL.revokeObjectURL(url)
}

function WarehouseExceptionsPage({ warehouseType = 'tashqi' }) {
  const [searchParams, setSearchParams] = useSearchParams()
  const { canViewWarehouseCosts } = useAuth()
  const [warehouses, setWarehouses] = useState([])
  const [warehouseId, setWarehouseId] = useState(searchParams.get('warehouse_id') || '')
  const [exceptions, setExceptions] = useState([])
  const [loading, setLoading] = useState(false)
  const [filters, setFilters] = useState({
    status: '',
    code: '',
    from: '',
    to: '',
  })
  const [resolveDialog, setResolveDialog] = useState(null)
  const [resolving, setResolving] = useState(false)

  const title =
    warehouseType === 'ichki' ? 'Ichki ombor — Muammolar' : 'Tashqi ombor — Muammolar'
  const selectedExceptionID = useMemo(
    () => Number(searchParams.get('exception_id')) || 0,
    [searchParams],
  )

  useEffect(() => {
    fetchWarehouses(warehouseType).then(setWarehouses).catch(() => setWarehouses([]))
  }, [warehouseType])

  useEffect(() => {
    const nextWarehouseId = searchParams.get('warehouse_id') || ''
    setWarehouseId((current) => (current === nextWarehouseId ? current : nextWarehouseId))
  }, [searchParams])

  useEffect(() => {
    if (!warehouseId) {
      setExceptions([])
      return
    }
    let active = true
    async function load() {
      setLoading(true)
      try {
        const params = {}
        if (filters.status) params.status = filters.status
        if (filters.code) params.code = filters.code
        if (filters.from) params.from = filters.from
        if (filters.to) params.to = filters.to
        const data = await fetchWarehouseExceptions(warehouseId, params)
        if (active) {
          setExceptions(data.exceptions || [])
        }
      } catch {
        if (active) {
          setExceptions([])
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }
    load()
    return () => {
      active = false
    }
  }, [warehouseId, filters])

  useEffect(() => {
    if (!selectedExceptionID || exceptions.length === 0 || resolveDialog) {
      return
    }
    const item = exceptions.find((row) => row.id === selectedExceptionID)
    if (!item) {
      return
    }
    setResolveDialog({
      id: item.id,
      status: item.status === 'resolved' ? 'resolved' : 'under_review',
      resolution_comment: item.resolution_comment || '',
      item,
      mode: 'view',
    })
  }, [exceptions, resolveDialog, selectedExceptionID])

  useEffect(() => {
    if (!selectedExceptionID || exceptions.length === 0) {
      return
    }
    const row = document.querySelector(`[data-exception-id="${selectedExceptionID}"]`)
    if (row) {
      row.scrollIntoView({ block: 'center', behavior: 'smooth' })
    }
  }, [exceptions, selectedExceptionID])

  const closeResolveDialog = () => {
    setResolveDialog(null)
    if (searchParams.get('exception_id')) {
      const next = new URLSearchParams(searchParams)
      next.delete('exception_id')
      setSearchParams(next, { replace: true })
    }
  }

  const openExceptionDetails = (item, mode = 'view') => {
    setResolveDialog({
      id: item.id,
      status: item.status === 'resolved' ? 'resolved' : 'under_review',
      resolution_comment: item.resolution_comment || '',
      item,
      mode,
    })
    const next = new URLSearchParams(searchParams)
    next.set('warehouse_id', String(warehouseId))
    next.set('exception_id', String(item.id))
    setSearchParams(next, { replace: true })
  }

  const handleExportTransactions = async () => {
    if (!warehouseId) {
      return
    }
    const data = await fetchWarehouseKirimTransactions(warehouseId, 0)
    const rows = [
      [
        'ID',
        'Zayavka',
        'Yuk',
        'Reja',
        'Ortilgan',
        'Kelgan',
        'Qabul',
        'Rad',
        'Muammo',
        'Qabul qilgan',
        'Vaqt',
      ],
      ...(data.transactions || []).map((item) => [
        item.id,
        `#${item.zayavka_id} ${item.zayavka_name || ''}`,
        item.name,
        item.planned_quantity,
        item.shipped_quantity,
        item.received_quantity,
        item.accepted_quantity,
        item.rejected_quantity,
        item.exception_code || '',
        item.accepted_by,
        item.accepted_at,
      ]),
    ]
    downloadCsv(`kirim-transactions-${warehouseId}.csv`, rows)
  }

  const handleResolve = async () => {
    if (!resolveDialog) {
      return
    }
    setResolving(true)
    try {
      await resolveWarehouseException(resolveDialog.id, {
        status: resolveDialog.status,
        resolution_comment: resolveDialog.resolution_comment,
      })
      closeResolveDialog()
      const data = await fetchWarehouseExceptions(warehouseId, {
        status: filters.status || undefined,
        code: filters.code || undefined,
        from: filters.from || undefined,
        to: filters.to || undefined,
      })
      setExceptions(data.exceptions || [])
    } catch {
      // toast interceptor
    } finally {
      setResolving(false)
    }
  }

  return (
    <section className="content-card content-card--fill">
      <div className="content-card__header">
        <h1>{title}</h1>
        <p>Ombor kirimidagi nomuvofiqliklar va hisobot</p>
      </div>

      <div className="zayavka-form">
        <div className="zayavka-form__section">
          <h2>Filtr</h2>
          <div className="zayavka-form__main-grid">
            <label>
              Ombor
              <select
                value={warehouseId}
                onChange={(event) => {
                  const nextWarehouseId = event.target.value
                  setWarehouseId(nextWarehouseId)
                  const next = new URLSearchParams(searchParams)
                  if (nextWarehouseId) {
                    next.set('warehouse_id', nextWarehouseId)
                  } else {
                    next.delete('warehouse_id')
                  }
                  next.delete('exception_id')
                  setSearchParams(next, { replace: true })
                }}
              >
                <option value="">Tanlang</option>
                {warehouses.map((item) => (
                  <option key={item.id} value={item.id}>
                    {item.name}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Status
              <select
                value={filters.status}
                onChange={(event) =>
                  setFilters((current) => ({ ...current, status: event.target.value }))
                }
              >
                <option value="">Barchasi</option>
                {EXCEPTION_STATUSES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Muammo turi
              <select
                value={filters.code}
                onChange={(event) =>
                  setFilters((current) => ({ ...current, code: event.target.value }))
                }
              >
                <option value="">Barchasi</option>
                {EXCEPTION_CODES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Dan
              <input
                type="date"
                value={filters.from}
                onChange={(event) =>
                  setFilters((current) => ({ ...current, from: event.target.value }))
                }
              />
            </label>
            <label>
              Gacha
              <input
                type="date"
                value={filters.to}
                onChange={(event) =>
                  setFilters((current) => ({ ...current, to: event.target.value }))
                }
              />
            </label>
          </div>
          {warehouseId && (
            <button type="button" className="secondary-button" onClick={handleExportTransactions}>
              Tranzaksiyalarni CSV eksport
            </button>
          )}
        </div>

        <div className="zayavka-form__section">
          <h2>Muammolar ro&apos;yxati</h2>
          {!warehouseId && <p className="content-message">Avval omborni tanlang</p>}
          {warehouseId && loading && <p className="content-message">Yuklanmoqda...</p>}
          {warehouseId && !loading && exceptions.length === 0 && (
            <p className="content-message">Muammolar topilmadi</p>
          )}
          {warehouseId && !loading && exceptions.length > 0 && (
            <div className="table-wrap table-wrap--fill">
              <table className="data-table">
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>Zayavka</th>
                    <th>Yuk</th>
                    <th>Turi</th>
                    <th>Miqdor</th>
                    <th>Status</th>
                    <th>Izoh</th>
                    <th>Yaratilgan</th>
                    <th>Amallar</th>
                  </tr>
                </thead>
                <tbody>
                  {exceptions.map((item) => (
                    <tr
                      key={item.id}
                      data-exception-id={item.id}
                      className={item.id === selectedExceptionID ? 'data-table__row--selected' : undefined}
                    >
                      <td>{item.id}</td>
                      <td>
                        #{item.zayavka_id} {item.zayavka_name || ''}
                      </td>
                      <td>{item.cargo_name || `#${item.cargo_item_id}`}</td>
                      <td>{getExceptionCodeLabel(item.exception_code)}</td>
                      <td>{item.quantity}</td>
                      <td>{getExceptionStatusLabel(item.status)}</td>
                      <td>{item.comment || '-'}</td>
                      <td className="data-table__date">
                        {item.created_at
                          ? new Date(item.created_at).toLocaleString('uz-UZ')
                          : '-'}
                      </td>
                      <td>
                        <div className="alerts-actions">
                          <button
                            type="button"
                            className="secondary-button"
                            onClick={() => openExceptionDetails(item, 'view')}
                          >
                            Ko'rish
                          </button>
                          {item.status !== 'resolved' && (
                            <button
                              type="button"
                              className="primary-button"
                              onClick={() => openExceptionDetails(item, 'edit')}
                            >
                              Yopish
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>

      {resolveDialog && (
        <div
          className="dialog-overlay"
          onClick={resolving ? undefined : closeResolveDialog}
        >
          <div
            className="dialog-card dialog-card--resolve"
            onClick={(event) => event.stopPropagation()}
          >
            <div className="dialog-card__titlebar dialog-card__titlebar--kirim">
              <div>
                <h2 className="dialog-card__title">Muammoni yopish</h2>
                <p className="kirim-accept-dialog__subtitle">
                  {resolveDialog.item?.cargo_name || `Yuk #${resolveDialog.item?.cargo_item_id}`}
                  {resolveDialog.item?.zayavka_id
                    ? ` · Zayavka #${resolveDialog.item.zayavka_id}`
                    : ''}
                </p>
              </div>
              <button
                type="button"
                className="kirim-accept-dialog__close"
                disabled={resolving}
                onClick={closeResolveDialog}
                aria-label="Yopish"
              >
                ×
              </button>
            </div>

            <div className="dialog-card__body">
              <div className="resolve-dialog__summary">
                <div className="resolve-dialog__stat">
                  <span className="resolve-dialog__stat-label">Muammo turi</span>
                  <strong>
                    {getExceptionCodeLabel(resolveDialog.item?.exception_code)}
                  </strong>
                </div>
                <div className="resolve-dialog__stat">
                  <span className="resolve-dialog__stat-label">Miqdor</span>
                  <strong>{resolveDialog.item?.quantity ?? '-'}</strong>
                </div>
                <div className="resolve-dialog__stat">
                  <span className="resolve-dialog__stat-label">Holat</span>
                  <strong>{getExceptionStatusLabel(resolveDialog.item?.status)}</strong>
                </div>
                <div className="resolve-dialog__stat resolve-dialog__stat--wide">
                  <span className="resolve-dialog__stat-label">Izoh</span>
                  <strong>{resolveDialog.item?.comment || '—'}</strong>
                </div>
                <div className="resolve-dialog__stat">
                  <span className="resolve-dialog__stat-label">Summa</span>
                  <strong>
                    {canViewWarehouseCosts
                      ? formatMoneyWithCny(
                          resolveDialog.item?.amount_usd,
                          resolveDialog.item?.amount_cny,
                          resolveDialog.item?.usd_cny_rate,
                        )
                      : MONEY_MASK}
                  </strong>
                </div>
              </div>

              {resolveDialog.mode !== 'view' && (
                <>
                  <p className="resolve-dialog__section-title">Yangi status</p>
                  <div className="resolve-dialog__status-group" role="group" aria-label="Status">
                    <button
                      type="button"
                      className={`resolve-dialog__status-btn${
                        resolveDialog.status === 'under_review' ? ' is-active' : ''
                      }`}
                      disabled={resolving}
                      onClick={() =>
                        setResolveDialog((current) => ({ ...current, status: 'under_review' }))
                      }
                    >
                      Ko&apos;rib chiqilmoqda
                    </button>
                    <button
                      type="button"
                      className={`resolve-dialog__status-btn resolve-dialog__status-btn--resolved${
                        resolveDialog.status === 'resolved' ? ' is-active' : ''
                      }`}
                      disabled={resolving}
                      onClick={() =>
                        setResolveDialog((current) => ({ ...current, status: 'resolved' }))
                      }
                    >
                      Yopilgan
                    </button>
                  </div>

                  <label className="resolve-dialog__field">
                    <span>Yechim izohi</span>
                    <textarea
                      rows={4}
                      placeholder="Qanday yechim qo'llanilganini yozing..."
                      value={resolveDialog.resolution_comment}
                      disabled={resolving}
                      onChange={(event) =>
                        setResolveDialog((current) => ({
                          ...current,
                          resolution_comment: event.target.value,
                        }))
                      }
                    />
                  </label>
                </>
              )}

              <div className="dialog-card__actions kirim-accept-dialog__actions">
                <button
                  type="button"
                  className="ghost-button"
                  disabled={resolving}
                  onClick={closeResolveDialog}
                >
                  {resolveDialog.mode === 'view' ? 'Yopish' : 'Bekor qilish'}
                </button>
                {resolveDialog.mode !== 'view' && (
                  <button
                    type="button"
                    className="primary-button"
                    disabled={resolving}
                    onClick={handleResolve}
                  >
                    {resolving ? 'Saqlanmoqda...' : 'Saqlash'}
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  )
}

export default WarehouseExceptionsPage
