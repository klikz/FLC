import { useEffect, useMemo, useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import Modal from '../components/Modal'
import { fetchAgentReport, fetchWarehouseExceptions } from '../services/api'
import { formatDateTime } from '../utils/formatters'
import {
  formatMoneyWithCny,
  getAgentLedgerEntryTypeLabel,
  getAgentLedgerSourceLabel,
} from '../utils/agentReport'
import { getExceptionCodeLabel, getExceptionStatusLabel } from '../utils/warehouseExceptions'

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

  const emptyMessage = useMemo(() => {
    if (loading) return ''
    if (entries.length > 0) return ''
    if (filters.agent_id || filters.from || filters.to) {
      return 'Tanlangan filter bo\'yicha harakatlar topilmadi'
    }
    return 'Hozircha agent ledger yozuvlari yo\'q'
  }, [entries.length, filters.agent_id, filters.from, filters.to, loading])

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

  function renderSourceCell(entry) {
    const label = getAgentLedgerSourceLabel(entry)
    if (label === '-') {
      return label
    }
    if (entry.entry_type === 'warehouse_exception_charge') {
      return (
        <button
          type="button"
          className="table-action-link table-action-link--button"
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
      <Link to={href} className="table-action-link">
        {label}
      </Link>
    )
  }

  return (
    <section className="content-card content-card--fill agent-report-page">
      <div className="content-card__header">
        <h1>Hisobot — Agentlar</h1>
        <p>Agentlar bo&apos;yicha USD ledger harakatlari va qoldiq (CNY snapshot bilan)</p>
      </div>

      <div className="agent-report-filters">
        <label>
          Agent
          <select
            value={filters.agent_id}
            onChange={(event) =>
              setFilters((current) => ({ ...current, agent_id: event.target.value }))
            }
          >
            <option value="">Barchasi</option>
            {agents.map((agent) => (
              <option key={agent.id} value={agent.id}>
                {agent.name}
                {agent.agent_type ? ` (${agent.agent_type})` : ''}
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

      <div className="agent-report-summary">
        <article className="agent-report-summary__card agent-report-summary__card--plus">
          <span className="agent-report-summary__label">+ Jami USD</span>
          <strong className="agent-report-summary__value">
            {formatMoneyWithCny(summary.total_plus_usd, summary.total_plus_cny)}
          </strong>
        </article>
        <article className="agent-report-summary__card agent-report-summary__card--minus">
          <span className="agent-report-summary__label">- Jami USD</span>
          <strong className="agent-report-summary__value">
            {formatMoneyWithCny(summary.total_minus_usd, summary.total_minus_cny)}
          </strong>
        </article>
        <article className="agent-report-summary__card agent-report-summary__card--balance">
          <span className="agent-report-summary__label">Qoldiq USD</span>
          <strong className="agent-report-summary__value">
            {formatMoneyWithCny(summary.balance_usd, summary.balance_cny)}
          </strong>
        </article>
      </div>

      {loading ? (
        <p className="content-message">Yuklanmoqda...</p>
      ) : emptyMessage ? (
        <p className="content-message">{emptyMessage}</p>
      ) : (
        <div className="table-scroll">
          <table className="data-table">
            <thead>
              <tr>
                <th>Sana</th>
                <th>Agent</th>
                <th>Harakat</th>
                <th>Manba</th>
                <th>Zayavka</th>
                <th>Izoh</th>
                <th>+ USD</th>
                <th>- USD</th>
              </tr>
            </thead>
            <tbody>
              {entries.map((entry) => (
                <tr key={entry.id}>
                  <td className="data-table__date">{formatDateTime(entry.created_at)}</td>
                  <td>{entry.agent_name || '-'}</td>
                  <td>
                    <span
                      className={`agent-report-badge agent-report-badge--${entry.direction}`}
                    >
                      {getAgentLedgerEntryTypeLabel(entry.entry_type)}
                    </span>
                  </td>
                  <td>{renderSourceCell(entry)}</td>
                  <td>
                    {entry.zayavka_name
                      ? `${entry.zayavka_name} (#${entry.zayavka_id})`
                      : entry.zayavka_id
                        ? `#${entry.zayavka_id}`
                        : '-'}
                  </td>
                  <td>{entry.comment || '-'}</td>
                  <td className="agent-report-amount agent-report-amount--plus">
                    {entry.direction === 'plus'
                      ? formatMoneyWithCny(entry.amount_usd, entry.amount_cny, entry.usd_cny_rate)
                      : '-'}
                  </td>
                  <td className="agent-report-amount agent-report-amount--minus">
                    {entry.direction === 'minus'
                      ? formatMoneyWithCny(entry.amount_usd, entry.amount_cny, entry.usd_cny_rate)
                      : '-'}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <Modal
        open={exceptionDialog.open}
        title="Muammo tafsiloti"
        onClose={() =>
          setExceptionDialog({
            open: false,
            loading: false,
            error: '',
            entry: null,
            item: null,
          })
        }
        className="zayavka-preview-modal__content--compact"
      >
        <div className="resolve-dialog__summary">
          {exceptionDialog.loading ? (
            <p className="content-message">Yuklanmoqda...</p>
          ) : exceptionDialog.error ? (
            <p className="content-error">{exceptionDialog.error}</p>
          ) : exceptionDialog.item ? (
            <>
              <div className="resolve-dialog__stat">
                <span className="resolve-dialog__stat-label">Muammo ID</span>
                <strong>#{exceptionDialog.item.id}</strong>
              </div>
              <div className="resolve-dialog__stat">
                <span className="resolve-dialog__stat-label">Holat</span>
                <strong>{getExceptionStatusLabel(exceptionDialog.item.status)}</strong>
              </div>
              <div className="resolve-dialog__stat">
                <span className="resolve-dialog__stat-label">Muammo turi</span>
                <strong>{getExceptionCodeLabel(exceptionDialog.item.exception_code)}</strong>
              </div>
              <div className="resolve-dialog__stat">
                <span className="resolve-dialog__stat-label">Miqdor</span>
                <strong>{exceptionDialog.item.quantity ?? '-'}</strong>
              </div>
              <div className="resolve-dialog__stat">
                <span className="resolve-dialog__stat-label">Summa</span>
                <strong>
                  {formatMoneyWithCny(
                    exceptionDialog.item.amount_usd,
                    exceptionDialog.item.amount_cny,
                    exceptionDialog.item.usd_cny_rate,
                  )}
                </strong>
              </div>
              <div className="resolve-dialog__stat">
                <span className="resolve-dialog__stat-label">Ombor ID</span>
                <strong>#{exceptionDialog.item.warehouse_id}</strong>
              </div>
              <div className="resolve-dialog__stat">
                <span className="resolve-dialog__stat-label">Ombor nomi</span>
                <strong>{exceptionDialog.item.warehouse_name || '—'}</strong>
              </div>
              <div className="resolve-dialog__stat resolve-dialog__stat--wide">
                <span className="resolve-dialog__stat-label">Zayavka</span>
                <strong>
                  {exceptionDialog.item.zayavka_name
                    ? `#${exceptionDialog.item.zayavka_id} ${exceptionDialog.item.zayavka_name}`
                    : `#${exceptionDialog.item.zayavka_id || '-'}`}
                </strong>
              </div>
              <div className="resolve-dialog__stat resolve-dialog__stat--wide">
                <span className="resolve-dialog__stat-label">Yuk</span>
                <strong>
                  {exceptionDialog.item.cargo_name || `#${exceptionDialog.item.cargo_item_id}`}
                </strong>
              </div>
              <div className="resolve-dialog__stat resolve-dialog__stat--wide">
                <span className="resolve-dialog__stat-label">Izoh</span>
                <strong>{exceptionDialog.item.comment || '—'}</strong>
              </div>
              <div className="resolve-dialog__stat resolve-dialog__stat--wide">
                <span className="resolve-dialog__stat-label">Qabul qilgan account</span>
                <strong>
                  {exceptionDialog.item.created_by
                    ? `#${exceptionDialog.item.created_by} ${exceptionDialog.item.created_by_username || ''}`.trim()
                    : exceptionDialog.item.created_by_username || '—'}
                </strong>
              </div>
              <div className="resolve-dialog__stat">
                <span className="resolve-dialog__stat-label">Yaratilgan</span>
                <strong>{formatDateTime(exceptionDialog.item.created_at)}</strong>
              </div>
            </>
          ) : null}
        </div>
      </Modal>
    </section>
  )
}

export default AgentReportPage
