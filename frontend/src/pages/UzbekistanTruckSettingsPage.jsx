import { useEffect, useState } from 'react'

import { fetchUzbekistanTruckSettings, updateUzbekistanTruckSettings } from '../services/api'

function UzbekistanTruckSettingsPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [form, setForm] = useState({
    max_weight_kg: '20000',
    max_volume_m3: '80',
  })

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const settings = await fetchUzbekistanTruckSettings()
        if (active) {
          setForm({
            max_weight_kg: String(settings.max_weight_kg ?? 20000),
            max_volume_m3: String(settings.max_volume_m3 ?? 80),
          })
        }
      } catch {
        // toast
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
      const settings = await updateUzbekistanTruckSettings({
        max_weight_kg: Number(form.max_weight_kg),
        max_volume_m3: Number(form.max_volume_m3),
      })
      setForm({
        max_weight_kg: String(settings.max_weight_kg),
        max_volume_m3: String(settings.max_volume_m3),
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
          <h1>Uzb Yuk Mashinasi</h1>
          <p>Default max og&apos;irlik va hajm (ichki yuklash uchun)</p>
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
              Default: 20000 kg, 80 m³. /ombor/chiqim-ichki da shu qiymatlar yuklanadi; sahifada
              MAX ni qo&apos;lda o&apos;zgartirish mumkin.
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

export default UzbekistanTruckSettingsPage
