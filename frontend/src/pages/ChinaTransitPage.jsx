import { useEffect, useState } from 'react'
import { fetchInTransitWarehouseTransfers } from '../services/api'
import { ARRIVAL_TONE, getArrivalStatus } from '../utils/trackingArrival'
import { transferStatusLabel } from '../utils/transferStatus'
import { Badge, ButtonLink, Card, Count, EmptyState, Page, PageHeader, Plate, Skeleton } from '../ui'

function ChinaTransitPage() {
  const [transfers, setTransfers] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedTransfer, setSelectedTransfer] = useState(null)

  useEffect(() => {
    let active = true
    fetchInTransitWarehouseTransfers()
      .then((data) => active && setTransfers(data.transfers || []))
      .catch(() => active && setTransfers([]))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  return (
    <Page>
      <PageHeader
        title="Xitoy-tranzit"
        badges={<Count>{transfers.length}</Count>}
        subtitle="Tashqi ombordan ortilgan, ichki omborga yo'ldagi transferlar"
      />

      <Card flush>
        <div className="ui-card__pad ui-card__pad--top">
          {loading && <Skeleton rows={4} />}
          {!loading && transfers.length === 0 && <EmptyState>Yo&apos;ldagi transferlar yo&apos;q</EmptyState>}
          {!loading && transfers.length > 0 && (
            <div className="ui-table-wrap">
              <table className="ui-table ui-table--clickable">
                <thead>
                  <tr>
                    <th>Mashina</th>
                    <th>Agent</th>
                    <th>Yo&apos;nalish</th>
                    <th>Ortilish → yetib borish</th>
                    <th>Holat</th>
                    <th>Status</th>
                    <th className="ui-num">Yuklar</th>
                  </tr>
                </thead>
                <tbody>
                  {transfers.map((item) => {
                    const arrival = getArrivalStatus(item.loading_date, item.expected_arrival_date)
                    return (
                      <tr
                        key={item.id}
                        className={selectedTransfer?.id === item.id ? 'is-selected' : arrival.tone === 'late' ? 'is-late' : undefined}
                        onClick={() => setSelectedTransfer(item)}
                        onKeyDown={(event) => {
                          if (event.key === 'Enter' || event.key === ' ') {
                            event.preventDefault()
                            setSelectedTransfer(item)
                          }
                        }}
                        tabIndex={0}
                        role="button"
                      >
                        <td>
                          <div className="ui-cell">
                            <Plate>{item.car_number || '—'}</Plate>
                            <small>#{item.id}</small>
                          </div>
                        </td>
                        <td>{item.agent_name || item.driver_name || '—'}</td>
                        <td>
                          {item.from_warehouse_name} <span className="ui-arrow">→</span> {item.to_warehouse_name}
                        </td>
                        <td className="ui-muted">
                          {item.loading_date} → {item.expected_arrival_date || '—'}
                        </td>
                        <td>
                          <Badge tone={ARRIVAL_TONE[arrival.tone]}>{arrival.label}</Badge>
                        </td>
                        <td>
                          <Badge tone={item.status === 'partially_received' ? 'warn' : 'info'}>
                            {transferStatusLabel(item.status)}
                          </Badge>
                        </td>
                        <td className="ui-num">{item.lines?.length || 0}</td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>

      {selectedTransfer && (
        <Card
          accent
          icon="📦"
          title={
            <>
              Transfer #{selectedTransfer.id} <Plate>{selectedTransfer.car_number}</Plate>
            </>
          }
          actions={
            <ButtonLink to={`/ombor/xitoy-tranzit/${selectedTransfer.id}`} variant="secondary" size="sm">
              Hujjatlar / batafsil
            </ButtonLink>
          }
        >
          <div className="ui-table-wrap">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Zayavka</th>
                  <th>Yuk</th>
                  <th className="ui-num">Ortilgan</th>
                  <th className="ui-num">Qabul</th>
                  <th className="ui-num">Rad</th>
                  <th className="ui-num">Qolgan</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {(selectedTransfer.lines || []).map((line) => (
                  <tr key={line.id} className={line.is_complete ? 'is-ok' : undefined}>
                    <td>
                      #{line.zayavka_id} {line.zayavka_name || ''}
                    </td>
                    <td>
                      <div className="ui-cell">
                        <strong>{line.name}</strong>
                        {line.model && <small>{line.model}</small>}
                      </div>
                    </td>
                    <td className="ui-num">{line.shipped_quantity}</td>
                    <td className="ui-num">{line.accepted_quantity}</td>
                    <td className="ui-num">{line.rejected_quantity}</td>
                    <td className="ui-num">{line.remaining_quantity}</td>
                    <td>
                      <Badge tone={line.is_complete ? 'success' : 'info'}>{line.is_complete ? 'Yakunlangan' : "Yo'lda"}</Badge>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </Card>
      )}
    </Page>
  )
}

export default ChinaTransitPage
