import { useEffect, useState } from 'react'

import { fetchUzbekistanTruckSettings, updateUzbekistanTruckSettings } from '../services/api'
import { Button, Card, Field, Fields, Page, PageHeader, Skeleton } from '../ui'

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
    <Page>
      <PageHeader title="Uzb yuk mashinasi" subtitle="Ichki omborga yuklashda ishlatiladigan default sig'im" />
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
            Default: 20000 kg, 80 m³. /ombor/chiqim-ichki sahifasida shu qiymatlar yuklanadi va u yerda MAX ni qo&apos;lda
            o&apos;zgartirish mumkin.
            </p>
          </form>
        </Card>
      )}
    </Page>
  )
}

export default UzbekistanTruckSettingsPage
