import { useEffect, useRef, useState } from 'react'
import { Link, NavLink, useLocation } from 'react-router-dom'
import Logo from './Logo'
import { useAuth } from '../contexts/AuthContext'
import { fetchZayavkaAlerts } from '../services/api'

function Navbar() {
  const { logout, isAdmin, user } = useAuth()
  const location = useLocation()
  const [openMenu, setOpenMenu] = useState(null)
  const [openOmborSubmenu, setOpenOmborSubmenu] = useState(null)
  const [alertCount, setAlertCount] = useState(0)
  const zayavkaRef = useRef(null)
  const trackingRef = useRef(null)
  const omborRef = useRef(null)
  const toolsRef = useRef(null)
  const reportRef = useRef(null)
  const moliyaRef = useRef(null)
  const adminRef = useRef(null)

  const isTashqiOmborActive =
    location.pathname.startsWith('/ombor/kirim-yaratish') ||
    location.pathname.startsWith('/ombor/chiqim-ichki') ||
    location.pathname === '/ombor/balans' ||
    location.pathname.startsWith('/ombor/balans/') ||
    location.pathname === '/ombor/muammolar'

  const isXitoyTranzitActive = location.pathname.startsWith('/ombor/xitoy-tranzit')

  const isIchkiOmborActive = location.pathname.startsWith('/ombor/ichki')

  useEffect(() => {
    if (openMenu === 'ombor') {
      if (isTashqiOmborActive) {
        setOpenOmborSubmenu('tashqi')
      } else if (isIchkiOmborActive) {
        setOpenOmborSubmenu('ichki')
      }
    }
  }, [openMenu, isTashqiOmborActive, isIchkiOmborActive])

  useEffect(() => {
    let active = true
    async function loadAlerts() {
      try {
        const data = await fetchZayavkaAlerts()
        if (active) {
          setAlertCount(Number(data?.summary?.total) || 0)
        }
      } catch {
        if (active) {
          setAlertCount(0)
        }
      }
    }
    loadAlerts()
    const intervalId = window.setInterval(loadAlerts, 60000)
    return () => {
      active = false
      window.clearInterval(intervalId)
    }
  }, [location.pathname])

  useEffect(() => {
    function handleClickOutside(event) {
      const insideZayavka = zayavkaRef.current?.contains(event.target)
      const insideTracking = trackingRef.current?.contains(event.target)
      const insideOmbor = omborRef.current?.contains(event.target)
      const insideTools = toolsRef.current?.contains(event.target)
      const insideReport = reportRef.current?.contains(event.target)
      const insideMoliya = moliyaRef.current?.contains(event.target)
      const insideAdmin = adminRef.current?.contains(event.target)
      if (
        !insideZayavka &&
        !insideTracking &&
        !insideOmbor &&
        !insideTools &&
        !insideReport &&
        !insideMoliya &&
        !insideAdmin
      ) {
        setOpenMenu(null)
        setOpenOmborSubmenu(null)
      }
    }

    document.addEventListener('mousedown', handleClickOutside)
    return () => document.removeEventListener('mousedown', handleClickOutside)
  }, [])

  return (
    <header className="app-navbar">
      <div className="app-navbar__inner">
        <Link to="/" className="app-navbar__brand">
          <Logo variant="header" />
        </Link>

        <nav className="app-navbar__menu">
          <div className="nav-dropdown" ref={zayavkaRef}>
            <button
              type="button"
              className={`nav-dropdown__toggle ${openMenu === 'zayavka' ? 'is-open' : ''}`}
              onClick={() => setOpenMenu((current) => (current === 'zayavka' ? null : 'zayavka'))}
            >
              Zayavka
              {alertCount > 0 && <span className="nav-dropdown__badge">{alertCount}</span>}
              <span className="nav-dropdown__arrow" />
            </button>

            {openMenu === 'zayavka' && (
              <div className="nav-dropdown__menu">
                <NavLink
                  to="/zayavka/yaratish"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Yaratish
                </NavLink>
                <NavLink
                  to="/zayavka/royhat"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Ro&apos;yxat
                </NavLink>
                <NavLink
                  to="/zayavka/alerts"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Alerts
                  {alertCount > 0 && (
                    <span className="nav-dropdown__item-badge">{alertCount}</span>
                  )}
                </NavLink>
              </div>
            )}
          </div>

          <div className="nav-dropdown" ref={trackingRef}>
            <button
              type="button"
              className={`nav-dropdown__toggle ${openMenu === 'tracking' ? 'is-open' : ''}`}
              onClick={() => setOpenMenu((current) => (current === 'tracking' ? null : 'tracking'))}
            >
              Yuklash
              <span className="nav-dropdown__arrow" />
            </button>

            {openMenu === 'tracking' && (
              <div className="nav-dropdown__menu">
                <NavLink
                  to="/tracking/yaratish"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Yuk ortish
                </NavLink>
                <NavLink
                  to="/tracking/royhat"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Yuklar ro&apos;yxati
                </NavLink>
              </div>
            )}
          </div>

          <div className="nav-dropdown" ref={omborRef}>
            <button
              type="button"
              className={`nav-dropdown__toggle ${openMenu === 'ombor' ? 'is-open' : ''}`}
              onClick={() => {
                setOpenMenu((current) => {
                  if (current === 'ombor') {
                    setOpenOmborSubmenu(null)
                    return null
                  }
                  return 'ombor'
                })
              }}
            >
              Ombor
              <span className="nav-dropdown__arrow" />
            </button>

            {openMenu === 'ombor' && (
              <div className="nav-dropdown__menu">
                <div className="nav-dropdown__submenu">
                  <button
                    type="button"
                    className={`nav-dropdown__item nav-dropdown__item--submenu ${
                      openOmborSubmenu === 'tashqi' || isTashqiOmborActive ? 'is-open' : ''
                    }`}
                    onClick={() =>
                      setOpenOmborSubmenu((current) => (current === 'tashqi' ? null : 'tashqi'))
                    }
                  >
                    Tashqi ombor
                    <span className="nav-dropdown__arrow nav-dropdown__arrow--right" />
                  </button>
                  {openOmborSubmenu === 'tashqi' && (
                    <div className="nav-dropdown__menu nav-dropdown__menu--nested">
                      <NavLink
                        to="/ombor/kirim-yaratish"
                        className={({ isActive }) =>
                          `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                        }
                        onClick={() => {
                          setOpenMenu(null)
                          setOpenOmborSubmenu(null)
                        }}
                      >
                        Kirim
                      </NavLink>
                      <NavLink
                        to="/ombor/chiqim-ichki"
                        className={({ isActive }) =>
                          `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                        }
                        onClick={() => {
                          setOpenMenu(null)
                          setOpenOmborSubmenu(null)
                        }}
                      >
                        Yuklash
                      </NavLink>
                      <NavLink
                        to="/ombor/balans"
                        className={({ isActive }) =>
                          `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                        }
                        onClick={() => {
                          setOpenMenu(null)
                          setOpenOmborSubmenu(null)
                        }}
                      >
                        Balans
                      </NavLink>
                      <NavLink
                        to="/ombor/muammolar"
                        className={({ isActive }) =>
                          `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                        }
                        onClick={() => {
                          setOpenMenu(null)
                          setOpenOmborSubmenu(null)
                        }}
                      >
                        Muammolar
                      </NavLink>
                    </div>
                  )}
                </div>
                <NavLink
                  to="/ombor/xitoy-tranzit"
                  className={() =>
                    `nav-dropdown__item ${isXitoyTranzitActive ? 'is-active' : ''}`
                  }
                  onClick={() => {
                    setOpenMenu(null)
                    setOpenOmborSubmenu(null)
                  }}
                >
                  Xitoy-tranzit
                </NavLink>
                <div className="nav-dropdown__submenu">
                  <button
                    type="button"
                    className={`nav-dropdown__item nav-dropdown__item--submenu ${
                      openOmborSubmenu === 'ichki' || isIchkiOmborActive ? 'is-open' : ''
                    }`}
                    onClick={() =>
                      setOpenOmborSubmenu((current) => (current === 'ichki' ? null : 'ichki'))
                    }
                  >
                    Ichki ombor
                    <span className="nav-dropdown__arrow nav-dropdown__arrow--right" />
                  </button>
                  {openOmborSubmenu === 'ichki' && (
                    <div className="nav-dropdown__menu nav-dropdown__menu--nested">
                      <NavLink
                        to="/ombor/ichki/kirim"
                        className={({ isActive }) =>
                          `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                        }
                        onClick={() => {
                          setOpenMenu(null)
                          setOpenOmborSubmenu(null)
                        }}
                      >
                        Kirim
                      </NavLink>
                      <NavLink
                        to="/ombor/ichki/chiqim"
                        className={({ isActive }) =>
                          `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                        }
                        onClick={() => {
                          setOpenMenu(null)
                          setOpenOmborSubmenu(null)
                        }}
                      >
                        Chiqim
                      </NavLink>
                      <NavLink
                        to="/ombor/ichki/balans"
                        className={({ isActive }) =>
                          `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                        }
                        onClick={() => {
                          setOpenMenu(null)
                          setOpenOmborSubmenu(null)
                        }}
                      >
                        Balans
                      </NavLink>
                      <NavLink
                        to="/ombor/ichki/muammolar"
                        className={({ isActive }) =>
                          `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                        }
                        onClick={() => {
                          setOpenMenu(null)
                          setOpenOmborSubmenu(null)
                        }}
                      >
                        Muammolar
                      </NavLink>
                    </div>
                  )}
                </div>
              </div>
            )}
          </div>

          <div className="nav-dropdown" ref={reportRef}>
            <button
              type="button"
              className={`nav-dropdown__toggle ${openMenu === 'report' ? 'is-open' : ''}`}
              onClick={() => setOpenMenu((current) => (current === 'report' ? null : 'report'))}
            >
              Hisobot
              <span className="nav-dropdown__arrow" />
            </button>

            {openMenu === 'report' && (
              <div className="nav-dropdown__menu">
                <NavLink
                  to="/hisobot/agentlar"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Agentlar
                </NavLink>
              </div>
            )}
          </div>

          <div className="nav-dropdown" ref={moliyaRef}>
            <button
              type="button"
              className={`nav-dropdown__toggle ${openMenu === 'moliya' ? 'is-open' : ''}`}
              onClick={() => setOpenMenu((current) => (current === 'moliya' ? null : 'moliya'))}
            >
              Moliya
              <span className="nav-dropdown__arrow" />
            </button>

            {openMenu === 'moliya' && (
              <div className="nav-dropdown__menu">
                <NavLink
                  to="/moliya/kirim"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Kirim
                </NavLink>
                <NavLink
                  to="/moliya/chiqim"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Agent
                </NavLink>
                <NavLink
                  to="/moliya/ombor"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Ombor
                </NavLink>
              </div>
            )}
          </div>

          <div className="nav-dropdown" ref={toolsRef}>
            <button
              type="button"
              className={`nav-dropdown__toggle ${openMenu === 'tools' ? 'is-open' : ''}`}
              onClick={() => setOpenMenu((current) => (current === 'tools' ? null : 'tools'))}
            >
              Tools
              <span className="nav-dropdown__arrow" />
            </button>

            {openMenu === 'tools' && (
              <div className="nav-dropdown__menu">
                <NavLink
                  to="/tools/yur-turlari"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Yuk turlari
                </NavLink>
                <NavLink
                  to="/tools/olchov-birliklari"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  O&apos;lchov birliklari
                </NavLink>
                <NavLink
                  to="/tools/yetkazib-beruvchi"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Yetkazib beruvchi
                </NavLink>
                <NavLink
                  to="/tools/qabul-qiluvchi"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Qabul qiluvchi
                </NavLink>
                <NavLink
                  to="/tools/zayavka-statuslari"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Zayavka statuslari
                </NavLink>
                <NavLink
                  to="/tools/tashqi-omborlar"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Tashqi omborlar
                </NavLink>
                <NavLink
                  to="/tools/ichki-omborlar"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Ichki omborlar
                </NavLink>
                <NavLink
                  to="/tools/agentlar"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Agentlar ro&apos;yxati
                </NavLink>
                <NavLink
                  to="/tools/regionlar"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Region ro&apos;yxati
                </NavLink>
                <NavLink
                  to="/tools/xitoy-yuk-mashinasi"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Xitoy Yuk Mashinasi
                </NavLink>
                <NavLink
                  to="/tools/uzb-yuk-mashinasi"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  Uzb Yuk Mashinasi
                </NavLink>
                <NavLink
                  to="/tools/usd-kurs"
                  className={({ isActive }) =>
                    `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                  }
                  onClick={() => setOpenMenu(null)}
                >
                  USD kursi
                </NavLink>
              </div>
            )}
          </div>

          {isAdmin && (
            <div className="nav-dropdown" ref={adminRef}>
              <button
                type="button"
                className={`nav-dropdown__toggle ${openMenu === 'admin' ? 'is-open' : ''}`}
                onClick={() => setOpenMenu((current) => (current === 'admin' ? null : 'admin'))}
              >
                Administrator
                <span className="nav-dropdown__arrow" />
              </button>

              {openMenu === 'admin' && (
                <div className="nav-dropdown__menu">
                  <NavLink
                    to="/admin/users"
                    className={({ isActive }) =>
                      `nav-dropdown__item ${isActive ? 'is-active' : ''}`
                    }
                    onClick={() => setOpenMenu(null)}
                  >
                    Foydalanuvchilar
                  </NavLink>
                </div>
              )}
            </div>
          )}
        </nav>

        <div className="app-navbar__actions">
          {user?.username && (
            <span className="app-navbar__username">{user.username}</span>
          )}
          <button type="button" className="app-navbar__logout" onClick={logout}>
            Chiqish
          </button>
        </div>
      </div>
    </header>
  )
}

export default Navbar
