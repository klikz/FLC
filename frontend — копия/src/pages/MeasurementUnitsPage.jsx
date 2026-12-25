import { useEffect, useState } from 'react'
import {
  createMeasurementUnit,
  deleteMeasurementUnit,
  fetchMeasurementUnits,
} from '../services/api'

function MeasurementUnitsPage() {
  const [units, setUnits] = useState([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [form, setForm] = useState({
    name: '',
    short_name: '',
  })

  useEffect(() => {
    let active = true

    async function init() {
      try {
        const data = await fetchMeasurementUnits()
        if (active) {
          setUnits(data)
        }
      } catch {
        if (active) {
          setUnits([])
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

  const handleFormChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleCreate = async (event) => {
    event.preventDefault()
    setCreating(true)

    try {
      const unit = await createMeasurementUnit(form)
      setUnits((current) => {
        const without = current.filter((row) => row.id !== unit.id)
        return [...without, unit].sort((a, b) => a.name.localeCompare(b.name))
      })
      setForm({ name: '', short_name: '' })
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
      await deleteMeasurementUnit(id)
      setUnits((current) => current.filter((unit) => unit.id !== id))
    } catch {
      // toast interceptor shows backend error
    } finally {
      setDeletingId(null)
    }
  }

  return (
    <section className="content-card content-card--fill measurement-units-page">
      <div className="content-card__header content-card__header--actions">
        <div>
          <h1>O&apos;lchov birliklari</h1>
          <p>Zayavkalarda ishlatiladigan o&apos;lchov birliklari</p>
        </div>
        <button
          type="button"
          className="primary-button"
          onClick={() => setShowForm((open) => !open)}
        >
          {showForm ? 'Bekor qilish' : 'Yangi birlik'}
        </button>
      </div>

      {showForm && (
        <form className="create-user-form" onSubmit={handleCreate}>
          <h2>Yangi o&apos;lchov birligi</h2>
          <div className="create-user-form__grid">
            <label>
              Nomi
              <input
                name="name"
                value={form.name}
                onChange={handleFormChange}
                placeholder="Kilogramm"
                required
              />
            </label>
            <label>
              Qisqa nom
              <input
                name="short_name"
                value={form.short_name}
                onChange={handleFormChange}
                placeholder="kg"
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

      {!loading && units.length === 0 && (
        <p className="content-message">O&apos;lchov birliklari topilmadi</p>
      )}

      {!loading && units.length > 0 && (
        <div className="table-wrap table-wrap--fill">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nomi</th>
                <th>Qisqa nom</th>
                <th>Yaratilgan</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {units.map((unit) => (
                <tr key={unit.id}>
                  <td className="data-table__id">{unit.id}</td>
                  <td>{unit.name}</td>
                  <td>{unit.short_name}</td>
                  <td className="data-table__date">
                    {new Date(unit.created_at).toLocaleString('uz-UZ')}
                  </td>
                  <td>
                    <button
                      type="button"
                      className="danger-button danger-button--compact"
                      disabled={deletingId === unit.id}
                      onClick={() => handleDelete(unit.id)}
                    >
                      {deletingId === unit.id ? '...' : 'O\'chirish'}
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

export default MeasurementUnitsPage
