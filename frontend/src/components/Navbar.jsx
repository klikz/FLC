import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import Logo from './Logo'
import ThemeToggle from './ThemeToggle'
import { NAV_SECTIONS, isSectionActive } from './navConfig'
import { useAuth } from '../contexts/AuthContext'
import { fetchZayavkaAlerts } from '../services/api'
import { roleLabels } from '../utils/labels'

function MenuItem({ item, badges, onNavigate }) {
  const badge = item.badge ? badges[item.badge] : 0
  return (
    <NavLink to={item.to} className={({ isActive }) => `ui-menu__item${isActive ? ' is-active' : ''}`} onClick={onNavigate}>
      {item.icon && (
        <span className="ui-menu__icon" aria-hidden="true">
          {item.icon}
        </span>
      )}
      <span className="ui-menu__text">
        <span>{item.label}</span>
        {item.hint && <small>{item.hint}</small>}
      </span>
      {badge > 0 && <span className="ui-menu__badge">{badge}</span>}
    </NavLink>
  )
}

function MenuColumns({ section, badges, onNavigate }) {
  return (
    <div className={`ui-menu__columns ui-menu__columns--${section.columns.length}`}>
      {section.columns.map((column, index) => (
        <div key={column.title || index} className="ui-menu__column">
          {column.title && <span className="ui-menu__heading">{column.title}</span>}
          {column.items.map((item) => (
            <MenuItem key={item.to} item={item} badges={badges} onNavigate={onNavigate} />
          ))}
        </div>
      ))}
    </div>
  )
}

function Navbar() {
  const { logout, isAdmin, user } = useAuth()
  const location = useLocation()
  const [openMenu, setOpenMenu] = useState(null)
  const [mobileOpen, setMobileOpen] = useState(false)
  const [alertCount, setAlertCount] = useState(0)
  const navRef = useRef(null)

  const sections = NAV_SECTIONS.filter((section) => !section.adminOnly || isAdmin)
  const badges = { alerts: alertCount }

  useEffect(() => {
    let active = true
    async function loadAlerts() {
      try {
        const data = await fetchZayavkaAlerts()
        if (active) setAlertCount(Number(data?.summary?.total) || 0)
      } catch {
        if (active) setAlertCount(0)
      }
    }
    loadAlerts()
    const intervalId = window.setInterval(loadAlerts, 60000)
    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [location.pathname])

  // Sahifa o'zgarsa menyular yopiladi
  useEffect(() => {
    setOpenMenu(null)
    setMobileOpen(false)
  }, [location.pathname])

  useEffect(() => {
    const onPointerDown = (event) => {
      if (!navRef.current?.contains(event.target)) {
        setOpenMenu(null)
        setMobileOpen(false)
      }
    }
    const onKeyDown = (event) => {
      if (event.key === 'Escape') {
        setOpenMenu(null)
        setMobileOpen(false)
      }
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [])

  const toggle = (key) => setOpenMenu((current) => (current === key ? null : key))
  const close = () => {
    setOpenMenu(null)
    setMobileOpen(false)
  }

  return (
    <header className="ui-nav" ref={navRef}>
      <div className="ui-nav__inner">
        <button
          type="button"
          className="ui-nav__burger"
          aria-label="Menyu"
          aria-expanded={mobileOpen}
          onClick={() => setMobileOpen((value) => !value)}
        >
          <span />
          <span />
          <span />
        </button>

        <Link to="/" className="ui-nav__brand" aria-label="Bosh sahifa">
          <Logo />
        </Link>

        <nav className="ui-nav__menu" aria-label="Asosiy menyu">
          {sections.map((section) => {
            const open = openMenu === section.key
            const current = isSectionActive(section, location.pathname)
            const badge = section.badge ? badges[section.badge] : 0
            return (
              <div key={section.key} className="ui-menu">
                <button
                  type="button"
                  className={`ui-menu__toggle${open ? ' is-open' : ''}${current ? ' is-current' : ''}`}
                  aria-expanded={open}
                  aria-haspopup="true"
                  onClick={() => toggle(section.key)}
                >
                  <span className="ui-menu__toggle-icon" aria-hidden="true">
                    {section.icon}
                  </span>
                  {section.label}
                  {badge > 0 && <span className="ui-menu__badge">{badge}</span>}
                  <span className="ui-menu__arrow" aria-hidden="true" />
                </button>
                {open && (
                  <div className={`ui-menu__panel${section.align === 'right' ? ' ui-menu__panel--right' : ''}`}>
                    <MenuColumns section={section} badges={badges} onNavigate={close} />
                  </div>
                )}
              </div>
            )
          })}
        </nav>

        <div className="ui-nav__actions">
          <ThemeToggle />
          <div className="ui-menu">
            <button
              type="button"
              className={`ui-nav__user${openMenu === 'user' ? ' is-open' : ''}`}
              aria-expanded={openMenu === 'user'}
              onClick={() => toggle('user')}
            >
              <span className="ui-nav__avatar" aria-hidden="true">
                {(user?.username || '?').slice(0, 1)}
              </span>
              <span className="ui-nav__username">{user?.username}</span>
              <span className="ui-menu__arrow" aria-hidden="true" />
            </button>
            {openMenu === 'user' && (
              <div className="ui-menu__panel ui-menu__panel--right ui-menu__panel--user">
                <div className="ui-nav__profile">
                  <span className="ui-nav__avatar ui-nav__avatar--lg" aria-hidden="true">
                    {(user?.username || '?').slice(0, 1)}
                  </span>
                  <span className="ui-menu__text">
                    <span>{user?.username}</span>
                    <small>{roleLabels[user?.role] || user?.role}</small>
                  </span>
                </div>
                <button type="button" className="ui-menu__item ui-menu__item--danger" onClick={logout}>
                  <span className="ui-menu__icon" aria-hidden="true">
                    ⎋
                  </span>
                  <span className="ui-menu__text">
                    <span>Chiqish</span>
                  </span>
                </button>
              </div>
            )}
          </div>
        </div>
      </div>

      {mobileOpen && (
        <nav className="ui-nav__drawer" aria-label="Mobil menyu">
          {sections.map((section) => (
            <div key={section.key} className="ui-nav__drawer-section">
              <span className="ui-menu__heading">
                {section.icon} {section.label}
              </span>
              {section.columns.flatMap((column) =>
                column.items.map((item) => (
                  <MenuItem
                    key={item.to}
                    item={{ ...item, label: column.title ? `${column.title} · ${item.label}` : item.label, hint: undefined }}
                    badges={badges}
                    onNavigate={close}
                  />
                )),
              )}
            </div>
          ))}
        </nav>
      )}
    </header>
  )
}

export default Navbar
