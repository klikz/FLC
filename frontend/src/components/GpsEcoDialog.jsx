import { useEffect, useState } from 'react'
import { ecoGpsDevice } from '../services/api'
import { Button, Dialog, Field } from '../ui'

const DEFAULT_MINUTES = 10

/** Qurilmani eco (interval) rejimga o'tkazish: har N daqiqada bitta GPS nuqta yuboradi. */
function GpsEcoDialog({ imei, onClose }) {
  const [minutes, setMinutes] = useState(String(DEFAULT_MINUTES))
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (imei) setMinutes(String(DEFAULT_MINUTES))
  }, [imei])

  const value = Number(minutes)
  const valid = Number.isInteger(value) && value >= 1 && value <= 720

  const submit = async (event) => {
    event?.preventDefault()
    if (!valid || busy) return
    setBusy(true)
    try {
      await ecoGpsDevice(imei, value)
      onClose()
    } catch {
      // xato toast orqali ko'rsatiladi
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={Boolean(imei)}
      title="Eco rejim"
      onClose={onClose}
      busy={busy}
      actions={
        <>
          <Button onClick={onClose} disabled={busy}>
            Bekor qilish
          </Button>
          <Button variant="primary" onClick={submit} disabled={!valid || busy}>
            {busy ? 'Yuborilmoqda...' : 'Tasdiqlash'}
          </Button>
        </>
      }
    >
      <form onSubmit={submit}>
        <p className="ui-muted" style={{ marginTop: 0 }}>
          Qurilma <strong>{imei}</strong> har N daqiqada bir marta joylashuvini yuboradi (batareya tejaladi).
          Qurilma online bo&apos;lishi kerak.
        </p>
        <Field label="Interval (daqiqa)" required error={valid ? undefined : '1 dan 720 gacha butun son'}>
          <input
            type="number"
            className="ui-input"
            min={1}
            max={720}
            step={1}
            value={minutes}
            onChange={(event) => setMinutes(event.target.value)}
            autoFocus
          />
        </Field>
      </form>
    </Dialog>
  )
}

export default GpsEcoDialog
