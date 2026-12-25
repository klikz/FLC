import { useEffect, useState } from 'react'
import { createTruck, updateTruck } from '../services/api'
import { Button, Dialog, Field, Fields } from '../ui'

const EMPTY = { plate_number: '', driver_name: '', driver_phone: '', truck_model: '', note: '' }

/** Fura yaratish/tahrirlash dialogi. truck berilsa — tahrirlash. onSaved(truck). */
function TruckFormDialog({ open, truck, onClose, onSaved }) {
  const [form, setForm] = useState(EMPTY)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    if (!open) return
    setForm(
      truck
        ? {
            plate_number: truck.plate_number || '',
            driver_name: truck.driver_name || '',
            driver_phone: truck.driver_phone || '',
            truck_model: truck.truck_model || '',
            note: truck.note || '',
          }
        : EMPTY,
    )
  }, [open, truck])

  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }))
  const valid = form.plate_number.trim() && form.driver_name.trim()

  const handleSubmit = async (event) => {
    event.preventDefault()
    // Dialog portalda, lekin React submit hodisasi tashqi formaga (masalan tracking yaratish) ko'tariladi.
    event.stopPropagation()
    if (!valid || saving) return
    setSaving(true)
    try {
      const saved = truck ? await updateTruck(truck.id, form) : await createTruck(form)
      onSaved?.(saved)
    } catch {
      // toast interceptor xatoni ko'rsatadi
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog
      open={open}
      title={truck ? 'Furani tahrirlash' : 'Yangi fura'}
      busy={saving}
      onClose={onClose}
      actions={
        <>
          <Button variant="ghost" onClick={onClose} disabled={saving}>
            Bekor qilish
          </Button>
          <Button variant="primary" type="submit" form="truck-form" disabled={!valid || saving}>
            {saving ? 'Saqlanmoqda...' : 'Saqlash'}
          </Button>
        </>
      }
    >
      <form id="truck-form" onSubmit={handleSubmit}>
        <Fields two>
          <Field label="Mashina nomeri" required>
            <input
              className="ui-input ui-input--plate"
              value={form.plate_number}
              onChange={(event) => setField('plate_number', event.target.value.toUpperCase())}
              placeholder="01 A 123 BC"
              autoComplete="off"
              autoFocus
              required
            />
          </Field>
          <Field label="Mashina nomi">
            <input
              className="ui-input"
              value={form.truck_model}
              onChange={(event) => setField('truck_model', event.target.value)}
              placeholder="Masalan: Volvo FH"
            />
          </Field>
          <Field label="Haydovchi ism sharifi" required>
            <input
              className="ui-input"
              value={form.driver_name}
              onChange={(event) => setField('driver_name', event.target.value)}
              placeholder="Familiya Ism"
              required
            />
          </Field>
          <Field label="Haydovchi telefoni">
            <input
              className="ui-input"
              type="tel"
              value={form.driver_phone}
              onChange={(event) => setField('driver_phone', event.target.value)}
              placeholder="+998 90 123 45 67"
            />
          </Field>
          <Field label="Izoh" wide>
            <input className="ui-input" value={form.note} onChange={(event) => setField('note', event.target.value)} />
          </Field>
        </Fields>
      </form>
    </Dialog>
  )
}

export default TruckFormDialog
