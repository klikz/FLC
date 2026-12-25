import { useEffect, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { fetchWarehouseBalance, fetchWarehouseExceptions, fetchWarehouses } from '../services/api'
import { formatDateTime } from '../utils/formatters'
import { getExceptionCodeLabel, getExceptionStatusLabel } from '../utils/warehouseExceptions'
import { Badge, Button, Card, Count, Dialog, Dropdown, EmptyState, InfoGrid, Page, PageHeader, SearchInput, Skeleton } from '../ui'

const STATUS_LABELS = {
  omborda: 'Omborda',
  yolda_ichki: "Yo'lda ichki-ombor",
  chiqarilgan: 'Chiqarilgan',
}

function BalansPage({ warehouseType = 'tashqi' }) {
  const navigate = useNavigate()
  const [searchParams] = useSearchParams()
  const [warehouses, setWarehouses] = useState([])
  const [warehouseId, setWarehouseId] = useState(searchParams.get('warehouse_id') || '')
  const [warehouse, setWarehouse] = useState(null)
  const [balanceItems, setBalanceItems] = useState([])
  const [loadingWarehouses, setLoadingWarehouses] = useState(true)
  const [loadingBalance, setLoadingBalance] = useState(false)
  const [exceptionDialog, setExceptionDialog] = useState(null)
  const [loadingExceptions, setLoadingExceptions] = useState(false)
  const [search, setSearch] = useState('')

  const title = warehouseType === 'ichki' ? 'Ichki ombor — Balans' : 'Tashqi ombor — Balans'
  const subtitle =
    warehouseType === 'ichki'
      ? 'Ichki ombordagi mavjud yuklar'
      : "Ombordagi mavjud yuklar (omborda / yo'lda ichki-ombor)"

  useEffect(() => {
    let active = true
    async function loadWarehouses() {
      setLoadingWarehouses(true)
      try {
        const data = await fetchWarehouses(warehouseType)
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
  }, [warehouseType])

  useEffect(() => {
    let active = true
    async function loadBalance() {
      if (!warehouseId) {
        setWarehouse(null)
        setBalanceItems([])
        return
      }
      setLoadingBalance(true)
      try {
        const data = await fetchWarehouseBalance(warehouseId)
        if (active) {
          setWarehouse(data.warehouse || null)
          setBalanceItems(data.balance || [])
        }
      } catch {
        if (active) {
          setWarehouse(null)
          setBalanceItems([])
        }
      } finally {
        if (active) {
          setLoadingBalance(false)
        }
      }
    }
    loadBalance()
    return () => {
      active = false
    }
  }, [warehouseId])

  const openExceptionDialog = async (item) => {
    if (!warehouseId || !item?.cargo_item_id) {
      return
    }
    setExceptionDialog({
      item,
      exceptions: [],
    })
    setLoadingExceptions(true)
    try {
      const data = await fetchWarehouseExceptions(warehouseId, {
        cargo_item_id: item.cargo_item_id,
        open_only: true,
      })
      setExceptionDialog({
        item,
        exceptions: data.exceptions || [],
      })
    } catch {
      setExceptionDialog({
        item,
        exceptions: [],
      })
    } finally {
      setLoadingExceptions(false)
    }
  }

  const closeExceptionDialog = () => {
    setExceptionDialog(null)
    setLoadingExceptions(false)
  }

  const openBalanceDetail = (item) => {
    if (!warehouseId || !item?.id) return
    const base = warehouseType === 'ichki' ? '/ombor/ichki/balans' : '/ombor/balans'
    navigate(`${base}/${warehouseId}/${item.id}`)
  }

  const filteredItems = balanceItems.filter((item) => {
    const query = search.trim().toLowerCase()
    if (!query) return true
    return [item.name, item.model, item.batch, item.zayavka_name, `#${item.zayavka_id}`]
      .filter(Boolean)
      .some((value) => String(value).toLowerCase().includes(query))
  })

  return (
    <Page>
      <PageHeader
        title={title}
        badges={warehouse && <Count>{warehouse.balance_item_count || 0}</Count>}
        subtitle={subtitle}
        actions={
          <>
            <SearchInput
              placeholder="Yuk, model, zayavka, batch..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              data-no-expand
            />
            <div className="ui-page__picker">
              <Dropdown
                ariaLabel="Ombor"
                items={warehouses}
                value={warehouseId}
                onChange={setWarehouseId}
                placeholder={loadingWarehouses ? 'Yuklanmoqda...' : 'Omborni tanlang'}
                emptyLabel="Ombor topilmadi"
              />
            </div>
          </>
        }
      />

      <Card flush>
        <div className="ui-card__pad ui-card__pad--top">
          {!warehouseId && !loadingWarehouses && <EmptyState>Avval omborni tanlang</EmptyState>}
          {warehouseId && loadingBalance && <Skeleton rows={5} />}
          {warehouseId && !loadingBalance && balanceItems.length === 0 && <EmptyState>Bu omborda yuklar topilmadi</EmptyState>}
          {warehouseId && !loadingBalance && balanceItems.length > 0 && filteredItems.length === 0 && (
            <EmptyState>Qidiruv bo&apos;yicha topilmadi</EmptyState>
          )}
          {warehouseId && !loadingBalance && filteredItems.length > 0 && (
            <div className="ui-table-wrap ui-table-wrap--tall">
              <table className="ui-table ui-table--clickable">
                <thead>
                  <tr>
                    <th>Yuk</th>
                    <th>Zayavka</th>
                    <th className="ui-num">Ortilgan</th>
                    <th className="ui-num">Qabul</th>
                    <th className="ui-num">Mavjud</th>
                    <th>Izoh</th>
                    <th>Status</th>
                    <th>Qabul sanasi</th>
                    <th />
                  </tr>
                </thead>
                <tbody>
                  {filteredItems.map((item) => (
                    <tr
                      key={item.id}
                      className={item.has_open_exception ? 'is-issue' : undefined}
                      onClick={() => openBalanceDetail(item)}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter' || event.key === ' ') {
                          event.preventDefault()
                          openBalanceDetail(item)
                        }
                      }}
                      tabIndex={0}
                      role="link"
                    >
                      <td>
                        <div className="ui-cell">
                          <strong>{item.name}</strong>
                          {item.model && <small>{item.model}</small>}
                        </div>
                      </td>
                      <td>
                        <div className="ui-cell">
                          <span>
                            #{item.zayavka_id} {item.zayavka_name || ''}
                          </span>
                          <small>Tracking #{item.tracking_id}</small>
                        </div>
                      </td>
                      <td className="ui-num">{item.shipped_quantity ?? '—'}</td>
                      <td className="ui-num">{item.accepted_quantity ?? item.quantity}</td>
                      <td className="ui-num">
                        <strong>{item.available_quantity ?? item.quantity}</strong>{' '}
                        <span className="ui-muted">{item.measurement_unit || ''}</span>
                      </td>
                      <td>{item.batch || '—'}</td>
                      <td>
                        <Badge tone={item.status === 'omborda' ? 'success' : item.status === 'yolda_ichki' ? 'violet' : undefined}>
                          {STATUS_LABELS[item.status] || item.status}
                        </Badge>
                      </td>
                      <td className="ui-muted">{formatDateTime(item.created_at)}</td>
                      <td className="ui-col-actions">
                        {item.has_open_exception && (
                          <Button
                            variant="danger"
                            size="sm"
                            onClick={(event) => {
                              event.stopPropagation()
                              openExceptionDialog(item)
                            }}
                          >
                            ⚠ Muammo
                          </Button>
                        )}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>

      <Dialog
        open={Boolean(exceptionDialog)}
        title={
          exceptionDialog && (
            <>
              Muammo tafsiloti
              <span className="ui-muted">
                {' '}
                · {exceptionDialog.item.name}
                {exceptionDialog.item.model ? ` · ${exceptionDialog.item.model}` : ''} · Zayavka #{exceptionDialog.item.zayavka_id}
              </span>
            </>
          )
        }
        size="wide"
        onClose={closeExceptionDialog}
      >
        {loadingExceptions && <Skeleton rows={2} />}
        {!loadingExceptions && exceptionDialog?.exceptions.length === 0 && <EmptyState>Ochiq muammo topilmadi</EmptyState>}
        {!loadingExceptions &&
          exceptionDialog?.exceptions.map((exception) => (
            <InfoGrid
              key={exception.id}
              items={[
                { label: 'Turi', value: getExceptionCodeLabel(exception.exception_code) },
                { label: 'Miqdor', value: exception.quantity },
                { label: 'Status', value: getExceptionStatusLabel(exception.status) },
                { label: 'Izoh', value: exception.comment || '—' },
                {
                  label: 'Yozgan',
                  value: `${exception.created_by_username || '—'}${exception.created_at ? ` · ${formatDateTime(exception.created_at)}` : ''}`,
                },
              ]}
            />
          ))}
      </Dialog>
    </Page>
  )
}

export default BalansPage
