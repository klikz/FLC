import { useEffect, useState } from 'react'
import { createSupplier, deleteSupplier, fetchSuppliers } from '../services/api'
import InlineCreateCard from '../components/InlineCreateCard'
import { formatDateTime } from '../utils/formatters'
import { Button, Card, Count, EmptyState, Field, Page, PageHeader, SearchInput, Skeleton } from '../ui'

function SuppliersPage() {
  const [items, setItems] = useState([])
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
        const data = await fetchSuppliers()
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
  }, [])

  const handleCreate = async (event) => {
    event.preventDefault()
    setCreating(true)
    try {
      const item = await createSupplier({ name })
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
      await deleteSupplier(id)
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
        title="Yetkazib beruvchilar"
        badges={<Count>{items.length}</Count>}
        subtitle="Yetkazib beruvchilar ro'yxati"
        actions={
          <>
            <SearchInput placeholder="Qidirish..." value={search} onChange={(event) => setSearch(event.target.value)} data-no-expand />
            <Button variant={showForm ? 'ghost' : 'primary'} onClick={() => setShowForm((open) => !open)}>
              {showForm ? 'Bekor qilish' : '＋ Yangi yetkazib beruvchi'}
            </Button>
          </>
        }
      />

      {showForm && (
        <InlineCreateCard title="Yangi yetkazib beruvchi" onSubmit={handleCreate} creating={creating}>
          <Field label="Nomi" required>
            <input
              className="ui-input"
              name="name"
              value={name}
              onChange={(event) => setName(event.target.value)}
              placeholder="Masalan: ABC Logistics"
              required
              autoFocus
            />
          </Field>
        </InlineCreateCard>
      )}

      <Card>
        {loading && <Skeleton rows={4} />}
        {!loading && items.length === 0 && <EmptyState>Yetkazib beruvchilar topilmadi</EmptyState>}
        {!loading && items.length > 0 && filtered.length === 0 && <EmptyState>Qidiruv bo&apos;yicha topilmadi</EmptyState>}
        {!loading && filtered.length > 0 && (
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
                {filtered.map((item) => (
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

export default SuppliersPage
