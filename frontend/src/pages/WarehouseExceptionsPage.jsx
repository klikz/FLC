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
import { formatDateTime } from '../utils/formatters'
import {
  Badge,
  Button,
  Card,
  Count,
  Dialog,
  Dropdown,
  EmptyState,
  Field,
  Fields,
  InfoGrid,
  Page,
  PageHeader,
  Segmented,
  Skeleton,
} from '../ui'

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

  const changeWarehouse = (nextWarehouseId) => {
    setWarehouseId(nextWarehouseId)
    const next = new URLSearchParams(searchParams)
    if (nextWarehouseId) next.set('warehouse_id', nextWarehouseId)
    else next.delete('warehouse_id')
    next.delete('exception_id')
    setSearchParams(next, { replace: true })
  }

  const setFilter = (field, value) => setFilters((current) => ({ ...current, [field]: value }))

  return (
    <Page>
      <PageHeader
        title={title}
        badges={warehouseId && !loading && <Count>{exceptions.length}</Count>}
        subtitle="Ombor kirimidagi nomuvofiqliklar va hisobot"
        actions={
          warehouseId && (
            <Button variant="secondary" onClick={handleExportTransactions}>
              ⬇ Tranzaksiyalar CSV
            </Button>
          )
        }
      />

      <Card>
        <Fields>
          <Field label="Ombor" required group>
            <Dropdown ariaLabel="Ombor" items={warehouses} value={warehouseId} onChange={changeWarehouse} placeholder="Omborni tanlang" />
          </Field>
          <Field label="Status">
            <select className="ui-select" value={filters.status} onChange={(event) => setFilter('status', event.target.value)}>
              <option value="">Barchasi</option>
              {EXCEPTION_STATUSES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Muammo turi">
            <select className="ui-select" value={filters.code} onChange={(event) => setFilter('code', event.target.value)}>
              <option value="">Barchasi</option>
              {EXCEPTION_CODES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Sanadan">
            <input type="date" className="ui-input" value={filters.from} onChange={(event) => setFilter('from', event.target.value)} />
          </Field>
          <Field label="Sanagacha">
            <input type="date" className="ui-input" value={filters.to} onChange={(event) => setFilter('to', event.target.value)} />
          </Field>
        </Fields>
      </Card>

      <Card title="Muammolar ro'yxati" icon="⚠" count={exceptions.length}>
        {!warehouseId && <EmptyState>Avval omborni tanlang</EmptyState>}
        {warehouseId && loading && <Skeleton rows={4} />}
        {warehouseId && !loading && exceptions.length === 0 && <EmptyState>Muammolar topilmadi</EmptyState>}
        {warehouseId && !loading && exceptions.length > 0 && (
          <div className="ui-table-wrap ui-table-wrap--tall">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Zayavka</th>
                  <th>Yuk</th>
                  <th>Turi</th>
                  <th className="ui-num">Miqdor</th>
                  <th>Status</th>
                  <th>Izoh</th>
                  <th>Yaratilgan</th>
                  <th className="ui-col-actions" />
                </tr>
              </thead>
              <tbody>
                {exceptions.map((item) => (
                  <tr
                    key={item.id}
                    data-exception-id={item.id}
                    className={item.id === selectedExceptionID ? 'is-selected' : item.status !== 'resolved' ? 'is-issue' : undefined}
                  >
                    <td className="ui-muted">{item.id}</td>
                    <td>
                      #{item.zayavka_id} {item.zayavka_name || ''}
                    </td>
                    <td>{item.cargo_name || `#${item.cargo_item_id}`}</td>
                    <td>
                      <Badge tone="danger">{getExceptionCodeLabel(item.exception_code)}</Badge>
                    </td>
                    <td className="ui-num">{item.quantity}</td>
                    <td>
                      <Badge tone={item.status === 'resolved' ? 'success' : item.status === 'under_review' ? 'warn' : undefined}>
                        {getExceptionStatusLabel(item.status)}
                      </Badge>
                    </td>
                    <td>{item.comment || '—'}</td>
                    <td className="ui-muted">{formatDateTime(item.created_at)}</td>
                    <td className="ui-col-actions">
                      <div className="ui-row">
                        <Button variant="ghost" size="sm" onClick={() => openExceptionDetails(item, 'view')}>
                          Ko&apos;rish
                        </Button>
                        {item.status !== 'resolved' && (
                          <Button variant="primary" size="sm" onClick={() => openExceptionDetails(item, 'edit')}>
                            Yopish
                          </Button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Dialog
        open={Boolean(resolveDialog)}
        title={
          resolveDialog && (
            <>
              {resolveDialog.mode === 'view' ? 'Muammo tafsiloti' : 'Muammoni yopish'}
              <span className="ui-muted">
                {' '}
                · {resolveDialog.item?.cargo_name || `Yuk #${resolveDialog.item?.cargo_item_id}`}
                {resolveDialog.item?.zayavka_id ? ` · Zayavka #${resolveDialog.item.zayavka_id}` : ''}
              </span>
            </>
          )
        }
        tone={resolveDialog?.mode === 'view' ? undefined : 'danger'}
        busy={resolving}
        onClose={closeResolveDialog}
        actions={
          <>
            <Button variant="ghost" disabled={resolving} onClick={closeResolveDialog}>
              {resolveDialog?.mode === 'view' ? 'Yopish' : 'Bekor qilish'}
            </Button>
            {resolveDialog?.mode !== 'view' && (
              <Button variant="primary" disabled={resolving} onClick={handleResolve}>
                {resolving ? 'Saqlanmoqda...' : 'Saqlash'}
              </Button>
            )}
          </>
        }
      >
        {resolveDialog && (
          <>
            <InfoGrid
              items={[
                { label: 'Muammo turi', value: getExceptionCodeLabel(resolveDialog.item?.exception_code) },
                { label: 'Miqdor', value: resolveDialog.item?.quantity ?? '—' },
                { label: 'Holat', value: getExceptionStatusLabel(resolveDialog.item?.status) },
                {
                  label: 'Summa',
                  value: canViewWarehouseCosts
                    ? formatMoneyWithCny(resolveDialog.item?.amount_usd, resolveDialog.item?.amount_cny, resolveDialog.item?.usd_cny_rate)
                    : MONEY_MASK,
                },
                { label: 'Izoh', value: resolveDialog.item?.comment || '—' },
              ]}
            />
            {resolveDialog.mode !== 'view' && (
              <>
                <Field label="Yangi status" group>
                  <Segmented
                    label="Status"
                    value={resolveDialog.status}
                    onChange={(value) => setResolveDialog((current) => ({ ...current, status: value }))}
                    options={[
                      { value: 'under_review', label: "Ko'rib chiqilmoqda" },
                      { value: 'resolved', label: 'Yopilgan' },
                    ]}
                  />
                </Field>
                <Field label="Yechim izohi">
                  <textarea
                    rows={3}
                    className="ui-textarea"
                    placeholder="Qanday yechim qo'llanilganini yozing..."
                    value={resolveDialog.resolution_comment}
                    disabled={resolving}
                    onChange={(event) =>
                      setResolveDialog((current) => ({ ...current, resolution_comment: event.target.value }))
                    }
                  />
                </Field>
              </>
            )}
          </>
        )}
      </Dialog>
    </Page>
  )
}

export default WarehouseExceptionsPage
