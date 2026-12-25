import { useEffect, useState } from 'react'
import {
  createMeasurementUnit,
  deleteMeasurementUnit,
  fetchMeasurementUnits,
} from '../services/api'
import InlineCreateCard from '../components/InlineCreateCard'
import { formatDateTime } from '../utils/formatters'
import { Button, Card, Count, EmptyState, Field, Page, PageHeader, Skeleton } from '../ui'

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
    <Page>
      <PageHeader
        title="O'lchov birliklari"
        badges={<Count>{units.length}</Count>}
        subtitle="Zayavkalarda ishlatiladigan o'lchov birliklari"
        actions={
          <Button variant={showForm ? 'ghost' : 'primary'} onClick={() => setShowForm((open) => !open)}>
            {showForm ? 'Bekor qilish' : '＋ Yangi birlik'}
          </Button>
        }
      />

      {showForm && (
        <InlineCreateCard title="Yangi o'lchov birligi" onSubmit={handleCreate} creating={creating}>
          <Field label="Nomi" required>
            <input className="ui-input" name="name" value={form.name} onChange={handleFormChange} placeholder="Kilogramm" required autoFocus />
          </Field>
          <Field label="Qisqa nom" required>
            <input className="ui-input" name="short_name" value={form.short_name} onChange={handleFormChange} placeholder="kg" required />
          </Field>
        </InlineCreateCard>
      )}

      <Card>
        {loading && <Skeleton rows={4} />}
        {!loading && units.length === 0 && <EmptyState>O&apos;lchov birliklari topilmadi</EmptyState>}
        {!loading && units.length > 0 && (
          <div className="ui-table-wrap ui-table-wrap--tall">
            <table className="ui-table">
              <thead>
                <tr>
                  <th className="ui-col-check">ID</th>
                  <th>Nomi</th>
                  <th>Qisqa nom</th>
                  <th>Yaratilgan</th>
                  <th className="ui-col-actions" />
                </tr>
              </thead>
              <tbody>
                {units.map((unit) => (
                  <tr key={unit.id}>
                    <td className="ui-muted">{unit.id}</td>
                    <td>
                      <strong>{unit.name}</strong>
                    </td>
                    <td>
                      <span className="ui-chip">{unit.short_name}</span>
                    </td>
                    <td className="ui-muted">{formatDateTime(unit.created_at)}</td>
                    <td className="ui-col-actions">
                      <Button variant="danger" size="sm" disabled={deletingId === unit.id} onClick={() => handleDelete(unit.id)}>
                        {deletingId === unit.id ? '...' : "O'chirish"}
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

export default MeasurementUnitsPage
