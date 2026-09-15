import { useEffect, useState } from 'react'
import { Link, useNavigate, useParams } from 'react-router-dom'
import { useAuth } from '../contexts/AuthContext'
import { useToast } from '../contexts/ToastContext'
import {
  deleteUser,
  fetchUser,
  updateUserPermission,
  updateUserPassword,
  updateUserRole,
} from '../services/api'
import { roleOptions } from '../utils/labels'
import { formatDateTime, getRequestErrorState } from '../utils/formatters'
import ConfirmDialog from '../components/ConfirmDialog'

function UserDetailPage() {
  const { id } = useParams()
  const navigate = useNavigate()
  const { isAdmin } = useAuth()
  const { showError } = useToast()
  const [user, setUser] = useState(null)
  const [permissions, setPermissions] = useState([])
  const [loading, setLoading] = useState(true)
  const [loadState, setLoadState] = useState(null)
  const [savingRole, setSavingRole] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [updatingRouteId, setUpdatingRouteId] = useState(null)
  const [passwordForm, setPasswordForm] = useState({ password: '', confirm: '' })
  const [savingPassword, setSavingPassword] = useState(false)
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false)

  useEffect(() => {
    let active = true

    async function loadData() {
      setUser(null)
      setPermissions([])
      setLoadState(null)
      setLoading(true)
      try {
        const data = await fetchUser(id)
        if (!active) {
          return
        }

        setUser(data.user)
        setPermissions(data.permissions || [])
      } catch (error) {
        if (active) {
          setLoadState(getRequestErrorState(error))
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }

    loadData()

    return () => {
      active = false
    }
  }, [id])

  const handleRoleChange = async (event) => {
    const newRole = event.target.value
    setSavingRole(true)

    try {
      await updateUserRole(id, newRole)
      setUser((current) => ({ ...current, role: newRole }))
    } catch {
      // toast interceptor shows backend error
    } finally {
      setSavingRole(false)
    }
  }

  const handleDelete = async () => {
    setDeleting(true)

    try {
      await deleteUser(id)
      setDeleteDialogOpen(false)
      navigate('/admin/users', { replace: true })
    } catch {
      setDeleting(false)
    }
  }

  const handlePasswordChange = (event) => {
    const { name, value } = event.target
    setPasswordForm((current) => ({ ...current, [name]: value }))
  }

  const handlePasswordSubmit = async (event) => {
    event.preventDefault()

    if (passwordForm.password !== passwordForm.confirm) {
      showError('Parollar mos kelmaydi')
      return
    }

    setSavingPassword(true)

    try {
      await updateUserPassword(id, passwordForm.password)
      setPasswordForm({ password: '', confirm: '' })
    } catch {
      // toast interceptor shows backend error
    } finally {
      setSavingPassword(false)
    }
  }

  const handlePermissionToggle = async (routeId, status) => {
    setUpdatingRouteId(routeId)

    try {
      await updateUserPermission(id, routeId, status)
      setPermissions((current) =>
        current.map((item) =>
          item.id === routeId ? { ...item, is_flag: status } : item,
        ),
      )
    } catch {
      // toast interceptor shows backend error
    } finally {
      setUpdatingRouteId(null)
    }
  }

  return (
    <section className="content-card content-card--fill user-detail-page">
      <div className="content-card__header user-detail-page__header">
        <Link to="/admin/users" className="back-link">
          ← Foydalanuvchilar ro&apos;yxatiga qaytish
        </Link>
        <h1>Foydalanuvchi ma&apos;lumotlari</h1>
        {user && (
          <p className="user-detail-page__subtitle">{user.username}</p>
        )}
      </div>

      {loading && <p className="content-message">Yuklanmoqda...</p>}
      {!loading && (loadState === 'not-found' || (!loadState && !user)) && (
        <p className="content-message">Foydalanuvchi topilmadi</p>
      )}
      {!loading && loadState === 'error' && (
        <p className="content-error" role="alert">
          Foydalanuvchi ma&apos;lumotlarini yuklab bo&apos;lmadi
        </p>
      )}

      {!loading && user && (
        <div className={`user-detail-page__body ${isAdmin ? '' : 'user-detail-page__body--single'}`}>
          <aside className="user-detail-page__sidebar">
            <div className="info-grid info-grid--stacked">
              <article className="info-item">
                <span className="info-item__label">ID</span>
                <span className="info-item__value">{user.id}</span>
              </article>
              <article className="info-item">
                <span className="info-item__label">Foydalanuvchi nomi</span>
                <span className="info-item__value">{user.username}</span>
              </article>
              <article className="info-item">
                <span className="info-item__label">ROLE</span>
                <select
                  className="role-select"
                  value={user.role}
                  onChange={handleRoleChange}
                  disabled={savingRole}
                >
                  {roleOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
              </article>
              <article className="info-item">
                <span className="info-item__label">Yaratilgan sana</span>
                <span className="info-item__value">
                  {formatDateTime(user.created_at)}
                </span>
              </article>
            </div>

            <form className="password-section password-section--panel" onSubmit={handlePasswordSubmit}>
              <h2>Parolni yangilash</h2>
              <p>Foydalanuvchi uchun yangi parol o&apos;rnating</p>

              <div className="create-user-form__grid create-user-form__grid--stacked">
                <label>
                  Yangi parol
                  <input
                    name="password"
                    type="password"
                    value={passwordForm.password}
                    onChange={handlePasswordChange}
                    placeholder="Yangi parolni kiriting"
                    required
                  />
                </label>

                <label>
                  Parolni tasdiqlash
                  <input
                    name="confirm"
                    type="password"
                    value={passwordForm.confirm}
                    onChange={handlePasswordChange}
                    placeholder="Parolni qayta kiriting"
                    required
                  />
                </label>
              </div>

              <button type="submit" className="primary-button" disabled={savingPassword}>
                {savingPassword ? 'Saqlanmoqda...' : 'Parolni yangilash'}
              </button>
            </form>

            <div className="detail-actions detail-actions--start">
              <button
                type="button"
                className="danger-button"
                onClick={() => setDeleteDialogOpen(true)}
                disabled={deleting}
              >
                Foydalanuvchini o&apos;chirish
              </button>
            </div>
          </aside>

          {isAdmin && (
            <div className="user-detail-page__permissions">
              <div className="permissions-section permissions-section--fill">
                <h2>Route ruxsatlari</h2>
                <p>Foydalanuvchi uchun har bir API route bo&apos;yicha ruxsatni boshqaring</p>

                <div className="table-wrap table-wrap--fill">
                  <table className="data-table data-table--users data-table--permissions">
                    <thead>
                      <tr>
                        <th>Route</th>
                        <th>Tavsif</th>
                        <th>Ruxsat</th>
                        <th>Amal</th>
                      </tr>
                    </thead>
                    <tbody>
                      {permissions.map((permission) => (
                        <tr key={permission.id}>
                          <td>
                            <code className="route-code">{permission.route}</code>
                          </td>
                          <td className="route-comment">{permission.comment}</td>
                          <td>
                            <span
                              className={`permission-badge ${
                                permission.is_flag
                                  ? 'permission-badge--allowed'
                                  : 'permission-badge--denied'
                              }`}
                            >
                              {permission.is_flag ? 'Ruxsat berilgan' : 'Ruxsat yo\'q'}
                            </span>
                          </td>
                          <td>
                            <button
                              type="button"
                              className={
                                permission.is_flag ? 'ghost-button' : 'primary-button'
                              }
                              disabled={updatingRouteId === permission.id}
                              onClick={() =>
                                handlePermissionToggle(
                                  permission.id,
                                  !permission.is_flag,
                                )
                              }
                            >
                              {updatingRouteId === permission.id
                                ? 'Saqlanmoqda...'
                                : permission.is_flag
                                  ? 'Ruxsatni olish'
                                  : 'Ruxsat berish'}
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Foydalanuvchini o'chirish"
        description={
          user
            ? `"${user.username}" foydalanuvchisini o'chirmoqchimisiz? U tizimdan berkitiladi va qayta kira olmaydi.`
            : 'Foydalanuvchini o\'chirmoqchimisiz? U tizimdan berkitiladi.'
        }
        confirmLabel="O'chirish"
        cancelLabel="Bekor qilish"
        loading={deleting}
        danger
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) {
            setDeleteDialogOpen(false)
          }
        }}
      />
    </section>
  )
}

export default UserDetailPage
