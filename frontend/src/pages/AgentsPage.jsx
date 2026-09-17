import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { createAgent, deleteAgent, fetchAgents } from '../services/api'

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
    <section className="content-card content-card--fill">
      <div className="content-card__header content-card__header--actions">
        <div>
          <h1>Agentlar ro&apos;yxati</h1>
          <p>Tracking va ichki chiqim uchun alohida agent ro&apos;yxatlari</p>
          <div className="alerts-filter-pills">
            {AGENT_TYPES.map((item) => (
              <button
                key={item.value}
                type="button"
                className={`alerts-filter-pills__pill ${agentType === item.value ? 'is-active' : ''}`}
                onClick={() => setAgentType(item.value)}
              >
                {item.label}
              </button>
            ))}
          </div>
        </div>
        <button
          type="button"
          className="primary-button"
          onClick={() => setShowForm((open) => !open)}
        >
          {showForm ? 'Bekor qilish' : 'Yangi agent'}
        </button>
      </div>

      {showForm && (
        <form className="create-user-form" onSubmit={handleCreate}>
          <h2>Yangi agent</h2>
          <div className="create-user-form__grid create-user-form__grid--stacked">
            <label>
              Ro&apos;yxat
              <select value={agentType} onChange={(event) => setAgentType(event.target.value)}>
                {AGENT_TYPES.map((item) => (
                  <option key={item.value} value={item.value}>
                    {item.label}
                  </option>
                ))}
              </select>
            </label>
            <label>
              Nomi
              <input
                name="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Masalan: Agent Zhang"
                required
              />
            </label>
          </div>
          <button type="submit" className="primary-button" disabled={creating}>
            {creating ? 'Yaratilmoqda...' : 'Yaratish'}
          </button>
        </form>
      )}

      {loading && <p className="content-message">Yuklanmoqda...</p>}
      {!loading && items.length === 0 && (
        <p className="content-message">Agentlar topilmadi</p>
      )}
      {!loading && items.length > 0 && (
        <div className="table-wrap table-wrap--fill">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nomi</th>
                <th>Ro&apos;yxat</th>
                <th>Yaratilgan</th>
                <th>Moliya</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="data-table__id">{item.id}</td>
                  <td>{item.name}</td>
                  <td>{getAgentTypeLabel(item.agent_type)}</td>
                  <td className="data-table__date">{new Date(item.created_at).toLocaleString('uz-UZ')}</td>
                  <td>
                    <Link to={`/moliya/chiqim?agent_id=${item.id}`} className="table-action-link">
                      Chiqim
                    </Link>
                    {' · '}
                    <Link to={`/hisobot/agentlar?agent_id=${item.id}`} className="table-action-link">
                      Hisobot
                    </Link>
                  </td>
                  <td>
                    <button
                      type="button"
                      className="danger-button danger-button--compact"
                      disabled={deletingId === item.id}
                      onClick={() => handleDelete(item.id)}
                    >
                      {deletingId === item.id ? '...' : 'O\'chirish'}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default AgentsPage
