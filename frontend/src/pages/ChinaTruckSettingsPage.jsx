import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

import { fetchChinaTruckSettings, updateChinaTruckSettings } from '../services/api'
import { Button, Card, Field, Fields, Page, PageHeader, Skeleton } from '../ui'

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
    <Page>
      <PageHeader title="Xitoy yuk mashinasi" subtitle="Tracking yaratishda ishlatiladigan default sig'im" />
      {loading ? (
        <Skeleton rows={2} />
      ) : (
        <Card title="Default sig'im" icon="🚛">
          <form onSubmit={handleSubmit} className="ui-stack">
            <Fields>
              <Field label="Max og'irlik (kg)" required>
                <input
                  className="ui-input ui-input--num"
                  name="max_weight_kg"
                  type="number"
                  min="1"
                  step="any"
                  value={form.max_weight_kg}
                  onChange={handleChange}
                  required
                />
              </Field>
              <Field label="Max hajm (m³)" required>
                <input
                  className="ui-input ui-input--num"
                  name="max_volume_m3"
                  type="number"
                  min="0.01"
                  step="any"
                  value={form.max_volume_m3}
                  onChange={handleChange}
                  required
                />
              </Field>
              <div className="ui-field ui-field--actions">
                <Button type="submit" variant="primary" disabled={saving}>
                  {saving ? 'Saqlanmoqda...' : 'Saqlash'}
                </Button>
              </div>
            </Fields>
            <p className="ui-muted ui-text-sm">
            Masalan: 25000 kg (25 t), 120 m³. Tracking yaratishda og&apos;irlik limitidan oshirib bo&apos;lmaydi, hajm esa
            default dan yuqori bo&apos;lishi mumkin. USD kursi —{' '}
            <Link to="/tools/usd-kurs" className="ui-link">
              Tools → USD kursi
            </Link>
            .
            </p>
          </form>
        </Card>
      )}
    </Page>
  )
}

export default ChinaTruckSettingsPage
