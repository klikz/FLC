import { useMemo, useState } from 'react'
import { formatMoneyWithCny } from '../utils/agentReport'
import { MONEY_MASK } from '../utils/money'
import { Badge, Button, Card, EmptyState, SearchInput, Skeleton } from '../ui'

/**
 * Mashinaga ortiladigan yuklar jadvali (tracking yaratish, tashqi → ichki yuklash).
 * rows: [{ id, zayavka_id, zayavka_name, name, model, available, planned, weight, volume_m3, blocked, blockedLabel }]
 * Qator bosilganda tanlanadi; zayavka sarlavhasidagi checkbox butun guruhni tanlaydi.
 */
function LoadCargoTable({
  rows,
  loading,
  emptyText,
  selectedIds,
  quantities,
  onToggle,
  onToggleMany,
  onQuantityChange,
  pricedById,
  pricedCnyById,
  canViewMoney,
  extraColumn,
}) {
  const [search, setSearch] = useState('')
  const selected = useMemo(() => new Set(selectedIds), [selectedIds])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return rows
    return rows.filter((row) =>
      [row.name, row.model, row.zayavka_name, `#${row.zayavka_id}`]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    )
  }, [rows, search])

  const groups = useMemo(() => {
    const map = new Map()
    filtered.forEach((row) => {
      if (!map.has(row.zayavka_id)) {
        map.set(row.zayavka_id, { id: row.zayavka_id, name: row.zayavka_name, rows: [] })
      }
      map.get(row.zayavka_id).rows.push(row)
    })
    return [...map.values()]
  }, [filtered])

  const selectable = filtered.filter((row) => !row.blocked)
  const allSelected = selectable.length > 0 && selectable.every((row) => selected.has(row.id))
  const columnCount = 7 + (extraColumn ? 1 : 0)

  return (
    <Card
      title="Ortiladigan yuklar"
      icon="📦"
      count={selectedIds.length}
      flush
      actions={
        rows.length > 0 && (
          <>
            <SearchInput
              placeholder="Yuk yoki zayavka..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              data-no-expand
            />
            <Button
              variant="ghost"
              size="sm"
              disabled={selectable.length === 0}
              onClick={() => onToggleMany(selectable, !allSelected)}
            >
              {allSelected ? 'Bekor qilish' : 'Hammasini tanlash'}
            </Button>
          </>
        )
      }
    >
      <div className="ui-card__pad">
        {loading && <Skeleton rows={3} />}
        {!loading && rows.length === 0 && <EmptyState>{emptyText}</EmptyState>}
        {!loading && rows.length > 0 && filtered.length === 0 && <EmptyState>Qidiruv bo&apos;yicha yuk topilmadi</EmptyState>}
        {!loading && filtered.length > 0 && (
          <div className="ui-table-wrap ui-table-wrap--tall">
            <table className="ui-table ui-table--clickable">
              <thead>
                <tr>
                  <th className="ui-col-check" aria-label="Tanlash" />
                  <th>Yuk</th>
                  <th className="ui-num">Mavjud</th>
                  <th className="ui-col-qty">Ortiladi</th>
                  <th className="ui-num">kg · m³</th>
                  <th className="ui-num">CW</th>
                  <th className="ui-num">Ulush</th>
                  {extraColumn && <th className="ui-num">{extraColumn.header}</th>}
                </tr>
              </thead>
              {groups.map((group) => {
                const groupRows = group.rows.filter((row) => !row.blocked)
                const groupAll = groupRows.length > 0 && groupRows.every((row) => selected.has(row.id))
                const groupSome = groupRows.some((row) => selected.has(row.id))
                return (
                  <tbody key={group.id}>
                    <tr className="ui-table__group">
                      <td className="ui-col-check">
                        <input
                          type="checkbox"
                          className="ui-check"
                          checked={groupAll}
                          disabled={groupRows.length === 0}
                          ref={(node) => {
                            if (node) node.indeterminate = groupSome && !groupAll
                          }}
                          onChange={() => onToggleMany(groupRows, !groupAll)}
                          aria-label={`Zayavka #${group.id} yuklarini tanlash`}
                        />
                      </td>
                      <td colSpan={columnCount - 1}>
                        <strong>
                          Zayavka #{group.id} {group.name}
                        </strong>
                        <span className="ui-muted"> · {group.rows.length} ta yuk</span>
                      </td>
                    </tr>
                    {group.rows.map((row) => {
                      const checked = !row.blocked && selected.has(row.id)
                      const raw = quantities[row.id]
                      const shipped = Number(raw ?? row.available)
                      const ratio = row.planned > 0 ? shipped / row.planned : 0
                      const over = checked && shipped > row.available
                      const usd = pricedById[row.id]?.amount || 0
                      const cny = pricedCnyById[row.id]?.amount || 0
                      return (
                        <tr
                          key={row.id}
                          className={row.blocked ? 'is-issue' : checked ? 'is-selected' : undefined}
                          onClick={() => onToggle(row)}
                        >
                          <td className="ui-col-check">
                            <input
                              type="checkbox"
                              className="ui-check"
                              checked={checked}
                              disabled={row.blocked}
                              onChange={() => onToggle(row)}
                              onClick={(event) => event.stopPropagation()}
                              aria-label={`${row.name} tanlash`}
                            />
                          </td>
                          <td>
                            <div className="ui-cell">
                              <strong className="ui-truncate">{row.name}</strong>
                              {(row.model || row.blocked) && (
                                <small>
                                  {row.model}
                                  {row.blocked && (
                                    <>
                                      {' '}
                                      <Badge tone="danger">{row.blockedLabel || 'Muammo'}</Badge>
                                    </>
                                  )}
                                </small>
                              )}
                            </div>
                          </td>
                          <td className="ui-num">
                            {row.available}
                            {row.planned > row.available && <span className="ui-muted"> / {row.planned}</span>}
                          </td>
                          <td className="ui-col-qty" onClick={(event) => event.stopPropagation()}>
                            {checked ? (
                              <div className="ui-cell">
                                <input
                                  type="number"
                                  min="0"
                                  max={row.available}
                                  step="any"
                                  className={`ui-input ui-input--sm ui-input--num${over ? ' is-invalid' : ''}`}
                                  value={raw ?? ''}
                                  onChange={(event) => onQuantityChange(row.id, event.target.value)}
                                  aria-label={`${row.name} ortiladigan miqdor`}
                                />
                                {over && <span className="ui-field__error">Maks. {row.available}</span>}
                              </div>
                            ) : (
                              <span className="ui-muted">—</span>
                            )}
                          </td>
                          <td className="ui-num">
                            {checked ? (
                              <div className="ui-cell ui-cell--end">
                                <span>{((Number(row.weight) || 0) * ratio).toFixed(1)} kg</span>
                                <small>{((Number(row.volume_m3) || 0) * ratio).toFixed(2)} m³</small>
                              </div>
                            ) : (
                              <span className="ui-muted">—</span>
                            )}
                          </td>
                          <td className="ui-num">
                            {pricedById[row.id] ? pricedById[row.id].cw.toFixed(3) : <span className="ui-muted">—</span>}
                          </td>
                          <td className="ui-num">
                            {!checked ? (
                              <span className="ui-muted">—</span>
                            ) : canViewMoney ? (
                              formatMoneyWithCny(usd, cny)
                            ) : (
                              MONEY_MASK
                            )}
                          </td>
                          {extraColumn && <td className="ui-num">{extraColumn.render(row, checked, usd, cny)}</td>}
                        </tr>
                      )
                    })}
                  </tbody>
                )
              })}
            </table>
          </div>
        )}
      </div>
    </Card>
  )
}

export default LoadCargoTable
