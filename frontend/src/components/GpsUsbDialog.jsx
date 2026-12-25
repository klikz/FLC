import { useEffect, useState } from 'react'
import { configureGpsUsb, fetchGpsUsb } from '../services/api'
import { Banner, Button, Dialog, Field, Skeleton } from '../ui'

const SERVER_RE = /^(\d{1,3}\.){3}\d{1,3}:\d{1,5}$/

/**
 * Backend kompyuteriga USB orqali ulangan trackerga server adresini yozish.
 * Default qiymat — oxirgi kiritilgan adres.
 */
function GpsUsbDialog({ open, onClose }) {
  const [server, setServer] = useState('')
  const [ports, setPorts] = useState([])
  const [portsError, setPortsError] = useState('')
  const [loading, setLoading] = useState(false)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState(null)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!open) return undefined
    let active = true
    setLoading(true)
    setResult(null)
    setError('')
    fetchGpsUsb()
      .then((data) => {
        if (!active) return
        setServer(data.server || '')
        setPorts(data.ports || [])
        setPortsError(data.ports_error || '')
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [open])

  const valid = SERVER_RE.test(server.trim())

  const submit = async (event) => {
    event?.preventDefault()
    if (!valid || busy) return
    setBusy(true)
    setError('')
    try {
      const res = await configureGpsUsb(server.trim())
      setResult(res)
    } catch (err) {
      setError(err.response?.data?.error || "Qurilmani sozlab bo'lmadi")
    } finally {
      setBusy(false)
    }
  }

  return (
    <Dialog
      open={open}
      title="USB orqali sozlash"
      onClose={onClose}
      busy={busy}
      actions={
        result ? (
          <Button variant="primary" onClick={onClose}>
            Yopish
          </Button>
        ) : (
          <>
            <Button onClick={onClose} disabled={busy}>
              Bekor qilish
            </Button>
            <Button variant="primary" onClick={submit} disabled={!valid || busy || loading}>
              {busy ? 'Yozilmoqda...' : 'Tasdiqlash'}
            </Button>
          </>
        )
      }
    >
      {loading ? (
        <Skeleton rows={2} />
      ) : result ? (
        <Banner tone="success">
          Qurilma sozlandi va qayta yuklanmoqda.
          <br />
          IMEI: <strong>{result.imei || '—'}</strong> · port {result.port}
          <br />
          Eski server: {result.previous || '—'} → yangi: <strong>{result.server}</strong>
        </Banner>
      ) : (
        <form onSubmit={submit}>
          <p className="ui-muted" style={{ marginTop: 0 }}>
            Trackerni backend ishlayotgan kompyuterga USB orqali ulang. Server adresi qurilma xotirasiga yoziladi va
            qurilma qayta yuklanadi.
          </p>
          <Field
            label="Server adresi"
            required
            hint="IP:port, masalan 5.133.121.155:5006"
            error={server && !valid ? "Format: IP:port" : undefined}
          >
            <input
              type="text"
              className="ui-input"
              value={server}
              onChange={(event) => setServer(event.target.value)}
              placeholder="5.133.121.155:5006"
              autoFocus
              disabled={busy}
            />
          </Field>
          <p className="ui-muted" style={{ marginBottom: 0 }}>
            {ports.length > 0
              ? `Topilgan USB portlar: ${ports.map((p) => p.name + (p.product ? ` (${p.product})` : '')).join(', ')}`
              : portsError
                ? `Portlarni o'qib bo'lmadi: ${portsError}`
                : "USB ga ulangan GPS qurilma topilmadi"}
          </p>
          {error && (
            <Banner tone="danger" style={{ marginTop: 12 }}>
              {error}
            </Banner>
          )}
        </form>
      )}
    </Dialog>
  )
}

export default GpsUsbDialog
