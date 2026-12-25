import { useEffect, useId, useMemo, useRef, useState } from 'react'
import { fetchGpsLocations } from '../services/api'

function deviceMeta(device, currentTrip) {
  const parts = [device.online ? 'online' : 'offline']
  const a = device.assignment
  if (a && !(currentTrip && a.trip_kind === currentTrip.kind && Number(a.trip_id) === Number(currentTrip.id))) {
    parts.push(`band: ${a.car_number || `${a.trip_kind} #${a.trip_id}`}`)
  }
  return parts.join(' · ')
}

/**
 * GPS qurilma tanlash (combobox): yozgan sari bazadagi (gps_devices) mos qurilmalar chiqadi.
 * Qiymat faqat ro'yxatdan tanlanganda o'rnatiladi; ro'yxatda yo'q matn saqlanmaydi.
 * value — tanlangan IMEI ('' = GPS'siz). currentTrip — { kind, id } tahrirlanayotgan reys (band belgisi uchun).
 */
function GpsDevicePicker({ value, onChange, disabled = false, currentTrip = null, maxRows = 8 }) {
  const [devices, setDevices] = useState([])
  const [loaded, setLoaded] = useState(false)
  const [open, setOpen] = useState(false)
  const [query, setQuery] = useState(value || '')
  const [cursor, setCursor] = useState(0)
  const rootRef = useRef(null)
  const listRef = useRef(null)
  const listId = useId()

  useEffect(() => {
    let active = true
    fetchGpsLocations()
      .then((data) => {
        if (active) setDevices(data.devices || [])
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true)
      })
    return () => {
      active = false
    }
  }, [])

  // Tashqaridan qiymat o'zgarsa (masalan, tahrirlash rejimida yuklanganda) matn ham yangilanadi
  useEffect(() => {
    if (!open) setQuery(value || '')
  }, [value, open])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q || q === String(value || '').toLowerCase()) return devices
    return devices.filter((d) => d.imei.toLowerCase().includes(q))
  }, [devices, query, value])

  // Ro'yxatdan tanlanmagan matn bekor qilinadi
  const close = () => {
    setOpen(false)
    setQuery(value || '')
  }

  useEffect(() => {
    if (!open) return undefined
    const onPointerDown = (event) => {
      if (!rootRef.current?.contains(event.target)) close()
    }
    document.addEventListener('pointerdown', onPointerDown)
    return () => document.removeEventListener('pointerdown', onPointerDown)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open, value])

  useEffect(() => {
    listRef.current?.children[cursor]?.scrollIntoView({ block: 'nearest' })
  }, [cursor, open])

  const choose = (imei) => {
    onChange(imei)
    setQuery(imei)
    setOpen(false)
  }

  const handleKeyDown = (event) => {
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      if (!open) setOpen(true)
      else setCursor((c) => Math.min(c + 1, visible.length - 1))
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      setCursor((c) => Math.max(c - 1, 0))
    } else if (event.key === 'Enter') {
      if (open) {
        event.preventDefault()
        if (visible[cursor]) choose(visible[cursor].imei)
      }
    } else if (event.key === 'Escape') {
      if (open) {
        event.preventDefault()
        close()
      }
    } else if (event.key === 'Tab') {
      close()
    }
  }

  return (
    <div ref={rootRef} className={`ui-dropdown${open ? ' is-open' : ''}`}>
      <div style={{ display: 'flex', gap: 6 }}>
        <input
          type="text"
          className="ui-input"
          role="combobox"
          aria-expanded={open}
          aria-controls={listId}
          aria-autocomplete="list"
          aria-label="GPS qurilma"
          placeholder={loaded && devices.length === 0 ? "Bazada qurilma yo'q" : 'IMEI ni yozing...'}
          value={query}
          disabled={disabled}
          onFocus={() => {
            setCursor(0)
            setOpen(true)
          }}
          onChange={(event) => {
            setQuery(event.target.value)
            setCursor(0)
            setOpen(true)
          }}
          onKeyDown={handleKeyDown}
          inputMode="numeric"
          autoComplete="off"
        />
        {value && !disabled && (
          <button type="button" className="ui-btn" onClick={() => choose('')} aria-label="GPS ni olib tashlash" title="Olib tashlash">
            ×
          </button>
        )}
      </div>
      {open && (
        <div className="ui-dropdown__panel">
          <div ref={listRef} id={listId} className="ui-dropdown__list" role="listbox" style={{ maxHeight: maxRows * 30 }}>
            {devices.length === 0 && <div className="ui-list__empty">{loaded ? "Bazada GPS qurilma yo'q" : 'Yuklanmoqda...'}</div>}
            {devices.length > 0 && visible.length === 0 && <div className="ui-list__empty">Bunday qurilma bazada yo&apos;q</div>}
            {visible.map((d, index) => {
              const isSelected = d.imei === value
              return (
                <button
                  key={d.imei}
                  type="button"
                  role="option"
                  aria-selected={isSelected}
                  tabIndex={-1}
                  className={`ui-dropdown__option${isSelected ? ' is-selected' : ''}${index === cursor ? ' is-cursor' : ''}`}
                  onMouseEnter={() => setCursor(index)}
                  onMouseDown={(event) => event.preventDefault()}
                  onClick={() => choose(d.imei)}
                >
                  <span className="ui-dropdown__check" aria-hidden="true">
                    {isSelected ? '✓' : ''}
                  </span>
                  <span className="ui-list__text">{d.imei}</span>
                  <span className="ui-list__meta">{deviceMeta(d, currentTrip)}</span>
                </button>
              )
            })}
          </div>
        </div>
      )}
    </div>
  )
}

export default GpsDevicePicker
