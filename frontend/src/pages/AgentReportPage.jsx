import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { fetchAgentReport, fetchWarehouseExceptions } from '../services/api'
import { formatDateTime } from '../utils/formatters'
import {
  formatMoneyWithCny,
  getAgentLedgerEntryTypeLabel,
  getAgentLedgerSourceLabel,
  getWarehouseLedgerEntryTypeLabel,
} from '../utils/agentReport'
import { getExceptionCodeLabel, getExceptionStatusLabel } from '../utils/warehouseExceptions'
import { Badge, Banner, Card, Dialog, EmptyState, Field, Fields, InfoGrid, Page, PageHeader, Skeleton, Stat, Stats } from '../ui'

function AgentReportPage() {
  const [agents, setAgents] = useState([])
  const [entries, setEntries] = useState([])
  const [summary, setSummary] = useState({
    total_plus_usd: 0,
    total_minus_usd: 0,
    balance_usd: 0,
    total_plus_cny: 0,
    total_minus_cny: 0,
    balance_cny: 0,
  })
  const [warehouseEntries, setWarehouseEntries] = useState([])
  const [warehouseSummary, setWarehouseSummary] = useState({})
  const [loading, setLoading] = useState(true)
  const [searchParams] = useSearchParams()
  const [filters, setFilters] = useState({
    agent_id: searchParams.get('agent_id') || '',
    from: '',
    to: '',
  })
  const [exceptionDialog, setExceptionDialog] = useState({
    open: false,
    loading: false,
    error: '',
    entry: null,
    item: null,
  })

  useEffect(() => {
    let active = true
    async function load() {
      setLoading(true)
      try {
        const params = {}
        if (filters.agent_id) params.agent_id = filters.agent_id
        if (filters.from) params.from = filters.from
        if (filters.to) params.to = filters.to
        const data = await fetchAgentReport(params)
        if (!active) return
        setAgents(data.agents || [])
        setEntries(data.entries || [])
        setWarehouseEntries(data.warehouse_entries || [])
        setWarehouseSummary(data.warehouse_summary || {})
        setSummary(
          data.summary || {
            total_plus_usd: 0,
            total_minus_usd: 0,
            balance_usd: 0,
            total_plus_cny: 0,
            total_minus_cny: 0,
            balance_cny: 0,
          },
        )
      } catch {
        if (active) {
          setAgents([])
          setEntries([])
          setWarehouseEntries([])
          setWarehouseSummary({})
          setSummary({
            total_plus_usd: 0,
            total_minus_usd: 0,
            balance_usd: 0,
            total_plus_cny: 0,
            total_minus_cny: 0,
            balance_cny: 0,
          })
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
  }, [filters.agent_id, filters.from, filters.to])

  const mergedEntries = useMemo(() => {
    const rows = [
      ...entries.map((entry) => ({ ...entry, _kind: 'agent', _key: `a-${entry.id}` })),
      ...warehouseEntries.map((entry) => ({ ...entry, _kind: 'warehouse', _key: `w-${entry.id}` })),
    ]
    return rows.sort((x, y) => String(y.created_at).localeCompare(String(x.created_at)))
  }, [entries, warehouseEntries])

  const emptyMessage = useMemo(() => {
    if (loading) return ''
    if (mergedEntries.length > 0) return ''
    if (filters.agent_id || filters.from || filters.to) {
      return 'Tanlangan filter bo\'yicha harakatlar topilmadi'
    }
    return 'Hozircha agent ledger yozuvlari yo\'q'
  }, [mergedEntries.length, filters.agent_id, filters.from, filters.to, loading])

  async function openExceptionDialog(entry) {
    if (!entry?.warehouse_id || !entry?.warehouse_exception_id) {
      return
    }
    setExceptionDialog({
      open: true,
      loading: true,
      error: '',
      entry,
      item: null,
    })
    try {
      const data = await fetchWarehouseExceptions(entry.warehouse_id)
      const item = (data.exceptions || []).find(
        (row) => Number(row.id) === Number(entry.warehouse_exception_id),
      )
      if (!item) {
        setExceptionDialog({
          open: true,
          loading: false,
          error: 'Muammo topilmadi',
          entry,
          item: null,
        })
        return
      }
      setExceptionDialog({
        open: true,
        loading: false,
        error: '',
        entry,
        item,
      })
    } catch {
      setExceptionDialog({
        open: true,
        loading: false,
        error: 'Muammo maʼlumotlarini yuklab boʼlmadi',
        entry,
        item: null,
      })
    }
  }

  function renderWarehouseSource(entry) {
    if (entry.tracking_id) {
      return (
        <Link to={`/tracking/${entry.tracking_id}`} className="ui-link">
          Tracking #{entry.tracking_id}
        </Link>
      )
    }
    if (entry.warehouse_transfer_id) return `Transfer #${entry.warehouse_transfer_id}`
    return '—'
  }

  function renderSourceCell(entry) {
    const label = getAgentLedgerSourceLabel(entry)
    if (label === '-') {
      return label
    }
    if (entry.entry_type === 'warehouse_exception_charge') {
      return (
        <button
          type="button"
          className="ui-link ui-btn--reset"
          onClick={() => openExceptionDialog(entry)}
        >
          {label}
        </button>
      )
    }
    const href = entry.tracking_id ? `/tracking/${entry.tracking_id}` : ''
    if (!href) {
      return label
    }
    return (
      <Link to={href} className="ui-link">
        {label}
      </Link>
    )
  }

  const closeExceptionDialog = () =>
    setExceptionDialog({ open: false, loading: false, error: '', entry: null, item: null })
  const exception = exceptionDialog.item

  return (
    <Page>
      <PageHeader title="Hisobot — Balans" subtitle="Agentlar bo'yicha USD ledger harakatlari va qoldiq (CNY snapshot bilan)" />

      <Card>
        <Fields>
          <Field label="Agent">
            <select
              className="ui-select"
              value={filters.agent_id}
              onChange={(event) => setFilters((current) => ({ ...current, agent_id: event.target.value }))}
            >
              <option value="">Barchasi</option>
              {agents.map((agent) => (
                <option key={agent.id} value={agent.id}>
                  {agent.name}
                  {agent.agent_type ? ` (${agent.agent_type})` : ''}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Sanadan">
            <input
              type="date"
              className="ui-input"
              value={filters.from}
              onChange={(event) => setFilters((current) => ({ ...current, from: event.target.value }))}
            />
          </Field>
          <Field label="Sanagacha">
            <input
              type="date"
              className="ui-input"
              value={filters.to}
              onChange={(event) => setFilters((current) => ({ ...current, to: event.target.value }))}
            />
          </Field>
        </Fields>
      </Card>

      <Stats>
        <Stat label="Kredit jami" value={formatMoneyWithCny(summary.total_plus_usd, summary.total_plus_cny)} tone="warn" />
        <Stat label="Debit jami" value={formatMoneyWithCny(summary.total_minus_usd, summary.total_minus_cny)} tone="success" />
        <Stat label="Qoldiq" value={formatMoneyWithCny(summary.balance_usd, summary.balance_cny)} />
        <Stat label="Avans qoldig'i (hozirgi)" value={formatMoneyWithCny(summary.advance_usd, summary.advance_cny)} />
      </Stats>

      <Card icon="📒" count={mergedEntries.length}>
        {loading ? (
          <Skeleton rows={5} />
        ) : emptyMessage ? (
          <EmptyState>{emptyMessage}</EmptyState>
        ) : (
          <div className="ui-table-wrap ui-table-wrap--tall">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Sana</th>
                  <th>Agent / Ombor</th>
                  <th>Harakat</th>
                  <th>Manba</th>
                  <th>Zayavka</th>
                  <th>Izoh</th>
                  <th className="ui-num">Kredit</th>
                  <th className="ui-num">Debit</th>
                </tr>
              </thead>
              <tbody>
                {mergedEntries.map((entry) => (
                  <tr key={entry._key}>
                    <td className="ui-muted">{formatDateTime(entry.created_at)}</td>
                    <td>
                      {entry._kind === 'warehouse'
                        ? `🏭 ${entry.warehouse_name || `#${entry.warehouse_id}`}`
                        : entry.agent_name || '—'}
                    </td>
                    <td>
                      <Badge tone={entry.direction === 'plus' ? 'warn' : 'success'}>
                        {entry._kind === 'warehouse'
                          ? getWarehouseLedgerEntryTypeLabel(entry.entry_type)
                          : getAgentLedgerEntryTypeLabel(entry.entry_type)}
                      </Badge>
                    </td>
                    <td>{entry._kind === 'warehouse' ? renderWarehouseSource(entry) : renderSourceCell(entry)}</td>
                    <td>
                      {entry.zayavka_name
                        ? `${entry.zayavka_name} (#${entry.zayavka_id})`
                        : entry.zayavka_id
                          ? `#${entry.zayavka_id}`
                          : '—'}
                    </td>
                    <td className="ui-truncate ui-col-comment">{entry.comment || '—'}</td>
                    <td className="ui-num ui-amount--out">
                      {entry.direction === 'plus' ? formatMoneyWithCny(entry.amount_usd, entry.amount_cny, entry.usd_cny_rate) : ''}
                    </td>
                    <td className="ui-num ui-amount--in">
                      {entry.direction === 'minus' ? formatMoneyWithCny(entry.amount_usd, entry.amount_cny, entry.usd_cny_rate) : ''}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <Stats>
        <Stat label="Ombor kirim (Kredit)" value={formatMoneyWithCny(warehouseSummary.total_plus_usd, warehouseSummary.total_plus_cny)} tone="warn" />
        <Stat label="Ombor chiqim (Debit)" value={formatMoneyWithCny(warehouseSummary.total_minus_usd, warehouseSummary.total_minus_cny)} tone="success" />
        <Stat label="Ombor qoldiq" value={formatMoneyWithCny(warehouseSummary.balance_usd, warehouseSummary.balance_cny)} />
      </Stats>

      <Dialog open={exceptionDialog.open} title="Muammo tafsiloti" size="wide" onClose={closeExceptionDialog}>
        {exceptionDialog.loading ? (
          <Skeleton rows={2} />
        ) : exceptionDialog.error ? (
          <Banner tone="danger">{exceptionDialog.error}</Banner>
        ) : exception ? (
          <InfoGrid
            items={[
              { label: 'Muammo ID', value: `#${exception.id}` },
              { label: 'Holat', value: getExceptionStatusLabel(exception.status) },
              { label: 'Muammo turi', value: getExceptionCodeLabel(exception.exception_code) },
              { label: 'Miqdor', value: exception.quantity ?? '—' },
              { label: 'Summa', value: formatMoneyWithCny(exception.amount_usd, exception.amount_cny, exception.usd_cny_rate) },
              { label: 'Ombor', value: `${exception.warehouse_name || '—'} · #${exception.warehouse_id}` },
              {
                label: 'Zayavka',
                value: exception.zayavka_name
                  ? `#${exception.zayavka_id} ${exception.zayavka_name}`
                  : `#${exception.zayavka_id || '—'}`,
              },
              { label: 'Yuk', value: exception.cargo_name || `#${exception.cargo_item_id}` },
              { label: 'Izoh', value: exception.comment || '—' },
              {
                label: 'Qabul qilgan',
                value: exception.created_by
                  ? `#${exception.created_by} ${exception.created_by_username || ''}`.trim()
                  : exception.created_by_username || '—',
              },
              { label: 'Yaratilgan', value: formatDateTime(exception.created_at) },
            ]}
          />
        ) : null}
      </Dialog>
    </Page>
  )
}

export default AgentReportPage
