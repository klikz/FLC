import { useEffect, useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { fetchActiveZayavkas } from '../services/api'
import { formatDateTime } from '../utils/formatters'
import { formatStatusProgress } from '../utils/zayavkaStatus'
import { Badge, ButtonLink, Card, Count, EmptyState, Page, PageHeader, SearchInput, Skeleton, StatusPill } from '../ui'

function ZayavkaListPage() {
  const navigate = useNavigate()
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [search, setSearch] = useState('')

  useEffect(() => {
    let active = true
    fetchActiveZayavkas()
      .then((data) => active && setItems(data))
      .catch(() => active && setItems([]))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const filtered = useMemo(() => {
    const query = search.trim().toLowerCase()
    if (!query) return items
    return items.filter((item) =>
      [`#${item.id}`, item.general_name, item.supplier_name, item.receiver_name, item.status_name]
        .filter(Boolean)
        .some((value) => String(value).toLowerCase().includes(query)),
    )
  }, [items, search])

  const open = (id) => navigate(`/zayavka/${id}`)

  return (
    <Page>
      <PageHeader
        title="Zayavkalar"
        badges={<Count>{items.length}</Count>}
        subtitle="Faol zayavkalar"
        actions={
          <>
            <SearchInput
              placeholder="ID, nom, tomonlar, status..."
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              data-no-expand
            />
            <ButtonLink to="/zayavka/yaratish" variant="primary">
              ＋ Yangi zayavka
            </ButtonLink>
          </>
        }
      />

      <Card flush>
        <div className="ui-card__pad ui-card__pad--top">
          {loading && <Skeleton rows={5} />}
          {!loading && items.length === 0 && <EmptyState>Faol zayavkalar topilmadi</EmptyState>}
          {!loading && items.length > 0 && filtered.length === 0 && <EmptyState>Qidiruv bo&apos;yicha topilmadi</EmptyState>}
          {!loading && filtered.length > 0 && (
            <div className="ui-table-wrap">
              <table className="ui-table ui-table--clickable">
                <thead>
                  <tr>
                    <th>Zayavka</th>
                    <th>Yo&apos;nalish</th>
                    <th className="ui-num">Hajm</th>
                    <th>Status</th>
                    <th>Yaratilgan</th>
                  </tr>
                </thead>
                <tbody>
                  {filtered.map((item) => {
                    const progress = formatStatusProgress(item)
                    return (
                      <tr
                        key={item.id}
                        className={item.has_open_exception ? 'is-issue' : undefined}
                        onClick={() => open(item.id)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            open(item.id)
                          }
                        }}
                        tabIndex={0}
                        role="link"
                      >
                        <td>
                          <div className="ui-cell">
                            <strong>{item.general_name || '—'}</strong>
                            <small>#{item.id}</small>
                          </div>
                        </td>
                        <td>
                          {item.supplier_name || '—'} <span className="ui-arrow">→</span> {item.receiver_name || '—'}
                        </td>
                        <td className="ui-num">{Number(item.volume_m3 || 0).toFixed(2)} m³</td>
                        <td>
                          <div className="ui-row">
                            <StatusPill color={item.status_color}>
                              {item.status_name || item.status || '—'}
                              {progress ? ` ${progress}` : ''}
                            </StatusPill>
                            {item.has_open_exception && <Badge tone="danger">Muammo</Badge>}
                          </div>
                        </td>
                        <td className="ui-muted">{formatDateTime(item.created_at)}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>
    </Page>
  )
}

export default ZayavkaListPage
