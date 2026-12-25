import { useEffect, useState } from 'react'
import { createWarehouse, deleteWarehouse, fetchWarehouses } from '../services/api'
import InlineCreateCard from '../components/InlineCreateCard'
import { formatDateTime } from '../utils/formatters'
import { Button, Card, Count, EmptyState, Field, Page, PageHeader, Skeleton } from '../ui'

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
    <Page>
      <PageHeader
        title={copy.title}
        badges={<Count>{items.length}</Count>}
        subtitle={copy.description}
        actions={
          <Button variant={showForm ? 'ghost' : 'primary'} onClick={() => setShowForm((open) => !open)}>
            {showForm ? 'Bekor qilish' : `＋ ${copy.button}`}
          </Button>
        }
      />

      {showForm && (
        <InlineCreateCard title={copy.formTitle} onSubmit={handleCreate} creating={creating}>
          <Field label="Nomi" required>
            <input
              className="ui-input"
              name="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder={copy.placeholder}
              required
              autoFocus
            />
          </Field>
        </InlineCreateCard>
      )}

      <Card>
        {loading && <Skeleton rows={4} />}
        {!loading && items.length === 0 && <EmptyState>{copy.empty}</EmptyState>}
        {!loading && items.length > 0 && (
          <div className="ui-table-wrap ui-table-wrap--tall">
            <table className="ui-table">
              <thead>
                <tr>
                  <th className="ui-col-check">ID</th>
                  <th>Nomi</th>
                  <th>Yaratilgan</th>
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
                    <td className="ui-muted">{formatDateTime(item.created_at)}</td>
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

export default WarehousesPage
