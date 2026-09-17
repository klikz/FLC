import { useEffect, useMemo, useState } from 'react'

import { fetchChinaTruckSettings, updateChinaTruckSettings } from '../services/api'
import { formatCny, formatUsd, toCny, toUsd } from '../utils/money'

function UsdCurrencyPage() {
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [settings, setSettings] = useState(null)
  const [rateInput, setRateInput] = useState('7.2')
  const [checkUsd, setCheckUsd] = useState('100')
  const [checkCny, setCheckCny] = useState('')

  const activeRate = Number(rateInput) || 0

  const preview = useMemo(() => {
    if (activeRate <= 0) {
      return { fromUsd: null, fromCny: null }
    }
    return {
      fromUsd: checkUsd === '' ? null : toCny(checkUsd, activeRate),
      fromCny: checkCny === '' ? null : toUsd(checkCny, activeRate),
    }
  }, [activeRate, checkUsd, checkCny])

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const data = await fetchChinaTruckSettings()
        if (!active) return
        setSettings(data)
        setRateInput(String(data.usd_cny_rate ?? 7.2))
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

  const handleSave = async (event) => {
    event.preventDefault()
    if (!settings) return
    const rate = Number(rateInput)
    if (!Number.isFinite(rate) || rate <= 0) return

    setSaving(true)
    try {
      const updated = await updateChinaTruckSettings({
        max_weight_kg: Number(settings.max_weight_kg),
        max_volume_m3: Number(settings.max_volume_m3),
        usd_cny_rate: rate,
      })
      setSettings(updated)
      setRateInput(String(updated.usd_cny_rate))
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
          <h1>USD kursi</h1>
          <p>USD → CNY kursini ko&apos;rish, tekshirish va qo&apos;lda o&apos;zgartirish</p>
        </div>
      </div>

      {loading ? (
        <p className="content-message">Yuklanmoqda...</p>
      ) : (
        <div className="zayavka-form">
          <div className="zayavka-form__section">
            <h2 className="section-subtitle">Joriy kurs</h2>
            <p className="content-message" style={{ marginBottom: '0.75rem' }}>
              1 USD = <strong>{Number(settings?.usd_cny_rate || 0).toFixed(4)}</strong> CNY (¥)
              {settings?.updated_at ? (
                <span className="zayavka-form__hint"> · yangilangan: {new Date(settings.updated_at).toLocaleString('uz-UZ')}</span>
              ) : null}
            </p>

            <form onSubmit={handleSave}>
              <div className="zayavka-form__main-grid">
                <label>
                  Yangi kurs (1 USD = ? ¥)
                  <input
                    type="number"
                    min="0.0001"
                    step="any"
                    value={rateInput}
                    onChange={(event) => setRateInput(event.target.value)}
                    required
                  />
                </label>
              </div>
              <p className="zayavka-form__hint">
                Yangi tracking / kirimda shu kurs ishlatiladi. Eski yozuvlar o&apos;zlarining
                snapshot kursida qoladi.
              </p>
              <button type="submit" className="primary-button" disabled={saving}>
                {saving ? 'Saqlanmoqda...' : 'Kursni saqlash'}
              </button>
            </form>
          </div>

          <div className="zayavka-form__section">
            <h2 className="section-subtitle">Tekshirish kalkulyatori</h2>
            <div className="zayavka-form__main-grid usd-check-grid">
              <label>
                USD ($)
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={checkUsd}
                  onChange={(event) => setCheckUsd(event.target.value)}
                  placeholder="100"
                />
                <span className="zayavka-form__hint zayavka-form__hint--fixed">
                  {preview.fromUsd != null ? formatCny(preview.fromUsd) : '\u00a0'}
                </span>
              </label>
              <label>
                CNY (¥)
                <input
                  type="number"
                  min="0"
                  step="any"
                  value={checkCny}
                  onChange={(event) => setCheckCny(event.target.value)}
                  placeholder="720"
                />
                <span className="zayavka-form__hint zayavka-form__hint--fixed">
                  {preview.fromCny != null ? formatUsd(preview.fromCny) : '\u00a0'}
                </span>
              </label>
            </div>
            <p className="zayavka-form__hint">
              Hisob yuqoridagi kiritilgan kurs bo&apos;yicha (saqlamasdan ham).
            </p>
          </div>
        </div>
      )}
    </section>
  )
}

export default UsdCurrencyPage
