import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'
import { createReceiver, deleteReceiver, fetchCashReceiverUnpaid, fetchReceivers } from '../services/api'
import { formatMoneyWithCny } from '../utils/agentReport'
import { hasMoney, receiverFinalStatus } from '../utils/moliya'

function FinalStatusCell({ usd, cny }) {
  const status = receiverFinalStatus(usd, cny)
  if (status.tone === 'neutral') return status.label
  const amount = status.tone === 'neg' ? status.due : status.extra
  return (
    <span className={status.tone === 'neg' ? 'moliya-unpaid__remaining--neg' : 'moliya-amount--in'}>
      {status.tone === 'neg' ? "To'lashi kerak " : 'Ortiqcha '}
      {formatMoneyWithCny(amount.usd, amount.cny)}
    </span>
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

  return (
    <section className="content-card content-card--fill">
      <div className="content-card__header content-card__header--actions">
        <div>
          <h1>Qabul qiluvchi</h1>
          <p>Qabul qiluvchilar ro&apos;yxati</p>
        </div>
        <button
          type="button"
          className="primary-button"
          onClick={() => setShowForm((open) => !open)}
        >
          {showForm ? 'Bekor qilish' : 'Yangi qabul qiluvchi'}
        </button>
      </div>

      {showForm && (
        <form className="create-user-form" onSubmit={handleCreate}>
          <h2>Yangi qabul qiluvchi</h2>
          <div className="create-user-form__grid create-user-form__grid--stacked">
            <label>
              Nomi
              <input
                name="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="Masalan: XYZ Trade"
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
        <p className="content-message">Qabul qiluvchilar topilmadi</p>
      )}
      {!loading && items.length > 0 && (
        <div className="table-wrap table-wrap--fill">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nomi</th>
                <th>Oldindan to&apos;lov</th>
                <th>Qarz</th>
                <th>To&apos;lanmagan</th>
                <th>Yakuniy holat</th>
                <th>Yaratilgan</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((item) => {
                const money = parties[item.id]
                return (
                <tr key={item.id}>
                  <td className="data-table__id">{item.id}</td>
                  <td>
                    <Link to={`/moliya/kirim?receiver_id=${item.id}`} className="table-action-link">
                      {item.name}
                    </Link>
                  </td>
                  <td className={hasMoney({ usd: money?.advance_usd, cny: money?.advance_cny }) ? 'moliya-amount--in' : undefined}>
                    {formatMoneyWithCny(money?.advance_usd || 0, money?.advance_cny || 0)}
                  </td>
                  <td className={hasMoney({ usd: money?.debt_usd, cny: money?.debt_cny }) ? 'moliya-unpaid__remaining--neg' : undefined}>
                    {formatMoneyWithCny(money?.debt_usd || 0, money?.debt_cny || 0)}
                  </td>
                  <td>{formatMoneyWithCny(money?.unpaid_usd || 0, money?.unpaid_cny || 0)}</td>
                  <td>
                    <FinalStatusCell usd={money?.final_usd} cny={money?.final_cny} />
                  </td>
                  <td className="data-table__date">{new Date(item.created_at).toLocaleString('uz-UZ')}</td>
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
                )
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default ReceiversPage
