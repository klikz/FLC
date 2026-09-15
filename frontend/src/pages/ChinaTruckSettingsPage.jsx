import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { fetchChinaTruckSettings, updateChinaTruckSettings } from '../services/api'

function ChinaTruckSettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    max_weight_kg: '25000',
    max_volume_m3: '120',
    usd_cny_rate: '7.2',
  })

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const settings = await fetchChinaTruckSettings()
        if (active) {
          setForm({
            max_weight_kg: String(settings.max_weight_kg ?? 25000),
            max_volume_m3: String(settings.max_volume_m3 ?? 120),
            usd_cny_rate: String(settings.usd_cny_rate ?? 7.2),
          })
        }
      } catch {
        // toast interceptor
      } finally {
        if (active) setLoading(false)
      }
    }
    load()
    return () => {
      active = false
    }
  }, [])

  const handleChange = (event) => {
    const { name, value } = event.target
    setForm((current) => ({ ...current, [name]: value }))
  }

  const handleSubmit = async (event) => {
    event.preventDefault()
    setSaving(true)
    try {
      const settings = await updateChinaTruckSettings({
        max_weight_kg: Number(form.max_weight_kg),
        max_volume_m3: Number(form.max_volume_m3),
        usd_cny_rate: Number(form.usd_cny_rate),
      })
      setForm({
        max_weight_kg: String(settings.max_weight_kg),
        max_volume_m3: String(settings.max_volume_m3),
        usd_cny_rate: String(settings.usd_cny_rate),
      })
    } catch {
      // toast
    } finally {
      setSaving(false)
    }
  }

  return (
    <section className="content-card content-card--fill">
      <div className="content-card__header">
        <div>
          <h1>Xitoy Yuk Mashinasi</h1>
          <p>Default max og&apos;irlik va hajm</p>
        </div>
      </div>

      {loading ? (
        <p className="content-message">Yuklanmoqda...</p>
      ) : (
        <form className="zayavka-form" onSubmit={handleSubmit}>
          <div className="zayavka-form__section">
            <div className="zayavka-form__main-grid">
              <label>
                Max og&apos;irlik (kg)
                <input
                  name="max_weight_kg"
                  type="number"
                  min="1"
                  step="any"
                  value={form.max_weight_kg}
                  onChange={handleChange}
                  required
                />
              </label>
              <label>
                Max hajm (m³)
                <input
                  name="max_volume_m3"
                  type="number"
                  min="0.01"
                  step="any"
                  value={form.max_volume_m3}
                  onChange={handleChange}
                  required
                />
              </label>
            </div>
            <p className="zayavka-form__hint">
              Masalan: 25000 kg (25 t), 120 m³. Tracking yaratishda og&apos;irlik limtidan oshirish
              mumkin emas; hajm esa default dan yuqori bo&apos;lishi mumkin. USD kursini{' '}
              <Link to="/tools/usd-kurs">Tools → USD kursi</Link> sahifasidan o&apos;zgartiring.
            </p>
            <button type="submit" className="primary-button" disabled={saving}>
              {saving ? 'Saqlanmoqda...' : 'Saqlash'}
            </button>
          </div>
        </form>
      )}
    </section>
  )
}

export default ChinaTruckSettingsPage
