import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'
import { fetchReceivers, fetchZayavkaReport, fetchZayavkaStatuses } from '../services/api'
import Money2 from '../components/Money2'
import { formatDate } from '../utils/formatters'
import { Card, Dropdown, EmptyState, Field, Fields, Page, PageHeader, Skeleton, Stat, Stats, StatusPill } from '../ui'

const FILTER_KEYS = ['date_from', 'date_to', 'receiver_id', 'status']

function ZayavkaReportPage() {
  const navigate = useNavigate()
  const [searchParams, setSearchParams] = useSearchParams()
  const filters = useMemo(
    () => Object.fromEntries(FILTER_KEYS.map((key) => [key, searchParams.get(key) || ''])),
    [searchParams],
  )
  const [receivers, setReceivers] = useState([])
  const [statuses, setStatuses] = useState([])
  const [items, setItems] = useState([])
  const [summary, setSummary] = useState(null)
  const [loading, setLoading] = useState(true)

  const setFilter = (key, value) => {
    setSearchParams(
      (current) => {
        const next = new URLSearchParams(current)
        if (value) next.set(key, value)
        else next.delete(key)
        return next
      },
      { replace: true },
    )
  }

  useEffect(() => {
    fetchReceivers()
      .then((list) => setReceivers(list || []))
      .catch(() => setReceivers([]))
    fetchZayavkaStatuses()
      .then((list) => setStatuses(list || []))
      .catch(() => setStatuses([]))
  }, [])

  useEffect(() => {
    let active = true
    setLoading(true)
    const params = Object.fromEntries(Object.entries(filters).filter(([, value]) => value))
    fetchZayavkaReport(params)
      .then((data) => {
        if (!active) return
        setItems(data.items || [])
        setSummary(data.summary || null)
      })
      .catch(() => {
        if (!active) return
        setItems([])
        setSummary(null)
      })
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [filters])

  const receiverItems = useMemo(
    () => [{ id: '', name: 'Barcha mijozlar' }, ...receivers.map((item) => ({ id: String(item.id), name: item.name }))],
    [receivers],
  )
  const statusItems = useMemo(
    () => [{ id: '', name: 'Barcha statuslar' }, ...statuses.map((item) => ({ id: item.code, name: item.name }))],
    [statuses],
  )

  const hasFilters = FILTER_KEYS.some((key) => filters[key])
  const diffNegative = summary && (summary.diff_usd < -0.004 || summary.diff_cny < -0.004)

  return (
    <Page>
      <PageHeader title="Hisobot — Tenderlarga asosan balans" subtitle="Tender summasi, qilingan chiqimlar va farq (USD va CNY alohida)" />

      <Card>
        <Fields>
          <Field label="Sanadan (yaratilgan)">
            <input
              type="date"
              className="ui-input"
              value={filters.date_from}
              max={filters.date_to || undefined}
              onChange={(event) => setFilter('date_from', event.target.value)}
            />
          </Field>
          <Field label="Sanagacha">
            <input
              type="date"
              className="ui-input"
              value={filters.date_to}
              min={filters.date_from || undefined}
              onChange={(event) => setFilter('date_to', event.target.value)}
            />
          </Field>
          <Field label="Mijoz">
            <Dropdown
              ariaLabel="Mijoz"
              items={receiverItems}
              value={filters.receiver_id}
              onChange={(value) => setFilter('receiver_id', value)}
              placeholder="Barcha mijozlar"
              searchThreshold={1}
            />
          </Field>
          <Field label="Status">
            <Dropdown
              ariaLabel="Status"
              items={statusItems}
              value={filters.status}
              onChange={(value) => setFilter('status', value)}
              placeholder="Barcha statuslar"
            />
          </Field>
        </Fields>
      </Card>

      <Stats>
        <Stat label="Zayavkalar" value={summary?.count ?? 0} />
        <Stat label="Jami tender" value={<Money2 usd={summary?.tender_usd} cny={summary?.tender_cny} />} />
        <Stat label="Jami chiqim" value={<Money2 usd={summary?.spent_usd} cny={summary?.spent_cny} />} tone="warn" />
        <Stat
          label="Farq (tender − chiqim)"
          value={<Money2 usd={summary?.diff_usd} cny={summary?.diff_cny} />}
          tone={diffNegative ? 'danger' : 'success'}
        />
      </Stats>

      <Card title="Zayavkalar" icon="📑" count={items.length}>
        {loading ? (
          <Skeleton rows={5} />
        ) : items.length === 0 ? (
          <EmptyState>{hasFilters ? "Tanlangan filter bo'yicha zayavka topilmadi" : "Hozircha zayavkalar yo'q"}</EmptyState>
        ) : (
          <div className="ui-table-wrap ui-table-wrap--tall">
            <table className="ui-table ui-table--clickable">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Zayavka</th>
                  <th>Mijoz</th>
                  <th>Status</th>
                  <th>Sana</th>
                  <th className="ui-num">Tender</th>
                  <th className="ui-num">Chiqim</th>
                  <th className="ui-num">Farq</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => {
                  const open = () => navigate(`/hisobot/zayavkalar/${item.id}`)
                  return (
                    <tr
                      key={item.id}
                      tabIndex={0}
                      onClick={open}
                      onKeyDown={(event) => {
                        if (event.key === 'Enter') open()
                      }}
                    >
                      <td className="ui-muted">#{item.id}</td>
                      <td>
                        <strong>{item.general_name}</strong>
                        <div className="ui-muted">
                          {[item.type, item.region_name, `${item.position_count} pozitsiya`].filter(Boolean).join(' · ')}
                        </div>
                      </td>
                      <td>
                        {item.receiver_name || '—'}
                        {item.supplier_name && <div className="ui-muted">{item.supplier_name} dan</div>}
                      </td>
                      <td>
                        <StatusPill color={item.status_color}>{item.status_name || item.status}</StatusPill>
                      </td>
                      <td>{formatDate(item.created_at)}</td>
                      <td className="ui-num">
                        <Money2 usd={item.tender_amount_usd} cny={item.tender_amount_cny} />
                      </td>
                      <td className="ui-num">
                        <Money2 usd={item.spent_usd} cny={item.spent_cny} />
                      </td>
                      <td className="ui-num">
                        <Money2 usd={item.diff_usd} cny={item.diff_cny} signed />
                      </td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </Page>
  )
}

export default ZayavkaReportPage
