import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import ConfirmDialog from '../components/ConfirmDialog'
import Modal from '../components/Modal'
import useSignedUploadUrls from '../hooks/useSignedUploadUrls'
import {
  deleteZayavkaDocument,
  fetchZayavka,
  fetchZayavkaDocuments,
  uploadZayavkaDocuments,
} from '../services/api'

const documentSections = [
  { key: 'photo', label: 'Photo', accept: 'image/*,.pdf,application/pdf' },
  { key: 'ci_pl', label: 'CI&PL (invoice packing list)', accept: 'image/*,.pdf,application/pdf' },
  { key: 'export_declaration', label: 'Exportnaya deklaratsiya', accept: 'image/*,.pdf,application/pdf' },
  { key: 'cmp', label: 'CMP', accept: 'image/*,.pdf,application/pdf' },
  { key: 'customs_additional', label: 'Qoshimcha bojxona hujjatlari', acceptAll: true },
]

function isPdfFile(path) {
  return String(path).toLowerCase().endsWith('.pdf')
}

function isImageFile(path) {
  return /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(String(path))
}

function getFileKind(path) {
  if (isPdfFile(path)) {
    return 'pdf'
  }
  if (isImageFile(path)) {
    return 'image'
  }
  return 'file'
}

function getFileExtensionLabel(path) {
  const name = path.split('/').pop() || ''
  const dot = name.lastIndexOf('.')
  if (dot < 0) {
    return 'FILE'
  }
  return name.slice(dot + 1).toUpperCase()
}

function ZayavkaDocumentsPage() {
  const { id } = useParams()
  const [zayavka, setZayavka] = useState(null)
  const [documents, setDocuments] = useState({})
  const [loading, setLoading] = useState(true)
  const [uploadingType, setUploadingType] = useState('')
  const [deletingPath, setDeletingPath] = useState('')
  const [deleteTarget, setDeleteTarget] = useState(null)
  const [previewFile, setPreviewFile] = useState(null)
  const [brokenThumbs, setBrokenThumbs] = useState({})

  const totalDocuments = useMemo(
    () => Object.values(documents).reduce((sum, list) => sum + (Array.isArray(list) ? list.length : 0), 0),
    [documents],
  )
  const documentPaths = useMemo(
    () => Object.values(documents).flatMap((list) => (Array.isArray(list) ? list : [])),
    [documents],
  )
  const signedUrls = useSignedUploadUrls(documentPaths)

  useEffect(() => {
    let active = true
    async function load() {
      try {
        const [zayavkaData, docsData] = await Promise.all([fetchZayavka(id), fetchZayavkaDocuments(id)])
        if (!active) {
          return
        }
        setZayavka(zayavkaData.zayavka)
        setDocuments(docsData || {})
      } catch {
        if (active) {
          setZayavka(null)
          setDocuments({})
        }
      } finally {
        if (active) {
          setLoading(false)
        }
      }
    }
    load()
    return () => {
      active = false
    }
  }, [id])

  const handleUpload = async (docType, event) => {
    const files = Array.from(event.target.files || [])
    event.target.value = ''
    if (files.length === 0) {
      return
    }
    setUploadingType(docType)
    try {
      const response = await uploadZayavkaDocuments(id, docType, files)
      setDocuments((current) => ({
        ...current,
        [docType]: [...(current[docType] || []), ...(response.files || [])],
      }))
    } catch {
      // toast interceptor shows backend error
    } finally {
      setUploadingType('')
    }
  }

  const handleDeleteConfirm = async () => {
    if (!deleteTarget?.path) return
    const path = deleteTarget.path
    setDeletingPath(path)
    try {
      const response = await deleteZayavkaDocument(id, path)
      if (response?.documents) {
        setDocuments(response.documents)
      } else {
        setDocuments((current) => {
          const next = { ...current }
          Object.keys(next).forEach((key) => {
            next[key] = (next[key] || []).filter((item) => item !== path)
          })
          return next
        })
      }
      setBrokenThumbs((current) => {
        if (!current[path]) return current
        const next = { ...current }
        delete next[path]
        return next
      })
      if (previewFile?.path === path) {
        setPreviewFile(null)
      }
      setDeleteTarget(null)
    } catch {
      // toast interceptor shows backend error
    } finally {
      setDeletingPath('')
    }
  }

  return (
    <section className="content-card content-card--fill zayavka-documents-page">
      <div className="content-card__header">
        <Link to={`/zayavka/${id}`} className="back-link">
          ← Zayavka ma&apos;lumotlariga qaytish
        </Link>
        <h1>Hujjatlar to&apos;plami</h1>
        <p>{zayavka ? `Zayavka #${zayavka.id}` : ''} | Jami yuklangan: {totalDocuments}</p>
      </div>

      {loading && <p className="content-message">Yuklanmoqda...</p>}

      {!loading && !zayavka && <p className="content-message">Zayavka topilmadi</p>}

      {!loading && zayavka && (
        <div className="zayavka-detail">
          {documentSections.map((section) => {
            const list = documents[section.key] || []
            return (
              <div key={section.key} className="zayavka-detail__section">
                <div className="zayavka-form__section-header">
                  <h2>{section.label}</h2>
                  <label className="file-upload-button">
                    {uploadingType === section.key ? 'Yuklanmoqda...' : "Fayl qo'shish"}
                    <input
                      type="file"
                      multiple
                      accept={section.acceptAll ? undefined : section.accept}
                      disabled={uploadingType === section.key || Boolean(deletingPath)}
                      onChange={(event) => void handleUpload(section.key, event)}
                    />
                  </label>
                </div>
                {list.length === 0 && <p className="content-message">Fayl yuklanmagan</p>}
                {list.length > 0 && (
                  <div className="zayavka-files-grid">
                    {list.map((path, index) => {
                      const kind = getFileKind(path)
                      const url = signedUrls[path]
                      const showAsCard = kind !== 'image' || brokenThumbs[path] || !url
                      const isDeleting = deletingPath === path
                      return (
                        <div key={path} className="zayavka-file-card-wrap">
                          <button
                            type="button"
                            className="zayavka-file-card"
                            onClick={() => url && setPreviewFile({ path, kind, url })}
                            disabled={!url || isDeleting}
                          >
                            {showAsCard ? (
                              <div className="ram-file-preview ram-file-preview--pdf zayavka-file-card__pdf">
                                <span>
                                  {kind === 'pdf'
                                    ? 'PDF'
                                    : kind === 'image'
                                      ? 'IMG'
                                      : getFileExtensionLabel(path)}
                                </span>
                                <small>{path.split('/').pop()}</small>
                              </div>
                            ) : (
                              <img
                                src={url}
                                alt={`Fayl ${index + 1}`}
                                className="zayavka-file-card__thumb"
                                loading="lazy"
                                onError={() =>
                                  setBrokenThumbs((current) => ({ ...current, [path]: true }))
                                }
                              />
                            )}
                          </button>
                          <button
                            type="button"
                            className="zayavka-file-card__delete"
                            aria-label="Faylni o'chirish"
                            disabled={Boolean(deletingPath)}
                            onClick={(event) => {
                              event.stopPropagation()
                              setDeleteTarget({ path, name: path.split('/').pop() })
                            }}
                          >
                            {isDeleting ? '...' : '×'}
                          </button>
                        </div>
                      )
                    })}
                  </div>
                )}
              </div>
            )
          })}
        </div>
      )}

      <Modal
        open={Boolean(previewFile)}
        title={previewFile?.path?.split('/').pop() || 'Fayl'}
        onClose={() => setPreviewFile(null)}
      >
        {previewFile?.kind === 'pdf' ? (
          <iframe
            src={previewFile.url}
            title={previewFile.path}
            className="zayavka-preview-modal__frame"
          />
        ) : previewFile?.kind === 'image' ? (
          <img
            src={previewFile.url}
            alt={previewFile.path}
            className="zayavka-preview-modal__image"
          />
        ) : (
          <div className="zayavka-preview-modal__download">
            <p>{previewFile?.path?.split('/').pop()}</p>
            <a href={previewFile?.url} download className="primary-button">
              Yuklab olish
            </a>
          </div>
        )}
      </Modal>

      <ConfirmDialog
        open={Boolean(deleteTarget)}
        title="Faylni o'chirish"
        description={
          deleteTarget
            ? `"${deleteTarget.name}" faylini o'chirishni tasdiqlaysizmi?`
            : ''
        }
        confirmLabel="O'chirish"
        danger
        loading={Boolean(deletingPath)}
        onConfirm={() => void handleDeleteConfirm()}
        onCancel={() => {
          if (!deletingPath) setDeleteTarget(null)
        }}
      />
    </section>
  )
}

export default ZayavkaDocumentsPage
