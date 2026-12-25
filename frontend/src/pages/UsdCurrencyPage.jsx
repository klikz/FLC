import { useEffect, useMemo, useState } from 'react'

import { fetchChinaTruckSettings, updateChinaTruckSettings } from '../services/api'
import { formatCny, formatUsd, toCny, toUsd } from '../utils/money'
import { formatDateTime } from '../utils/formatters'
import { Button, Card, Field, Fields, Page, PageHeader, Skeleton, Stat, Stats } from '../ui'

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
    <Page>
      <PageHeader title="USD kursi" subtitle="USD → CNY kursini ko'rish, tekshirish va qo'lda o'zgartirish" />

      {loading ? (
        <Skeleton rows={3} />
      ) : (
        <div className="ui-cols-2">
          <Card title="Joriy kurs" icon="💱">
            <Stats>
              <Stat label="1 USD" value={Number(settings?.usd_cny_rate || 0).toFixed(4)} unit="¥ (CNY)" />
            </Stats>
            {settings?.updated_at && <p className="ui-muted ui-text-sm">Yangilangan: {formatDateTime(settings.updated_at)}</p>}
            <form onSubmit={handleSave} className="ui-stack">
              <Fields two>
                <Field label="Yangi kurs (1 USD = ? ¥)" required>
                  <input
                    type="number"
                    min="0.0001"
                    step="any"
                    className="ui-input ui-input--num"
                    value={rateInput}
                    onChange={(event) => setRateInput(event.target.value)}
                    required
                  />
                </Field>
                <div className="ui-field ui-field--actions">
                  <Button type="submit" variant="primary" disabled={saving}>
                    {saving ? 'Saqlanmoqda...' : 'Kursni saqlash'}
                  </Button>
                </div>
              </Fields>
              <p className="ui-muted ui-text-sm">
                Yangi tracking / kirimda shu kurs ishlatiladi. Eski yozuvlar o&apos;z snapshot kursida qoladi.
              </p>
            </form>
          </Card>

          <Card title="Tekshirish kalkulyatori" icon="🧮">
            <Fields two>
              <Field label="USD ($)" hint={preview.fromUsd != null ? formatCny(preview.fromUsd) : ' '} hintTone="ok">
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="ui-input ui-input--num"
                  value={checkUsd}
                  onChange={(event) => setCheckUsd(event.target.value)}
                  placeholder="100"
                />
              </Field>
              <Field label="CNY (¥)" hint={preview.fromCny != null ? formatUsd(preview.fromCny) : ' '} hintTone="ok">
                <input
                  type="number"
                  min="0"
                  step="any"
                  className="ui-input ui-input--num"
                  value={checkCny}
                  onChange={(event) => setCheckCny(event.target.value)}
                  placeholder="720"
                />
              </Field>
            </Fields>
            <p className="ui-muted ui-text-sm">Hisob yuqoridagi kiritilgan kurs bo&apos;yicha (saqlamasdan ham).</p>
          </Card>
        </div>
      )}
    </Page>
  )
}

export default UsdCurrencyPage
