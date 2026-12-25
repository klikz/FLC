import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useParams } from 'react-router-dom'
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
import { Badge, Banner, Button, Card, DescList, EmptyState, Field, Page, PageHeader, Skeleton, Split } from '../ui'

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

  const back = { to: '/admin/users', label: 'Foydalanuvchilar' }
  const enabledCount = permissions.filter((item) => item.is_flag).length

  const userPanel = user && (
    <>
      <Card title="Ma'lumotlar" icon="👤">
        <DescList
          items={[
            { label: 'ID', value: user.id },
            { label: 'Login', value: user.username },
            { label: 'Yaratilgan', value: formatDateTime(user.created_at) },
          ]}
        />
        <Field label="Rol">
          <select className="ui-select" value={user.role} onChange={handleRoleChange} disabled={savingRole}>
            {roleOptions.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </select>
        </Field>
      </Card>

      <Card title="Parolni yangilash" icon="🔑">
        <form className="ui-stack" onSubmit={handlePasswordSubmit}>
          <Field label="Yangi parol" hint="Kamida 8 belgi">
            <input
              className="ui-input"
              name="password"
              type="password"
              value={passwordForm.password}
              onChange={handlePasswordChange}
              minLength={8}
              autoComplete="new-password"
              required
            />
          </Field>
          <Field label="Parolni tasdiqlash">
            <input
              className="ui-input"
              name="confirm"
              type="password"
              value={passwordForm.confirm}
              onChange={handlePasswordChange}
              minLength={8}
              autoComplete="new-password"
              required
            />
          </Field>
          <Button type="submit" variant="primary" block disabled={savingPassword}>
            {savingPassword ? 'Saqlanmoqda...' : 'Parolni yangilash'}
          </Button>
        </form>
      </Card>

      <Button variant="danger" block onClick={() => setDeleteDialogOpen(true)} disabled={deleting}>
        Foydalanuvchini o&apos;chirish
      </Button>
    </>
  )

  return (
    <Page>
      <PageHeader
        back={back}
        title={user ? user.username : 'Foydalanuvchi'}
        badges={user && <Badge tone={user.role === 'admin' ? 'danger' : 'info'}>{roleOptions.find((o) => o.value === user.role)?.label || user.role}</Badge>}
        subtitle={isAdmin && user ? `Ruxsatlar: ${enabledCount} / ${permissions.length}` : undefined}
      />

      {loading && <Skeleton rows={5} />}
      {!loading && (loadState === 'not-found' || (!loadState && !user)) && <EmptyState>Foydalanuvchi topilmadi</EmptyState>}
      {!loading && loadState === 'error' && (
        <Banner tone="danger" role="alert">
          Foydalanuvchi ma&apos;lumotlarini yuklab bo&apos;lmadi
        </Banner>
      )}

      {!loading && user && !isAdmin && <div className="ui-narrow ui-stack">{userPanel}</div>}

      {!loading && user && isAdmin && (
        <Split aside={userPanel}>
          <Card title="Route ruxsatlari" icon="🛡" count={`${enabledCount}/${permissions.length}`}>
            <p className="ui-muted ui-text-sm">Bloklar bo&apos;yicha ruxsatlarni belgilang — o&apos;zgarish darhol saqlanadi.</p>
            <div className="ui-perm-grid">
              {permissionGroups.map((group) => {
                const allEnabled = group.permissions.every((item) => item.is_flag)
                const someEnabled = group.permissions.some((item) => item.is_flag)
                return (
                  <section key={group.key} className="ui-perm">
                    <header className="ui-perm__head">
                      <label className="ui-perm__title">
                        <input
                          type="checkbox"
                          className="ui-check"
                          checked={allEnabled}
                          ref={(el) => {
                            if (el) el.indeterminate = !allEnabled && someEnabled
                          }}
                          disabled={updatingRouteId !== null}
                          onChange={() => handleGroupToggle(group.permissions, !allEnabled)}
                        />
                        <span>{group.title}</span>
                      </label>
                      <span className="ui-count">
                        {group.permissions.filter((item) => item.is_flag).length}/{group.permissions.length}
                      </span>
                    </header>
                    <ul className="ui-perm__list">
                      {group.permissions.map((permission) => (
                        <li key={permission.id}>
                          <label className="ui-perm__item" title={permission.route}>
                            <input
                              type="checkbox"
                              className="ui-check"
                              checked={Boolean(permission.is_flag)}
                              disabled={updatingRouteId === permission.id}
                              onChange={() => handlePermissionToggle(permission.id, !permission.is_flag)}
                            />
                            <span className="ui-cell">
                              <span>{permission.comment || permission.route}</span>
                              <small>
                                <code>{permission.route}</code>
                              </small>
                            </span>
                          </label>
                        </li>
                      ))}
                    </ul>
                  </section>
                )
              })}
            </div>
          </Card>
        </Split>
      )}

      <ConfirmDialog
        open={deleteDialogOpen}
        title="Foydalanuvchini o'chirish"
        description={
          user
            ? `"${user.username}" foydalanuvchisini o'chirmoqchimisiz? U tizimdan berkitiladi va qayta kira olmaydi.`
            : "Foydalanuvchini o'chirmoqchimisiz? U tizimdan berkitiladi."
        }
        confirmLabel="O'chirish"
        cancelLabel="Bekor qilish"
        loading={deleting}
        danger
        onConfirm={handleDelete}
        onCancel={() => {
          if (!deleting) setDeleteDialogOpen(false)
        }}
      />
    </Page>
  )
}

export default UserDetailPage
