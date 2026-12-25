import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react'
import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { LayersControl, MapContainer, Marker, Polyline, Popup, TileLayer, useMap, useMapEvents } from 'react-leaflet'
import { Link, useSearchParams } from 'react-router-dom'
import { fetchGpsLocations, fetchTrackingGps, fetchZayavkaGps } from '../services/api'
import { buildSegments } from '../utils/gpsTrack'
import GpsEcoDialog from '../components/GpsEcoDialog'
import GpsUsbDialog from '../components/GpsUsbDialog'
import { Badge, Button, ButtonLink, Card, Count, EmptyState, Page, PageHeader, Skeleton } from '../ui'

const REFRESH_MS = 30000
const DEFAULT_CENTER = [41.3, 69.24]

const LAYER_STORAGE_KEY = 'gps-map-layer'

const BASE_LAYERS = [
  {
    key: 'esri-street',
    label: "Ko'cha (lotin)",
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}',
    // Esri bu qatlamda 13-zoomdan keyin ("Map data not yet available") bo'sh tile beradi
    maxNativeZoom: 13,
    attribution: 'Tiles &copy; Esri',
  },
  {
    key: 'osm',
    label: "Ko'cha (OSM)",
    url: 'https://tile.openstreetmap.org/{z}/{x}/{y}.png',
    maxNativeZoom: 19,
    attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>',
  },
  {
    key: 'satellite',
    label: "Sun'iy yo'ldosh",
    url: 'https://server.arcgisonline.com/ArcGIS/rest/services/World_Imagery/MapServer/tile/{z}/{y}/{x}',
    maxNativeZoom: 17,
    attribution: 'Tiles &copy; Esri',
  },
]

function readSavedLayer() {
  try {
    const saved = localStorage.getItem(LAYER_STORAGE_KEY)
    return BASE_LAYERS.some((layer) => layer.key === saved) ? saved : BASE_LAYERS[0].key
  } catch {
    return BASE_LAYERS[0].key
  }
}

function RememberLayer() {
  useMapEvents({
    baselayerchange: (event) => {
      const layer = BASE_LAYERS.find((item) => item.label === event.name)
      if (!layer) return
      try {
        localStorage.setItem(LAYER_STORAGE_KEY, layer.key)
      } catch {
        // saqlab bo'lmasa ham xarita ishlayveradi
      }
    },
  })
  return null
}

function dotIcon(color, ring) {
  return L.divIcon({
    className: '',
    html: `<div style="width:16px;height:16px;border-radius:50%;background:${color};border:3px solid #fff;box-shadow:0 0 0 1px ${ring},0 1px 4px rgba(0,0,0,.4)"></div>`,
    iconSize: [16, 16],
    iconAnchor: [8, 8],
    popupAnchor: [0, -10],
  })
}

const ONLINE_ICON = dotIcon('#2563eb', '#1d4ed8')
const OFFLINE_ICON = dotIcon('#94a3b8', '#64748b')
const SELECTED_ICON = L.divIcon({
  className: '',
  html: '<div style="width:22px;height:22px;border-radius:50%;background:#f97316;border:3px solid #fff;box-shadow:0 0 0 2px #c2410c,0 1px 6px rgba(0,0,0,.5)"></div>',
  iconSize: [22, 22],
  iconAnchor: [11, 11],
  popupAnchor: [0, -12],
})

const TRACK_COLORS = ['#2563eb', '#dc2626', '#16a34a', '#9333ea', '#ea580c', '#0891b2']

const startIcon = L.divIcon({
  className: '',
  html: '<div style="width:12px;height:12px;border-radius:50%;background:#16a34a;border:2px solid #fff;box-shadow:0 0 0 1px #15803d"></div>',
  iconSize: [12, 12],
  iconAnchor: [6, 6],
})

function labelIcon(text, color) {
  return L.divIcon({
    className: '',
    html: `<div style="transform:translate(-50%,-50%);white-space:nowrap;background:#fff;color:#0f172a;border:2px solid ${color};border-radius:6px;padding:3px 8px;font-size:13px;font-weight:700;line-height:1.3;box-shadow:0 2px 6px rgba(0,0,0,.45)">${text}</div>`,
    iconSize: [0, 0],
  })
}

const MIN_LABEL_PX = 260

function formatDate(value) {
  return value ? new Date(value).toLocaleString() : '—'
}

/** Xarita sahifaning ko'rinadigan qismini to'liq egallaydi; jadval undan pastda scroll bilan ko'rinadi. */
function useViewportHeight(ref) {
  const [height, setHeight] = useState(560)
  useLayoutEffect(() => {
    const update = () => {
      if (!ref.current) return
      const top = ref.current.getBoundingClientRect().top + window.scrollY
      setHeight(Math.max(320, window.innerHeight - top - 12))
    }
    update()
    window.addEventListener('resize', update)
    return () => window.removeEventListener('resize', update)
  }, [ref])
  return height
}

function BaseLayers() {
  const [savedLayer] = useState(readSavedLayer)
  return (
    <>
      <LayersControl position="topright">
        {BASE_LAYERS.map((layer) => (
          <LayersControl.BaseLayer key={layer.key} name={layer.label} checked={layer.key === savedLayer}>
            <TileLayer attribution={layer.attribution} url={layer.url} maxNativeZoom={layer.maxNativeZoom} maxZoom={19} />
          </LayersControl.BaseLayer>
        ))}
      </LayersControl>
      <RememberLayer />
    </>
  )
}

function FitPoints({ points, fitKey, maxZoom = 14 }) {
  const map = useMap()
  useEffect(() => {
    if (points.length === 1) map.setView(points[0], Math.max(map.getZoom(), 13))
    else if (points.length > 1) map.fitBounds(points, { padding: [40, 40], maxZoom })
    // faqat fitKey o'zgarganda (birinchi yuklanish / tanlov) sig'diriladi
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [fitKey])
  return null
}

function FlyTo({ target }) {
  const map = useMap()
  useEffect(() => {
    if (target) map.flyTo([target.lat, target.lng], Math.max(map.getZoom(), 13))
  }, [target, map])
  return null
}

function TrackLayer({ track, color }) {
  const map = useMap()
  const [zoom, setZoom] = useState(map.getZoom())
  useMapEvents({ zoomend: () => setZoom(map.getZoom()) })
  const points = useMemo(() => track.points || [], [track.points])
  const segments = useMemo(() => buildSegments(points), [points])
  if (points.length === 0) return null
  const positions = points.map((p) => [p.lat, p.lng])
  const last = points[points.length - 1]
  const metersPerPx = (156543.03 * Math.cos((last.lat * Math.PI) / 180)) / 2 ** zoom
  const title = track.car_number || track.imei
  return (
    <>
      <Polyline positions={positions} pathOptions={{ color, weight: 5, opacity: 0.85 }} />
      <Marker position={positions[0]} icon={startIcon}>
        <Popup>
          {title} · boshlanish: {formatDate(points[0].recorded_at)}
        </Popup>
      </Marker>
      <Marker position={positions[positions.length - 1]} icon={track.ended_at ? OFFLINE_ICON : SELECTED_ICON}>
        <Popup>
          <strong>{title}</strong>
          <br />
          IMEI: {track.imei}
          <br />
          Oxirgi holat: {formatDate(last.recorded_at)}
          {last.speed != null && (
            <>
              <br />
              Tezlik: {last.speed} km/s
            </>
          )}
          {track.ended_at && (
            <>
              <br />
              Yetib kelgan: {formatDate(track.ended_at)}
            </>
          )}
        </Popup>
      </Marker>
      {segments
        .filter((seg) => seg.meters / metersPerPx >= MIN_LABEL_PX)
        .map((seg) => (
          <Marker
            key={`${seg.from.recorded_at}-${seg.to.recorded_at}`}
            position={seg.mid}
            icon={labelIcon(seg.label, color)}
            interactive={false}
          />
        ))}
    </>
  )
}

function tripLink(a) {
  if (!a) return null
  if (a.trip_kind === 'tracking') return <Link to={`/tracking/${a.trip_id}`}>{a.car_number || `Tracking #${a.trip_id}`}</Link>
  return <span>{a.car_number || `Ichki chiqim #${a.trip_id}`}</span>
}

function zayavkaLinks(a) {
  if (!a || !a.zayavka_ids?.length) return '—'
  return a.zayavka_ids.map((id, i) => (
    <span key={id}>
      {i > 0 && ', '}
      <Link to={`/zayavka/${id}`}>
        #{id} {a.zayavka_names?.[i] || ''}
      </Link>
    </span>
  ))
}

function voltageLabel(d) {
  if (d.ext_voltage != null) return `${d.ext_voltage} V`
  if (d.voltage_level != null) return `${d.voltage_level}/6`
  return '—'
}

/** Barcha qurilmalarning oxirgi holati. */
function DevicesView() {
  const [devices, setDevices] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatedAt, setUpdatedAt] = useState(null)
  const [searchParams, setSearchParams] = useSearchParams()
  const [usbOpen, setUsbOpen] = useState(false)
  const [ecoImei, setEcoImei] = useState('')
  const [flyTarget, setFlyTarget] = useState(null)
  const mapRef = useRef(null)
  const mapHeight = useViewportHeight(mapRef)

  const load = useCallback(async () => {
    try {
      const data = await fetchGpsLocations()
      setDevices(data.devices || [])
      setError('')
      setUpdatedAt(new Date())
    } catch {
      setError("GPS ma'lumotlarini olib bo'lmadi")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  // ?device=<imei> — xaritada bosilgan (yoki ro'yxatdan kelingan) qurilma: jadvalda faqat u qoladi
  const selected = (searchParams.get('device') || '').trim()
  const selectedDevice = selected ? devices.find((d) => d.imei.toLowerCase() === selected.toLowerCase()) : null
  const rows = selected ? devices.filter((d) => d.imei.toLowerCase() === selected.toLowerCase()) : devices
  const located = devices.filter((d) => d.lat != null && d.lng != null)

  const selectDevice = (imei) => {
    const next = new URLSearchParams(searchParams)
    if (imei) next.set('device', imei)
    else next.delete('device')
    setSearchParams(next, { replace: true })
  }

  return (
    <Page>
      <PageHeader
        title="GPS qurilmalar"
        badges={<Count>{devices.length}</Count>}
        subtitle={`Har bir qurilmaning oxirgi holati${updatedAt ? ` · yangilandi ${updatedAt.toLocaleTimeString()}` : ''}`}
        actions={
          <>
            {selected && <Button onClick={() => selectDevice('')}>Hammasini ko&apos;rsatish</Button>}
            <Button variant="primary" onClick={() => setUsbOpen(true)}>
              🔌 USB sozlash
            </Button>
          </>
        }
      />

      {error && <EmptyState>{error}</EmptyState>}

      <Card flush>
        <div ref={mapRef} style={{ height: mapHeight }}>
          <MapContainer center={DEFAULT_CENTER} zoom={5} maxZoom={19} style={{ height: '100%', width: '100%' }}>
            <BaseLayers />
            <FitPoints points={located.map((d) => [d.lat, d.lng])} fitKey={located.length > 0} />
            <FlyTo target={flyTarget} />
            {located.map((d) => (
              <Marker
                key={d.imei}
                position={[d.lat, d.lng]}
                icon={d.imei === selectedDevice?.imei ? SELECTED_ICON : d.online ? ONLINE_ICON : OFFLINE_ICON}
                zIndexOffset={d.imei === selectedDevice?.imei ? 1000 : 0}
                eventHandlers={{ click: () => selectDevice(d.imei) }}
              >
                <Popup>
                  <strong>IMEI: {d.imei}</strong>
                  <br />
                  {d.online ? 'Online' : 'Offline'} · {d.last_speed == null ? '—' : `${d.last_speed} km/s`}
                  <br />
                  {formatDate(d.last_fix_at)}
                  {d.assignment && (
                    <>
                      <br />
                      {tripLink(d.assignment)} · {zayavkaLinks(d.assignment)}
                    </>
                  )}
                </Popup>
              </Marker>
            ))}
          </MapContainer>
        </div>
      </Card>

      <Card flush>
        <div className="ui-card__pad ui-card__pad--top">
          {loading && <Skeleton rows={4} />}
          {!loading && devices.length === 0 && !error && <EmptyState>Serverga ulangan qurilmalar yo&apos;q</EmptyState>}
          {!loading && selected && rows.length === 0 && <EmptyState>&quot;{selected}&quot; qurilmasi topilmadi</EmptyState>}
          {rows.length > 0 && (
            <div className="ui-table-wrap">
              <table className="ui-table ui-table--clickable">
                <thead>
                  <tr>
                    <th>IMEI</th>
                    <th>Holat</th>
                    <th className="ui-num">Koordinata</th>
                    <th className="ui-num">Tezlik</th>
                    <th>Oxirgi fix</th>
                    <th>Oxirgi aloqa</th>
                    <th className="ui-num">Batareya</th>
                    <th className="ui-num">GSM</th>
                    <th>ACC</th>
                    <th>Reys / zayavka</th>
                    <th aria-label="Amallar" />
                  </tr>
                </thead>
                <tbody>
                  {rows.map((d) => (
                    <tr
                      key={d.imei}
                      className={d.imei === selectedDevice?.imei ? 'is-selected' : undefined}
                      onClick={() => d.lat != null && setFlyTarget({ lat: d.lat, lng: d.lng, imei: d.imei, t: Date.now() })}
                    >
                      <td>{d.imei}</td>
                      <td>
                        <Badge tone={d.online ? 'success' : undefined}>{d.online ? 'Online' : 'Offline'}</Badge>
                      </td>
                      <td className="ui-num">{d.lat == null ? '—' : `${d.lat.toFixed(5)}, ${d.lng.toFixed(5)}`}</td>
                      <td className="ui-num">{d.last_speed == null ? '—' : `${d.last_speed} km/s`}</td>
                      <td>{formatDate(d.last_fix_at)}</td>
                      <td>{formatDate(d.last_seen)}</td>
                      <td className="ui-num">{voltageLabel(d)}</td>
                      <td className="ui-num">{d.gsm_signal == null ? '—' : `${d.gsm_signal}/4`}</td>
                      <td>{d.acc == null ? '—' : d.acc ? 'Yoqilgan' : "O'chiq"}</td>
                      <td onClick={(event) => event.stopPropagation()}>
                        {d.assignment ? (
                          <>
                            {tripLink(d.assignment)}
                            <div className="ui-muted">{zayavkaLinks(d.assignment)}</div>
                          </>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td onClick={(event) => event.stopPropagation()}>
                        <Button size="sm" onClick={() => setEcoImei(d.imei)} title="Eco rejim (har N daqiqada)">
                          🔋 Eco
                        </Button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </Card>

      <GpsUsbDialog open={usbOpen} onClose={() => setUsbOpen(false)} />
      <GpsEcoDialog imei={ecoImei} onClose={() => setEcoImei('')} />
    </Page>
  )
}

/**
 * Biriktirilgan GPS qurilmalar yo'li: oxirgi koordinatalar + bosib o'tilgan to'liq yo'l.
 * fetchTracks — yo'llarni olib beruvchi funksiya (barqaror bo'lishi shart emas, ref orqali ushlanadi).
 */
function GpsTracksView({ title, back, emptyText, fetchTracks }) {
  const [tracks, setTracks] = useState([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState('')
  const [updatedAt, setUpdatedAt] = useState(null)
  const mapRef = useRef(null)
  const mapHeight = useViewportHeight(mapRef)
  const fetchRef = useRef(fetchTracks)
  fetchRef.current = fetchTracks

  const load = useCallback(async () => {
    try {
      setTracks(await fetchRef.current())
      setError('')
      setUpdatedAt(new Date())
    } catch {
      setError("GPS yo'lini olib bo'lmadi")
    } finally {
      setLoading(false)
    }
  }, [])

  useEffect(() => {
    load()
    const timer = setInterval(load, REFRESH_MS)
    return () => clearInterval(timer)
  }, [load])

  const allPoints = tracks.flatMap((t) => (t.points || []).map((p) => [p.lat, p.lng]))
  const totalPoints = allPoints.length

  return (
    <Page>
      <PageHeader
        title={title}
        back={back}
        badges={<Count>{tracks.length}</Count>}
        subtitle={`Biriktirilgan qurilmalar yo'li oxirgi holatgacha${updatedAt ? ` · yangilandi ${updatedAt.toLocaleTimeString()}` : ''}`}
        actions={<ButtonLink to="/gps/test">Barcha qurilmalar</ButtonLink>}
      />

      {error && <EmptyState>{error}</EmptyState>}
      {!loading && !error && tracks.length === 0 && <EmptyState>{emptyText}</EmptyState>}

      <Card flush>
        <div ref={mapRef} style={{ height: mapHeight }}>
          <MapContainer center={DEFAULT_CENTER} zoom={5} maxZoom={19} style={{ height: '100%', width: '100%' }}>
            <BaseLayers />
            <FitPoints points={allPoints} fitKey={totalPoints > 0} maxZoom={16} />
            {tracks.map((t, i) => (
              <TrackLayer key={t.id} track={t} color={TRACK_COLORS[i % TRACK_COLORS.length]} />
            ))}
          </MapContainer>
        </div>
      </Card>

      {tracks.length > 0 && (
        <Card flush>
          <div className="ui-card__pad ui-card__pad--top">
            <div className="ui-table-wrap">
              <table className="ui-table">
                <thead>
                  <tr>
                    <th aria-label="Rang" />
                    <th>Qurilma</th>
                    <th>Reys</th>
                    <th>Biriktirilgan</th>
                    <th>Tugagan</th>
                    <th className="ui-num">Nuqtalar</th>
                    <th>Oxirgi holat</th>
                    <th className="ui-num">Oxirgi koordinata</th>
                  </tr>
                </thead>
                <tbody>
                  {tracks.map((t, i) => {
                    const last = t.points?.[t.points.length - 1]
                    return (
                      <tr key={t.id}>
                        <td>
                          <span
                            style={{
                              display: 'inline-block',
                              width: 14,
                              height: 4,
                              borderRadius: 2,
                              background: TRACK_COLORS[i % TRACK_COLORS.length],
                            }}
                          />
                        </td>
                        <td>
                          {t.imei}{' '}
                          {!t.ended_at && <Badge tone={t.online ? 'success' : undefined}>{t.online ? 'Online' : 'Offline'}</Badge>}
                        </td>
                        <td>{tripLink(t)}</td>
                        <td>{formatDate(t.started_at)}</td>
                        <td>{t.ended_at ? formatDate(t.ended_at) : <Badge tone="info">Yo&apos;lda</Badge>}</td>
                        <td className="ui-num">{t.points?.length || 0}</td>
                        <td>{last ? formatDate(last.recorded_at) : '—'}</td>
                        <td className="ui-num">
                          {last && last.lat != null && last.lng != null ? `${last.lat.toFixed(5)}, ${last.lng.toFixed(5)}` : '—'}
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </Card>
      )}
    </Page>
  )
}

/** Zayavkaga biriktirilgan GPS qurilmalar yo'li (biriktirilgandan oxirgi holatgacha). */
function ZayavkaTrackView({ zayavkaId }) {
  return (
    <GpsTracksView
      title={`Zayavka #${zayavkaId} — GPS yo'li`}
      back={{ to: `/zayavka/${zayavkaId}`, label: 'Zayavka' }}
      emptyText="Bu zayavkaga GPS qurilma biriktirilmagan (tracking yoki ichki chiqimda GPS tanlanmagan)"
      fetchTracks={() => fetchZayavkaGps(zayavkaId)}
    />
  )
}

/** Trackingga biriktirilgan GPS qurilmalar yo'li: oxirgi koordinatalar + to'liq bosib o'tilgan yo'l. */
function TrackingTrackView({ trackingId }) {
  return (
    <GpsTracksView
      title={`Tracking #${trackingId} — GPS yo'li`}
      back={{ to: `/tracking/${trackingId}`, label: 'Tracking' }}
      emptyText="Bu trackingga GPS qurilma biriktirilmagan"
      fetchTracks={() => fetchTrackingGps(trackingId)}
    />
  )
}

function GpsTestPage() {
  const [searchParams] = useSearchParams()
  const zayavkaId = Number(searchParams.get('zayavka'))
  if (Number.isInteger(zayavkaId) && zayavkaId > 0) return <ZayavkaTrackView zayavkaId={zayavkaId} />
  const trackingId = Number(searchParams.get('tracking'))
  if (Number.isInteger(trackingId) && trackingId > 0) return <TrackingTrackView trackingId={trackingId} />
  return <DevicesView />
}

export default GpsTestPage
