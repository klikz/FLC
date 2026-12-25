import { useEffect, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { createUser, fetchUsers } from '../services/api'
import { roleLabels, roleOptions } from '../utils/labels'

function UsersPage() {
  const navigate = useNavigate()
  const [users, setUsers] = useState([])
  const [loading, setLoading] = useState(true)
  const [creating, setCreating] = useState(false)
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

  return (
    <section className="content-card content-card--fill users-page">
      <div className="content-card__header content-card__header--actions">
        <div>
          <h1>Foydalanuvchilar</h1>
          <p>Barcha tizim foydalanuvchilari ro&apos;yxati</p>
        </div>
        <button
          type="button"
          className="primary-button"
          onClick={() => setShowForm((open) => !open)}
        >
          {showForm ? 'Bekor qilish' : 'Yangi foydalanuvchi'}
        </button>
      </div>

      {showForm && (
        <form className="create-user-form" onSubmit={handleCreate}>
          <h2>Yangi foydalanuvchi</h2>
          <div className="create-user-form__grid">
            <label>
              Foydalanuvchi nomi
              <input
                name="username"
                value={form.username}
                onChange={handleFormChange}
                placeholder="login"
                required
              />
            </label>
            <label>
              Parol
              <input
                name="password"
                type="password"
                value={form.password}
                onChange={handleFormChange}
                placeholder="parol"
                required
              />
            </label>
            <label>
              ROLE
              <select name="role" value={form.role} onChange={handleFormChange}>
                {roleOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
          </div>
          <button type="submit" className="primary-button" disabled={creating}>
            {creating ? 'Yaratilmoqda...' : 'Yaratish'}
          </button>
        </form>
      )}

      {loading && <p className="content-message">Yuklanmoqda...</p>}

      {!loading && users.length === 0 && (
        <p className="content-message">Foydalanuvchilar topilmadi</p>
      )}

      {!loading && users.length > 0 && (
        <div className="table-wrap table-wrap--fill">
          <table className="data-table data-table--users">
            <thead>
              <tr>
                <th>ID</th>
                <th>Foydalanuvchi</th>
                <th>ROLE</th>
                <th>Yaratilgan</th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr
                  key={user.id}
                  className="data-table__row--clickable"
                  onClick={() => navigate(`/admin/users/${user.id}`)}
                  onKeyDown={(event) => {
                    if (event.key === 'Enter' || event.key === ' ') {
                      event.preventDefault()
                      navigate(`/admin/users/${user.id}`)
                    }
                  }}
                  tabIndex={0}
                  role="link"
                >
                  <td className="data-table__id">{user.id}</td>
                  <td className="data-table__username">{user.username}</td>
                  <td>
                    <span className="role-badge">{roleLabels[user.role] || user.role}</span>
                  </td>
                  <td className="data-table__date">
                    {new Date(user.created_at).toLocaleString('uz-UZ')}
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

export default UsersPage
