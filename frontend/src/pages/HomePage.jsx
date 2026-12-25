import { useCallback, useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { fetchDashboard } from '../services/api'
import { formatMoneyWithCny } from '../utils/agentReport'
import { ARRIVAL_TONE, getArrivalStatus } from '../utils/trackingArrival'
import { getExceptionCodeLabel } from '../utils/warehouseExceptions'
import { Badge, Banner, Card, EmptyState, Page, PageHeader, Progress, Skeleton, Stat } from '../ui'

const REFRESH_MS = 60_000

function money(usd, cny) {
  return formatMoneyWithCny(usd || 0, cny || 0)
}

function MoreLink({ to, children = "Barchasi" }) {
  return (
    <Link to={to} className="home-more">
      {children} →
    </Link>
  )
}

function StatLink({ to, ...props }) {
  return (
    <Link to={to} className="home-stat-link">
      <Stat {...props} />
    </Link>
  )
}

function truckLink(truck) {
  return truck.kind === 'transfer' ? `/ombor/ichki/transfer/${truck.id}` : `/tracking/${truck.id}`
}

function TrucksCard({ trucks }) {
  const total = trucks.china_to_tashqi_count + trucks.tashqi_to_ichki_count
  return (
    <Card title="Yo'ldagi furalar" count={total} actions={<MoreLink to="/tracking/royhat" />}>
      {trucks.items.length === 0 ? (
        <EmptyState>Hozir yo&apos;lda fura yo&apos;q</EmptyState>
      ) : (
        <ul className="home-list">
          {trucks.items.map((t) => {
            const arrival = getArrivalStatus(t.loading_date, t.expected_arrival_date)
            const tone = ARRIVAL_TONE[arrival.tone]
            return (
              <li key={`${t.kind}-${t.id}`}>
                <Link to={truckLink(t)} className="home-truck">
                  <span className="home-truck__main">
                    <strong>{t.car_number || `#${t.id}`}</strong>
                    <small>
                      {t.kind === 'transfer' ? 'Tashqi → ichki' : 'Xitoy → tashqi'}
                      {t.to_name ? ` · ${t.to_name}` : ''}
                    </small>
                  </span>
                  <span className="home-truck__bar">
                    {arrival.progress !== null ? (
                      <Progress value={arrival.progress} tone={tone === 'info' ? undefined : tone} />
                    ) : null}
                  </span>
                  <Badge tone={tone}>{arrival.label}</Badge>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </Card>
  )
}

function AlertsCard({ alerts }) {
  const { summary, overdue_arrivals: overdue, open_exceptions: exceptions } = alerts
  return (
    <Card
      title="Ochiq muammolar"
      count={summary.total}
      accent={summary.total > 0}
      actions={<MoreLink to="/zayavka/alerts" />}
    >
      <div className="home-rows">
        <div className="home-row">
          <span>Kechikkan furalar</span>
          <Badge tone={summary.overdue_total > 0 ? 'danger' : undefined}>{summary.overdue_total}</Badge>
        </div>
        <div className="home-row">
          <span>Ombordagi ochiq muammolar</span>
          <Badge tone={summary.open_exceptions_total > 0 ? 'warn' : undefined}>
            {summary.open_exceptions_total}
          </Badge>
        </div>
      </div>
      {summary.total === 0 ? (
        <EmptyState>Ochiq muammo yo&apos;q</EmptyState>
      ) : (
        <ul className="home-list home-list--compact">
          {overdue.map((a) => (
            <li key={`${a.type}-${a.entity_id}`} className="home-row">
              <span>
                <strong>{a.car_number || a.zayavka_name || `#${a.entity_id}`}</strong>
                <small className="home-muted">
                  {' · '}
                  {a.type === 'overdue_loading' ? 'yuklanmagan' : a.zayavka_name || a.warehouse_name}
                </small>
              </span>
              <span className="home-danger">{a.days_overdue} kun kech</span>
            </li>
          ))}
          {exceptions.map((e) => (
            <li key={`ex-${e.id}`} className="home-row">
              <span>
                <strong>{e.cargo_name || e.zayavka_name}</strong>
                <small className="home-muted"> · {e.warehouse_name}</small>
              </span>
              <span className="home-warn">{getExceptionCodeLabel(e.exception_code)}</span>
            </li>
          ))}
        </ul>
      )}
    </Card>
  )
}

function PartyList({ title, items, to }) {
  if (!items.length) return null
  return (
    <div className="home-parties">
      <small className="home-muted">{title}</small>
      {items.map((p) => (
        <div key={p.id} className="home-row">
          <Link to={to}>{p.name}</Link>
          <span className="ui-num">{money(p.amount_usd, p.amount_cny)}</span>
        </div>
      ))}
    </div>
  )
}

function FinanceCard({ finance }) {
  return (
    <Card title="Moliya" actions={<MoreLink to="/moliya/kirim" />}>
      <div className="home-rows">
        <div className="home-row">
          <span>Kassa balansi</span>
          <strong className="ui-num">{money(finance.cash_balance_usd, finance.cash_balance_cny)}</strong>
        </div>
        <div className="home-row">
          <Link to="/moliya/chiqim">Agentlarga to&apos;lanmagan</Link>
          <strong className="ui-num home-danger">{money(finance.agent_debt_usd, finance.agent_debt_cny)}</strong>
        </div>
        <div className="home-row">
          <Link to="/tools/qabul-qiluvchi">Mijozlar qarzi</Link>
          <strong className="ui-num home-warn">{money(finance.client_debt_usd, finance.client_debt_cny)}</strong>
        </div>
      </div>
      <PartyList title="Eng ko'p to'lanmagan agentlar" items={finance.top_agents} to="/moliya/chiqim" />
      <PartyList title="Eng ko'p qarzdor mijozlar" items={finance.top_clients} to="/tools/qabul-qiluvchi" />
    </Card>
  )
}

function WarehousesCard({ warehouses }) {
  return (
    <Card title="Tashqi omborlar" count={warehouses.position_total} actions={<MoreLink to="/ombor/balans" />}>
      {warehouses.items.length === 0 ? (
        <EmptyState>Tashqi ombor yo&apos;q</EmptyState>
      ) : (
        <div className="home-rows">
          {warehouses.items.map((w) => (
            <div key={w.id} className="home-row">
              <span>
                <strong>{w.name}</strong>
                <small className="home-muted"> · {w.zayavka_count} zayavka</small>
              </span>
              <span className="ui-num">
                {w.position_count} poz.
                {w.in_transit_position_count > 0 ? (
                  <small className="home-muted"> ({w.in_transit_position_count} ichkiga yo&apos;lda)</small>
                ) : null}
              </span>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

function HomePage() {
  const [data, setData] = useState(null)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    try {
      setData(await fetchDashboard())
      setError('')
    } catch {
      setError("Dashboard ma'lumotlarini yuklab bo'lmadi")
    }
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  const { trucks, warehouses, finance, alerts } = data || {}
  const empty = data && !trucks && !warehouses && !finance && !alerts

  return (
    <Page className="home">
      <PageHeader title="Umumiy ko'rinish" subtitle="Furalar, ombor, moliya va ochiq muammolar" />
      {error ? <Banner tone="danger">{error}</Banner> : null}
      {!data && !error ? <Skeleton rows={6} /> : null}
      {empty ? <EmptyState>Dashboard bo&apos;limlarini ko&apos;rish uchun ruxsat yo&apos;q</EmptyState> : null}
      {data && !empty ? (
        <>
          <div className="home-stats">
            {trucks ? (
              <>
                <StatLink to="/tracking/royhat" label="Xitoy → tashqi ombor" value={trucks.china_to_tashqi_count} unit="fura" />
                <StatLink to="/ombor/ichki/kirim" label="Tashqi → ichki ombor" value={trucks.tashqi_to_ichki_count} unit="fura" />
              </>
            ) : null}
            {warehouses ? (
              <StatLink to="/ombor/balans" label="Tashqi omborda" value={warehouses.position_total} unit="pozitsiya" />
            ) : null}
            {finance ? (
              <StatLink
                to="/moliya/kirim"
                label="Kassa balansi"
                value={money(finance.cash_balance_usd, finance.cash_balance_cny)}
              />
            ) : null}
            {alerts ? (
              <StatLink
                to="/zayavka/alerts"
                label="Ochiq muammolar"
                value={alerts.summary.total}
                tone={alerts.summary.total > 0 ? 'danger' : undefined}
              />
            ) : null}
          </div>
          <div className="home-grid">
            {trucks ? <TrucksCard trucks={trucks} /> : null}
            {warehouses ? <WarehousesCard warehouses={warehouses} /> : null}
            {finance ? <FinanceCard finance={finance} /> : null}
            {alerts ? <AlertsCard alerts={alerts} /> : null}
          </div>
        </>
      ) : null}
    </Page>
  )
}

export default HomePage
