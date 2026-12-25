import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { createReceiver, deleteReceiver, fetchCashReceiverUnpaid, fetchReceivers } from '../services/api'
import { formatMoneyWithCny } from '../utils/agentReport'
import { hasMoney, receiverFinalStatus } from '../utils/moliya'
import InlineCreateCard from '../components/InlineCreateCard'
import { formatDateTime } from '../utils/formatters'
import { Badge, Button, Card, Count, EmptyState, Field, Page, PageHeader, SearchInput, Skeleton } from '../ui'

function FinalStatusCell({ usd, cny }) {
  const status = receiverFinalStatus(usd, cny)
  if (status.tone === 'neutral') return <Badge>{status.label}</Badge>
  const amount = status.tone === 'neg' ? status.due : status.extra
  return (
    <Badge tone={status.tone === 'neg' ? 'danger' : 'success'}>
      {status.tone === 'neg' ? "To'lashi kerak " : 'Ortiqcha '}
      {formatMoneyWithCny(amount.usd, amount.cny)}
    </Badge>
  )
}

function ReceiversPage() {
  const [items, setItems] = useState([])
  const [parties, setParties] = useState({})
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [name, setName] = useState('')
  const [search, setSearch] = useState('')

  useEffect(() => {
    let active = true
    async function init() {
      try {
        const [data, unpaid] = await Promise.all([
          fetchReceivers(),
          fetchCashReceiverUnpaid().catch(() => ({ parties: [] })),
        ])
        if (active) {
          setItems(data)
          const map = {}
          for (const party of unpaid.parties || []) {
            map[party.id] = party
          }
          setParties(map)
        }
      } catch {
        if (active) {
          setItems([])
          setParties({})
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }
    init()
    return () => {
      active = false
    }
  }, [])

  const handleCreate = async (event) => {
    event.preventDefault()
    setCreating(true)
    try {
      const item = await createReceiver({ name })
      setItems((current) => {
        const without = current.filter((row) => row.id !== item.id)
        return [...without, item].sort((a, b) => a.name.localeCompare(b.name))
      })
      setName('')
      setShowForm(false)
    } catch {
      // toast interceptor shows backend error
    } finally {
      setCreating(false)
    }
  }

  const handleDelete = async (id) => {
    setDeletingId(id)
    try {
      await deleteReceiver(id)
      setItems((current) => current.filter((item) => item.id !== id))
    } catch {
      // toast interceptor shows backend error
    } finally {
      setDeletingId(null)
    }
  }

  const filtered = items.filter((item) => !search.trim() || item.name.toLowerCase().includes(search.trim().toLowerCase()))

  return (
    <Page>
      <PageHeader
        title="Qabul qiluvchilar (mijozlar)"
        badges={<Count>{items.length}</Count>}
        subtitle="Mijozlar va ularning hisob holati — nomni bosib moliya kirimiga o'ting"
        actions={
          <>
            <SearchInput placeholder="Qidirish..." value={search} onChange={(event) => setSearch(event.target.value)} data-no-expand />
            <Button variant={showForm ? 'ghost' : 'primary'} onClick={() => setShowForm((open) => !open)}>
              {showForm ? 'Bekor qilish' : '＋ Yangi qabul qiluvchi'}
            </Button>
          </>
        }
      />

      {showForm && (
        <InlineCreateCard title="Yangi qabul qiluvchi" onSubmit={handleCreate} creating={creating}>
          <Field label="Nomi" required>
            <input
              className="ui-input"
              name="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Masalan: XYZ Trade"
              required
              autoFocus
            />
          </Field>
        </InlineCreateCard>
      )}

      <Card>
        {loading && <Skeleton rows={4} />}
        {!loading && items.length === 0 && <EmptyState>Qabul qiluvchilar topilmadi</EmptyState>}
        {!loading && items.length > 0 && filtered.length === 0 && <EmptyState>Qidiruv bo&apos;yicha topilmadi</EmptyState>}
        {!loading && filtered.length > 0 && (
          <div className="ui-table-wrap ui-table-wrap--tall">
            <table className="ui-table">
              <thead>
                <tr>
                  <th className="ui-col-check">ID</th>
                  <th>Nomi</th>
                  <th className="ui-num">Oldindan to&apos;lov</th>
                  <th className="ui-num">Qarz</th>
                  <th className="ui-num">To&apos;lanmagan</th>
                  <th>Yakuniy holat</th>
                  <th>Yaratilgan</th>
                  <th className="ui-col-actions" />
                </tr>
              </thead>
              <tbody>
                {filtered.map((item) => {
                  const money = parties[item.id]
                  return (
                    <tr key={item.id}>
                      <td className="ui-muted">{item.id}</td>
                      <td>
                        <Link to={`/moliya/kirim?receiver_id=${item.id}`} className="ui-link ui-link--plain">
                          <strong>{item.name}</strong>
                        </Link>
                      </td>
                      <td className={`ui-num${hasMoney({ usd: money?.advance_usd, cny: money?.advance_cny }) ? ' ui-amount--in' : ''}`}>
                        {formatMoneyWithCny(money?.advance_usd || 0, money?.advance_cny || 0)}
                      </td>
                      <td className={`ui-num${hasMoney({ usd: money?.debt_usd, cny: money?.debt_cny }) ? ' ui-amount--out' : ''}`}>
                        {formatMoneyWithCny(money?.debt_usd || 0, money?.debt_cny || 0)}
                      </td>
                      <td className="ui-num">{formatMoneyWithCny(money?.unpaid_usd || 0, money?.unpaid_cny || 0)}</td>
                      <td>
                        <FinalStatusCell usd={money?.final_usd} cny={money?.final_cny} />
                      </td>
                      <td className="ui-muted">{formatDateTime(item.created_at)}</td>
                      <td className="ui-col-actions">
                        <Button variant="danger" size="sm" disabled={deletingId === item.id} onClick={() => handleDelete(item.id)}>
                          {deletingId === item.id ? '...' : "O'chirish"}
                        </Button>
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

export default ReceiversPage
