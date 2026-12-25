import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createUser, fetchUsers, wipeData } from '../services/api'
import ConfirmDialog from '../components/ConfirmDialog'
import { useToast } from '../contexts/ToastContext'
import { roleLabels, roleOptions } from '../utils/labels'
import InlineCreateCard from '../components/InlineCreateCard'
import { formatDateTime } from '../utils/formatters'
import { Badge, Button, Card, Count, EmptyState, Field, Page, PageHeader, Skeleton } from '../ui'

function UsersPage() {
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
  const [wipeOpen, setWipeOpen] = useState(false)
  const [wiping, setWiping] = useState(false)
  const { showSuccess } = useToast()
  const [showForm, setShowForm] = useState(false)
  const [form, setForm] = useState({
    username: '',
    password: '',
    role: 'user',
  })

  useEffect(() => {
    let active = true

    async function init() {
      try {
        const data = await fetchUsers()
        if (active) {
          setUsers(data)
        }
      } catch {
        if (active) {
          setUsers([])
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
      const user = await createUser(form)
      setUsers((current) => [...current, user])
      setForm({ username: '', password: '', role: 'user' })
      setShowForm(false)
    } catch {
      // toast interceptor shows backend error
    } finally {
      setCreating(false)
    }
  }

  const open = (id) => navigate(`/admin/users/${id}`)

  const handleWipe = async () => {
    setWiping(true)
    try {
      await wipeData()
      setWipeOpen(false)
      showSuccess?.("Barcha ma'lumotlar tozalandi")
    } catch {
      // toast interceptor shows backend error
    } finally {
      setWiping(false)
    }
  }

  return (
    <Page>
      <PageHeader
        title="Foydalanuvchilar"
        badges={<Count>{users.length}</Count>}
        subtitle="Tizim foydalanuvchilari — qatorni bosib ruxsatlarni boshqaring"
        actions={
          <>
            <Button variant="danger" onClick={() => setWipeOpen(true)}>
              Tozalash
            </Button>
            <Button variant={showForm ? 'ghost' : 'primary'} onClick={() => setShowForm((value) => !value)}>
              {showForm ? 'Bekor qilish' : '＋ Yangi foydalanuvchi'}
            </Button>
          </>
        }
      />

      {showForm && (
        <InlineCreateCard title="Yangi foydalanuvchi" onSubmit={handleCreate} creating={creating}>
          <Field label="Login" required>
            <input
              className="ui-input"
              name="username"
              value={form.username}
              onChange={handleFormChange}
              placeholder="login"
              autoComplete="off"
              required
              autoFocus
            />
          </Field>
          <Field label="Parol" required>
            <input
              className="ui-input"
              name="password"
              type="password"
              value={form.password}
              onChange={handleFormChange}
              placeholder="kamida 8 belgi"
              autoComplete="new-password"
              required
            />
          </Field>
          <Field label="Rol">
            <select className="ui-select" name="role" value={form.role} onChange={handleFormChange}>
              {roleOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </Field>
        </InlineCreateCard>
      )}

      <Card>
        {loading && <Skeleton rows={4} />}
        {!loading && users.length === 0 && <EmptyState>Foydalanuvchilar topilmadi</EmptyState>}
        {!loading && users.length > 0 && (
          <div className="ui-table-wrap ui-table-wrap--tall">
            <table className="ui-table ui-table--clickable">
              <thead>
                <tr>
                  <th className="ui-col-check">ID</th>
                  <th>Foydalanuvchi</th>
                  <th>Rol</th>
                  <th>Yaratilgan</th>
                </tr>
              </thead>
              <tbody>
                {users.map((user) => (
                  <tr
                    key={user.id}
                    onClick={() => open(user.id)}
                    onKeyDown={(event) => {
                      if (event.key === 'Enter' || event.key === ' ') {
                        event.preventDefault()
                        open(user.id)
                      }
                    }}
                    tabIndex={0}
                    role="link"
                  >
                    <td className="ui-muted">{user.id}</td>
                    <td>
                      <div className="ui-row">
                        <span className="ui-nav__avatar" aria-hidden="true">
                          {user.username.slice(0, 1)}
                        </span>
                        <strong>{user.username}</strong>
                      </div>
                    </td>
                    <td>
                      <Badge tone={user.role === 'admin' ? 'danger' : 'info'}>{roleLabels[user.role] || user.role}</Badge>
                    </td>
                    <td className="ui-muted">{formatDateTime(user.created_at)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>
      <ConfirmDialog
        open={wipeOpen}
        title="Barcha ma'lumotlarni tozalash"
        description="Barcha zayavkalar, trackinglar, ombor qoldiqlari, tranzaksiyalar, mijoz va agent balanslari, qarzlar va yuklangan hujjatlar o'chiriladi. Foydalanuvchilar, agent/mijoz/ombor/fura ro'yxatlari qoladi. Bu amalni qaytarib bo'lmaydi."
        confirmLabel="Tozalash"
        loading={wiping}
        danger
        onConfirm={handleWipe}
        onCancel={() => !wiping && setWipeOpen(false)}
      />
    </Page>
  )
}

export default UsersPage
