import { useCallback, useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { deleteTruck, deleteTruckFile, fetchTruck, fetchTrucks, uploadTruckFiles } from '../services/api'
import ConfirmDialog from '../components/ConfirmDialog'
import StarRating from '../components/StarRating'
import TruckFormDialog from '../components/TruckFormDialog'
import UploadedFilesCard from '../components/UploadedFilesCard'
import useSignedUploadUrls from '../hooks/useSignedUploadUrls'
import { Button, Card, Count, Dialog, EmptyState, Page, PageHeader, Plate, SearchInput, Skeleton } from '../ui'

const FILE_SECTIONS = [
  { key: 'license', label: 'Haydovchi guvohnomasi', icon: '🪪', empty: 'Guvohnoma rasmi yuklanmagan' },
  { key: 'tech_passport', label: 'Texpasport', icon: '📄', empty: 'Texpasport yuklanmagan' },
]

function sortTrucks(items) {
  return [...items].sort((a, b) => a.plate_number.localeCompare(b.plate_number))
}

function TruckFilesDialog({ truckId, onClose }) {
  const [truck, setTruck] = useState(null)
  const [uploadingType, setUploadingType] = useState('')
  const [deletingPath, setDeletingPath] = useState('')

  useEffect(() => {
    if (!truckId) return undefined
    let active = true
    setTruck(null)
    fetchTruck(truckId)
      .then((item) => active && setTruck(item))
      .catch(() => active && onClose())
    return () => {
      active = false
    }
  }, [truckId, onClose])

  const files = useMemo(() => truck?.files || {}, [truck?.files])
  const paths = useMemo(() => FILE_SECTIONS.flatMap((section) => files[section.key] || []), [files])
  const signedUrls = useSignedUploadUrls(paths)

  const handleUpload = async (fileType, selected) => {
    setUploadingType(fileType)
    try {
      const next = await uploadTruckFiles(truckId, fileType, selected)
      setTruck((current) => ({ ...current, files: next }))
    } catch {
      // toast interceptor
    } finally {
      setUploadingType('')
    }
  }

  const handleDelete = async (path) => {
    setDeletingPath(path)
    try {
      const next = await deleteTruckFile(truckId, path)
      setTruck((current) => ({ ...current, files: next }))
    } catch {
      // toast interceptor
    } finally {
      setDeletingPath('')
    }
  }

  return (
    <Dialog open={Boolean(truckId)} size="wide" title={truck ? `Hujjatlar — ${truck.plate_number}` : 'Hujjatlar'} onClose={onClose}>
      {!truck ? (
        <Skeleton rows={3} />
      ) : (
        <div className="ui-stack">
          {FILE_SECTIONS.map((section) => (
            <UploadedFilesCard
              key={section.key}
              title={section.label}
              icon={section.icon}
              accept="image/*,application/pdf"
              paths={files[section.key] || []}
              signedUrls={signedUrls}
              uploading={uploadingType === section.key}
              deletingPath={deletingPath}
              emptyText={section.empty}
              onUpload={(selected) => void handleUpload(section.key, selected)}
              onDelete={(path) => void handleDelete(path)}
            />
          ))}
        </div>
      )}
    </Dialog>
  )
}

function TrucksPage() {
  const [items, setItems] = useState([])
  const [loading, setLoading] = useState(true)
  const [query, setQuery] = useState('')
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState(null)
  const [filesTruckId, setFilesTruckId] = useState(null)
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [deleting, setDeleting] = useState(false)
  const closeFiles = useCallback(() => setFilesTruckId(null), [])

  useEffect(() => {
    let active = true
    fetchTrucks()
      .then((data) => active && setItems(data || []))
      .catch(() => active && setItems([]))
      .finally(() => active && setLoading(false))
    return () => {
      active = false
    }
  }, [])

  const visible = useMemo(() => {
    const q = query.trim().toLowerCase()
    if (!q) return items
    return items.filter((item) =>
      [item.plate_number, item.driver_name, item.driver_phone, item.truck_model].some((text) =>
        String(text || '').toLowerCase().includes(q),
      ),
    )
  }, [items, query])

  const openCreate = () => {
    setEditing(null)
    setFormOpen(true)
  }

  const handleSaved = (truck) => {
    setFormOpen(false)
    setEditing(null)
    if (truck) setItems((current) => sortTrucks([...current.filter((item) => item.id !== truck.id), truck]))
  }

  const handleDelete = async () => {
    if (!deleteTarget) return
    setDeleting(true)
    try {
      await deleteTruck(deleteTarget.id)
      setItems((current) => current.filter((item) => item.id !== deleteTarget.id))
      setDeleteTarget(null)
    } catch {
      // toast interceptor
    } finally {
      setDeleting(false)
    }
  }

  return (
    <Page>
      <PageHeader
        title="Furalar"
        badges={<Count>{items.length}</Count>}
        subtitle="Mashina nomeri, haydovchi va tashishlar bo'yicha o'rtacha baho"
        actions={
          <>
            <SearchInput value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Nomer yoki haydovchi" />
            <Button variant="primary" onClick={openCreate}>
              ＋ Yangi fura
            </Button>
          </>
        }
      />

      <Card>
        {loading && <Skeleton rows={4} />}
        {!loading && visible.length === 0 && (
          <EmptyState>{items.length === 0 ? "Hozircha fura qo'shilmagan" : 'Qidiruv bo‘yicha fura topilmadi'}</EmptyState>
        )}
        {!loading && visible.length > 0 && (
          <div className="ui-table-wrap ui-table-wrap--tall">
            <table className="ui-table">
              <thead>
                <tr>
                  <th>Mashina nomeri</th>
                  <th>Haydovchi</th>
                  <th>Telefon</th>
                  <th>Mashina nomi</th>
                  <th>O&apos;rtacha ball</th>
                  <th className="ui-num">Tashishlar</th>
                  <th className="ui-col-actions" />
                </tr>
              </thead>
              <tbody>
                {visible.map((item) => (
                  <tr key={item.id}>
                    <td>
                      <Plate>{item.plate_number}</Plate>
                    </td>
                    <td>
                      <strong>{item.driver_name || '—'}</strong>
                    </td>
                    <td className="ui-muted">{item.driver_phone || '—'}</td>
                    <td className="ui-muted">{item.truck_model || '—'}</td>
                    <td>
                      <StarRating value={item.avg_rating} size="sm" showValue count={item.rated_trips} />
                    </td>
                    <td className="ui-num">
                      {item.trip_count > 0 ? (
                        <Link to={`/hisobot/furalar?truck_id=${item.id}`} className="ui-link">
                          {item.trip_count}
                        </Link>
                      ) : (
                        0
                      )}
                    </td>
                    <td className="ui-col-actions">
                      <div className="ui-row">
                        <Button size="sm" variant="ghost" onClick={() => setFilesTruckId(item.id)}>
                          Hujjatlar
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setEditing(item)
                            setFormOpen(true)
                          }}
                        >
                          Tahrirlash
                        </Button>
                        <Button size="sm" variant="danger" onClick={() => setDeleteTarget(item)}>
                          O&apos;chirish
                        </Button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <TruckFormDialog
        open={formOpen}
        truck={editing}
        onClose={() => {
          setFormOpen(false)
          setEditing(null)
        }}
        onSaved={handleSaved}
      />

      <TruckFilesDialog truckId={filesTruckId} onClose={closeFiles} />

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Furani o'chirish"
        description={
          deleteTarget
            ? `${deleteTarget.plate_number} o'chirilsinmi? Tashishlar tarixi va baholar saqlanadi; shu nomer qayta kiritilsa fura tiklanadi.`
            : ''
        }
        confirmLabel="O'chirish"
        cancelLabel="Bekor qilish"
        loading={deleting}
        danger
        onConfirm={handleDelete}
        onCancel={() => setDeleteTarget(null)}
      />
    </Page>
  )
}

export default TrucksPage
