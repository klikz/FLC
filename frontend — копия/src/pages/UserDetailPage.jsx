import { useEffect, useMemo, useState } from 'react'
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
import { groupPermissions } from '../utils/permissionGroups'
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

  const permissionGroups = useMemo(() => groupPermissions(permissions), [permissions])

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
    if (passwordForm.password.trim().length < 8) {
      showError("Parol kamida 8 ta belgidan iborat bo'lishi kerak")
      return
    }

    setSavingPassword(true)

    try {
      await updateUserPassword(id, passwordForm.password.trim())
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

  const handleGroupToggle = async (groupPermissionsList, enable) => {
    const targets = groupPermissionsList.filter((item) => Boolean(item.is_flag) !== enable)
    for (const item of targets) {
      // sequential to avoid racing updates on same user
      // eslint-disable-next-line no-await-in-loop
      await handlePermissionToggle(item.id, enable)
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
              <p>Foydalanuvchi uchun yangi parol o&apos;rnating (kamida 8 belgi)</p>

              <div className="create-user-form__grid create-user-form__grid--stacked">
                <label>
                  Yangi parol
                  <input
                    name="password"
                    type="password"
                    value={passwordForm.password}
                    onChange={handlePasswordChange}
                    placeholder="Kamida 8 belgi"
                    minLength={8}
                    autoComplete="new-password"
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
                    minLength={8}
                    autoComplete="new-password"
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
                <p>Bloklar bo&apos;yicha ruxsatlarni checkbox orqali boshqaring</p>

                <div className="permission-groups">
                  {permissionGroups.map((group) => {
                    const allEnabled = group.permissions.every((item) => item.is_flag)
                    const someEnabled = group.permissions.some((item) => item.is_flag)
                    return (
                      <section key={group.key} className="permission-group">
                        <header className="permission-group__header">
                          <label className="permission-group__title">
                            <input
                              type="checkbox"
                              checked={allEnabled}
                              ref={(el) => {
                                if (el) el.indeterminate = !allEnabled && someEnabled
                              }}
                              disabled={updatingRouteId !== null}
                              onChange={() => handleGroupToggle(group.permissions, !allEnabled)}
                            />
                            <span>{group.title}</span>
                          </label>
                          <span className="permission-group__count">
                            {group.permissions.filter((item) => item.is_flag).length}/
                            {group.permissions.length}
                          </span>
                        </header>
                        <ul className="permission-group__list">
                          {group.permissions.map((permission) => (
                            <li key={permission.id} className="permission-group__item">
                              <label>
                                <input
                                  type="checkbox"
                                  checked={Boolean(permission.is_flag)}
                                  disabled={updatingRouteId === permission.id}
                                  onChange={() =>
                                    handlePermissionToggle(permission.id, !permission.is_flag)
                                  }
                                />
                                <span className="permission-group__label">
                                  <span className="permission-group__comment">
                                    {permission.comment || permission.route}
                                  </span>
                                  <code className="permission-group__route">{permission.route}</code>
                                </span>
                              </label>
                            </li>
                          ))}
                        </ul>
                      </section>
                    )
                  })}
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
