import { useEffect, useState } from 'react'
import { createWarehouse, deleteWarehouse, fetchWarehouses } from '../services/api'

const PAGE_COPY = {
  tashqi: {
    title: 'Tashqi omborlar',
    description: 'Tashqi omborlar ro\'yxatini boshqarish',
    empty: 'Tashqi omborlar topilmadi',
    formTitle: 'Yangi tashqi ombor',
    placeholder: 'Masalan: Guangzhou ombori',
    button: 'Yangi tashqi ombor',
  },
  ichki: {
    title: 'Ichki omborlar',
    description: 'Ichki omborlar ro\'yxatini boshqarish',
    empty: 'Ichki omborlar topilmadi',
    formTitle: 'Yangi ichki ombor',
    placeholder: 'Masalan: Toshkent markaziy ombor',
    button: 'Yangi ichki ombor',
  },
}

function WarehousesPage({ warehouseType = 'tashqi' }) {
  const copy = PAGE_COPY[warehouseType] || PAGE_COPY.tashqi
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [showForm, setShowForm] = useState(false)
  const [deletingId, setDeletingId] = useState(null)
  const [name, setName] = useState('')

  useEffect(() => {
    let active = true
    async function init() {
      setLoading(true)
      try {
        const data = await fetchWarehouses(warehouseType)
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
  }, [warehouseType])

  const handleCreate = async (event) => {
    event.preventDefault()
    setCreating(true)
    try {
      const item = await createWarehouse({ name, warehouse_type: warehouseType })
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
      await deleteWarehouse(id)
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
          <h1>{copy.title}</h1>
          <p>{copy.description}</p>
        </div>
        <button
          type="button"
          className="primary-button"
          onClick={() => setShowForm((open) => !open)}
        >
          {showForm ? 'Bekor qilish' : copy.button}
        </button>
      </div>

      {showForm && (
        <form className="create-user-form" onSubmit={handleCreate}>
          <h2>{copy.formTitle}</h2>
          <div className="create-user-form__grid create-user-form__grid--stacked">
            <label>
              Nomi
              <input
                name="name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder={copy.placeholder}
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
        <p className="content-message">{copy.empty}</p>
      )}
      {!loading && items.length > 0 && (
        <div className="table-wrap table-wrap--fill">
          <table className="data-table">
            <thead>
              <tr>
                <th>ID</th>
                <th>Nomi</th>
                <th>Yaratilgan</th>
                <th />
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="data-table__id">{item.id}</td>
                  <td>{item.name}</td>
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
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  )
}

export default WarehousesPage
