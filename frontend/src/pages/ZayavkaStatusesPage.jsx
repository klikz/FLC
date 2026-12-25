import { useEffect, useState } from 'react'
import { fetchZayavkaStatuses } from '../services/api'
import { Card, Count, EmptyState, Page, PageHeader, Skeleton, StatusPill } from '../ui'

function ZayavkaStatusesPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    fetchZayavkaStatuses()
      .then((data) => active && setItems(data))
      .catch(() => active && setItems([]))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  return (
    <Page>
      <PageHeader title="Zayavka statuslari" badges={<Count>{items.length}</Count>} subtitle="Tizimdagi zayavka statuslari" />
      <Card>
        {loading && <Skeleton rows={4} />}
        {!loading && items.length === 0 && <EmptyState>Statuslar topilmadi</EmptyState>}
        {!loading && items.length > 0 && (
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Kod</th>
                  <th>Nomi</th>
                  <th>Rang</th>
                  <th>Ortish qoidasi</th>
                  <th className="ui-num">Tartib</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.code}>
                    <td className="ui-muted">{item.code}</td>
                    <td>
                      <StatusPill color={item.color}>{item.name}</StatusPill>
                    </td>
                    <td className="ui-muted">{item.color}</td>
                    <td>{item.load_rule || '—'}</td>
                    <td className="ui-num">{item.sort_order}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
    </Page>
  )
}

export default ZayavkaStatusesPage
