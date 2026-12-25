import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { useToast } from '../contexts/ToastContext'
import {
  dispatchWarehouseChiqim,
  fetchReceivers,
  fetchWarehouseBalance,
  fetchWarehouseRecentChiqim,
  fetchWarehouses,
} from '../services/api'
import TruckPicker from '../components/TruckPicker'
import { formatDateTime } from '../utils/formatters'
import {
  Button,
  Card,
  CreateSidePanel,
  Dropdown,
  EmptyState,
  Field,
  Fields,
  Page,
  PageHeader,
  Plate,
  SearchInput,
  Skeleton,
  Split,
} from '../ui'

const EMPTY_TRANSPORT = { truck_id: '', car_number: '', driver_name: '', driver_phone: '' }

function availableOf(item) {
  return Number(item.available_quantity ?? item.quantity) || 0
}

function ChiqimCreatePage({ warehouseType = 'tashqi' }) {
  const [searchParams] = useSearchParams()
  const { showSuccess, showError } = useToast()
  const isIchki = warehouseType === 'ichki'
  const [warehouses, setWarehouses] = useState([])
  const [receivers, setReceivers] = useState([])
  const [warehouseId, setWarehouseId] = useState(searchParams.get('warehouse_id') || '')
  const [balanceItems, setBalanceItems] = useState([])
  const [recentChiqimItems, setRecentChiqimItems] = useState([])
  const [loadingWarehouses, setLoadingWarehouses] = useState(true)
  const [loadingBalance, setLoadingBalance] = useState(false)
  const [search, setSearch] = useState('')
  // balance_item_id -> chiqariladigan miqdor (string, input qiymati)
  const [selected, setSelected] = useState({})
  const [receiverId, setReceiverId] = useState('')
  const [transport, setTransport] = useState(EMPTY_TRANSPORT)
  const [comment, setComment] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const requestIdRef = useRef(0)

  const title = isIchki ? 'Ichki ombor — Chiqim' : 'Tashqi ombor — Chiqim'

  const loadBalanceData = useCallback(async (id) => {
    const requestId = ++requestIdRef.current
    if (!id) {
      setBalanceItems([])
      setRecentChiqimItems([])
      return
    }
    setLoadingBalance(true)
    try {
      const [balanceData, chiqimData] = await Promise.all([
        fetchWarehouseBalance(id),
        fetchWarehouseRecentChiqim(id),
      ])
      if (requestId !== requestIdRef.current) return
      setBalanceItems(
        (balanceData.balance || []).filter(
          (item) => item.status === 'omborda' && availableOf(item) > 0,
        ),
      )
      setRecentChiqimItems(chiqimData.chiqim || [])
    } catch {
      if (requestId === requestIdRef.current) {
        setBalanceItems([])
        setRecentChiqimItems([])
      }
    } finally {
      if (requestId === requestIdRef.current) {
        setLoadingBalance(false)
      }
    }
  }, [])

  useEffect(() => {
    let active = true
    async function loadWarehouses() {
      setLoadingWarehouses(true)
      try {
        const [warehouseList, receiverList] = await Promise.all([
          fetchWarehouses(warehouseType),
          fetchReceivers(),
        ])
        if (!active) return
        setWarehouses(warehouseList)
        setReceivers(receiverList || [])
        setWarehouseId((current) => {
          if (current && warehouseList.some((item) => String(item.id) === String(current))) {
            return String(current)
          }
          return warehouseList.length > 0 ? String(warehouseList[0].id) : ''
        })
      } catch {
        if (active) {
          setWarehouses([])
          setReceivers([])
          setWarehouseId('')
        }
      } finally {
        if (active) setLoadingWarehouses(false)
      }
    }
    loadWarehouses()
    return () => {
      active = false
    }
  }, [warehouseType])

  useEffect(() => {
    setSelected({})
    setSearch('')
    loadBalanceData(warehouseId)
    return () => {
      requestIdRef.current += 1
    }
  }, [warehouseId, loadBalanceData])

  const filteredItems = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return balanceItems
    return balanceItems.filter((item) =>
      [item.name, item.model, item.batch, item.zayavka_name, `#${item.zayavka_id}`, `#${item.tracking_id}`]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    )
  }, [balanceItems, search])

  const selectedItems = useMemo(
    () => balanceItems.filter((item) => selected[item.id] !== undefined),
    [balanceItems, selected],
  )

  const lineErrors = useMemo(() => {
    const errors = {}
    selectedItems.forEach((item) => {
      const qty = Number(selected[item.id])
      if (!qty || qty <= 0) errors[item.id] = 'Miqdor kiriting'
      else if (qty > availableOf(item)) errors[item.id] = `Maks. ${availableOf(item)}`
    })
    return errors
  }, [selectedItems, selected])

  const allFilteredSelected =
    filteredItems.length > 0 && filteredItems.every((item) => selected[item.id] !== undefined)

  const toggleItem = (item) => {
    setSelected((current) => {
      const next = { ...current }
      if (next[item.id] !== undefined) delete next[item.id]
      else next[item.id] = String(availableOf(item))
      return next
    })
  }

  const toggleAllFiltered = () => {
    setSelected((current) => {
      const next = { ...current }
      if (allFilteredSelected) {
        filteredItems.forEach((item) => delete next[item.id])
      } else {
        filteredItems.forEach((item) => {
          if (next[item.id] === undefined) next[item.id] = String(availableOf(item))
        })
      }
      return next
    })
  }

  const updateQuantity = (id, value) => {
    setSelected((current) => ({ ...current, [id]: value }))
  }

  const selectTruck = (id, truck) => {
    setTransport({
      truck_id: id,
      car_number: truck?.plate_number || '',
      driver_name: truck?.driver_name || '',
      driver_phone: truck?.driver_phone || '',
    })
  }

  const fullyDispatchedCount = selectedItems.filter(
    (item) => Number(selected[item.id]) >= availableOf(item),
  ).length

  const handleSubmit = async (event) => {
    event.preventDefault()
    if (selectedItems.length === 0) return showError('Kamida bitta yukni tanlang')
    if (Object.keys(lineErrors).length > 0) return showError('Chiqim miqdorlarini tekshiring')
    if (isIchki && !receiverId) return showError('Mijozni tanlang')
    if (isIchki && !transport.truck_id) return showError('Furani tanlang')

    setSubmitting(true)
    try {
      await dispatchWarehouseChiqim(warehouseId, {
        receiver_id: receiverId ? Number(receiverId) : 0,
        truck_id: transport.truck_id ? Number(transport.truck_id) : 0,
        lines: selectedItems.map((item) => ({
          balance_item_id: item.id,
          dispatched_quantity: Number(selected[item.id]),
          comment: comment.trim(),
        })),
      })
      showSuccess(`${selectedItems.length} ta yuk chiqim qilindi`)
      setSelected({})
      setTransport(EMPTY_TRANSPORT)
      setComment('')
      setReceiverId('')
      await loadBalanceData(warehouseId)
    } catch {
      // toast interceptor shows backend error
    } finally {
      setSubmitting(false)
    }
  }

  const selectedReceiver = receivers.find((item) => String(item.id) === String(receiverId))
  const checklist = [
    { label: 'Ombor', done: Boolean(warehouseId) },
    { label: 'Yuk tanlangan', done: selectedItems.length > 0 },
    { label: "Miqdorlar to'g'ri", done: selectedItems.length > 0 && Object.keys(lineErrors).length === 0 },
    ...(isIchki
      ? [
          { label: 'Mijoz', done: Boolean(receiverId) },
          { label: 'Fura', done: Boolean(transport.truck_id) },
        ]
      : []),
  ]

  return (
    <Page>
      <PageHeader
        title={title}
        subtitle={isIchki ? "Yuklarni tanlang, mijoz va mashina ma'lumotlarini kiriting" : 'Ombordan yuk chiqarish (GDN)'}
        actions={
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
        }
      />

      <form onSubmit={handleSubmit}>
        <Split
          aside={
            <CreateSidePanel
              title="Chiqim hujjati"
              warnings={[
                {
                  show: fullyDispatchedCount > 0,
                  tone: 'info',
                  text: `${fullyDispatchedCount} ta yuk to'liq chiqariladi va balansdan olib tashlanadi`,
                },
              ]}
              summary={[
                { label: 'Mijoz', value: selectedReceiver?.name || '—' },
                { label: 'Mashina', value: transport.car_number.trim() ? <Plate>{transport.car_number.trim()}</Plate> : '—' },
                { label: 'Haydovchi', value: transport.driver_name.trim() || '—' },
                { label: 'Tanlangan yuklar', value: `${selectedItems.length} ta` },
              ]}
              checklist={checklist}
              submitLabel={`Chiqim qilish${selectedItems.length ? ` (${selectedItems.length})` : ''}`}
              submittingLabel="Chiqarilmoqda..."
              submitting={submitting}
              submitDisabled={selectedItems.length === 0 || !warehouseId}
            >
              {selectedItems.length === 0 ? (
                <p className="ui-muted ui-text-sm">Jadvaldan chiqariladigan yuklarni belgilang</p>
              ) : (
                <ul className="ui-mini-list">
                  {selectedItems.map((item) => (
                    <li key={item.id}>
                      <span className="ui-truncate">{item.name}</span>
                      <strong>
                        {selected[item.id] || 0} / {availableOf(item)} {item.measurement_unit || ''}
                      </strong>
                    </li>
                  ))}
                </ul>
              )}
            </CreateSidePanel>
          }
        >
          <Card title={isIchki ? 'Mijoz va mashina' : 'Qabul qiluvchi'} icon="🚚">
            <Fields>
              <Field label="Mijoz" required={isIchki} group>
                <Dropdown
                  ariaLabel="Mijoz"
                  items={receivers}
                  value={receiverId}
                  onChange={setReceiverId}
                  placeholder={isIchki ? 'Mijozni tanlang' : "Tanlang yoki bo'sh qoldiring"}
                  emptyLabel="Mijozlar topilmadi"
                />
              </Field>
              <Field label="Fura" required={isIchki} group>
                <TruckPicker value={transport.truck_id} onChange={selectTruck} />
              </Field>
              <Field label="Haydovchi">
                <input className="ui-input" value={transport.driver_name} placeholder="Furadan olinadi" readOnly disabled />
              </Field>
              <Field label="Telefon">
                <input className="ui-input" value={transport.driver_phone} placeholder="Furadan olinadi" readOnly disabled />
              </Field>
              <Field label="Izoh">
                <input className="ui-input" value={comment} onChange={(event) => setComment(event.target.value)} placeholder="Ixtiyoriy" />
              </Field>
            </Fields>
          </Card>

          <Card
            title="Ombordagi yuklar"
            icon="📦"
            count={balanceItems.length}
            actions={
              <>
                <SearchInput
                  placeholder="Nomi, model, zayavka, batch..."
                  value={search}
                  onChange={(event) => setSearch(event.target.value)}
                  disabled={!warehouseId || balanceItems.length === 0}
                  data-no-expand
                />
                {filteredItems.length > 0 && (
                  <Button variant="ghost" size="sm" onClick={toggleAllFiltered}>
                    {allFilteredSelected ? 'Bekor qilish' : 'Hammasini tanlash'}
                  </Button>
                )}
              </>
            }
          >
            {!warehouseId && !loadingWarehouses && <EmptyState>Avval omborni tanlang</EmptyState>}
            {warehouseId && loadingBalance && <Skeleton rows={3} />}
            {warehouseId && !loadingBalance && balanceItems.length === 0 && <EmptyState>Chiqarish uchun omborda yuk yo&apos;q</EmptyState>}
            {warehouseId && !loadingBalance && balanceItems.length > 0 && filteredItems.length === 0 && (
              <EmptyState>Qidiruv bo&apos;yicha yuk topilmadi</EmptyState>
            )}
            {warehouseId && !loadingBalance && filteredItems.length > 0 && (
              <div className="ui-table-wrap ui-table-wrap--tall">
                <table className="ui-table ui-table--clickable">
                  <thead>
                    <tr>
                      <th className="ui-col-check" aria-label="Tanlash" />
                      <th>Yuk</th>
                      <th>Zayavka</th>
                      <th>Izoh</th>
                      <th className="ui-num">Mavjud</th>
                      <th className="ui-col-qty">Chiqim</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filteredItems.map((item) => {
                      const isSelected = selected[item.id] !== undefined
                      const error = lineErrors[item.id]
                      return (
                        <tr key={item.id} className={isSelected ? 'is-selected' : undefined} onClick={() => toggleItem(item)}>
                          <td className="ui-col-check">
                            <input
                              type="checkbox"
                              className="ui-check"
                              checked={isSelected}
                              onChange={() => toggleItem(item)}
                              onClick={(event) => event.stopPropagation()}
                              aria-label={`${item.name} tanlash`}
                            />
                          </td>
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
                          <td>{item.batch || '—'}</td>
                          <td className="ui-num">
                            {availableOf(item)} <span className="ui-muted">{item.measurement_unit || ''}</span>
                          </td>
                          <td className="ui-col-qty" onClick={(event) => event.stopPropagation()}>
                            {isSelected ? (
                              <div className="ui-cell">
                                <input
                                  type="number"
                                  min="0"
                                  max={availableOf(item)}
                                  step="any"
                                  className={`ui-input ui-input--sm ui-input--num${error ? ' is-invalid' : ''}`}
                                  value={selected[item.id]}
                                  onChange={(event) => updateQuantity(item.id, event.target.value)}
                                  aria-label={`${item.name} chiqim miqdori`}
                                />
                                {error && <span className="ui-field__error">{error}</span>}
                              </div>
                            ) : (
                              <span className="ui-muted">—</span>
                            )}
                          </td>
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </Card>

          <Card title="Oxirgi 10 ta chiqim" icon="🕘" count={recentChiqimItems.length}>
            {warehouseId && !loadingBalance && recentChiqimItems.length === 0 && <EmptyState>Chiqimlar hali yo&apos;q</EmptyState>}
            {recentChiqimItems.length > 0 && (
              <div className="ui-table-wrap">
                <table className="ui-table">
                  <thead>
                    <tr>
                      <th>Sana</th>
                      <th>Yuk</th>
                      <th>Zayavka</th>
                      <th className="ui-num">Chiqarilgan</th>
                      <th className="ui-num">Qolgan</th>
                      <th>Mijoz</th>
                      <th>Mashina</th>
                      <th>Haydovchi</th>
                      <th>Chiqargan</th>
                    </tr>
                  </thead>
                  <tbody>
                    {recentChiqimItems.map((item) => (
                      <tr key={item.id}>
                        <td className="ui-muted">{formatDateTime(item.dispatched_at)}</td>
                        <td>
                          <div className="ui-cell">
                            <strong>{item.name}</strong>
                            {item.model && <small>{item.model}</small>}
                          </div>
                        </td>
                        <td>
                          #{item.zayavka_id} {item.zayavka_name || ''}
                        </td>
                        <td className="ui-num">
                          {item.dispatched_quantity} <span className="ui-muted">{item.measurement_unit || ''}</span>
                        </td>
                        <td className="ui-num">{item.balance_after || 0}</td>
                        <td>{item.recipient_name || '—'}</td>
                        <td>{item.dispatch_car_number ? <Plate>{item.dispatch_car_number}</Plate> : '—'}</td>
                        <td>
                          <div className="ui-cell">
                            <span>{item.driver_name || '—'}</span>
                            {item.driver_phone && <small>{item.driver_phone}</small>}
                          </div>
                        </td>
                        <td>{item.dispatched_by || '—'}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </Card>
        </Split>
      </form>
    </Page>
  )
}

export default ChiqimCreatePage
