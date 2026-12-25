import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { createAgent, deleteAgent, fetchAgents } from '../services/api'
import InlineCreateCard from '../components/InlineCreateCard'
import { formatDateTime } from '../utils/formatters'
import { Badge, Button, Card, Count, EmptyState, Field, Page, PageHeader, Segmented, Skeleton } from '../ui'

const AGENT_TYPES = [
  { value: 'tracking', label: "Ro'yhat 1 / Tracking" },
  { value: 'transfer', label: "Ro'yhat 2 / Ichki chiqim" },
]

function getAgentTypeLabel(agentType) {
  return AGENT_TYPES.find((item) => item.value === agentType)?.label || agentType || '-'
}

function AgentsPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [name, setName] = useState('')
  const [agentType, setAgentType] = useState('tracking')

  useEffect(() => {
    let active = true
    async function init() {
      try {
        const data = await fetchAgents(agentType)
        if (active) {
          setItems(data)
        }
      } catch {
        if (active) {
          setItems([])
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
  }, [agentType])

  const handleCreate = async (event) => {
    event.preventDefault()
    setCreating(true)
    try {
      const item = await createAgent({ name, agent_type: agentType })
      setItems((current) => [...current.filter((row) => row.id !== item.id), item].sort((a, b) => a.name.localeCompare(b.name)))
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
      await deleteAgent(id)
      setItems((current) => current.filter((item) => item.id !== id))
    } catch {
      // toast interceptor shows backend error
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <Page>
      <PageHeader
        title="Agentlar"
        badges={<Count>{items.length}</Count>}
        subtitle="Tracking va ichki chiqim uchun alohida agent ro'yxatlari"
        actions={
          <>
            <Segmented label="Agent ro'yxati" value={agentType} onChange={setAgentType} options={AGENT_TYPES} />
            <Button variant={showForm ? 'ghost' : 'primary'} onClick={() => setShowForm((open) => !open)}>
              {showForm ? 'Bekor qilish' : '＋ Yangi agent'}
            </Button>
          </>
        }
      />

      {showForm && (
        <InlineCreateCard title="Yangi agent" onSubmit={handleCreate} creating={creating}>
          <Field label="Ro'yxat">
            <select className="ui-select" value={agentType} onChange={(event) => setAgentType(event.target.value)}>
              {AGENT_TYPES.map((item) => (
                <option key={item.value} value={item.value}>
                  {item.label}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Nomi" required>
            <input
              className="ui-input"
              name="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Masalan: Agent Zhang"
              required
              autoFocus
            />
          </Field>
        </InlineCreateCard>
      )}

      <Card>
        {loading && <Skeleton rows={4} />}
        {!loading && items.length === 0 && <EmptyState>Agentlar topilmadi</EmptyState>}
        {!loading && items.length > 0 && (
          <div className="ui-table-wrap ui-table-wrap--tall">
            <table className="ui-table">
              <thead>
                <tr>
                  <th className="ui-col-check">ID</th>
                  <th>Nomi</th>
                  <th>Ro&apos;yxat</th>
                  <th>Yaratilgan</th>
                  <th>Moliya</th>
                  <th className="ui-col-actions" />
                </tr>
              </thead>
              <tbody>
                {items.map((item) => (
                  <tr key={item.id}>
                    <td className="ui-muted">{item.id}</td>
                    <td>
                      <strong>{item.name}</strong>
                    </td>
                    <td>
                      <Badge tone="info">{getAgentTypeLabel(item.agent_type)}</Badge>
                    </td>
                    <td className="ui-muted">{formatDateTime(item.created_at)}</td>
                    <td>
                      <div className="ui-row">
                        <Link to={`/moliya/chiqim?agent_id=${item.id}`} className="ui-link">
                          Chiqim
                        </Link>
                        <Link to={`/hisobot/agentlar?agent_id=${item.id}`} className="ui-link">
                          Hisobot
                        </Link>
                      </div>
                    </td>
                    <td className="ui-col-actions">
                      <Button variant="danger" size="sm" disabled={deletingId === item.id} onClick={() => handleDelete(item.id)}>
                        {deletingId === item.id ? '...' : "O'chirish"}
                      </Button>
                    </td>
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

export default AgentsPage
