import { useState } from 'react'
import { Card, Dialog, EmptyState } from '../ui'

function isImagePath(path) {
  return /\.(png|jpe?g|gif|webp|bmp|svg)$/i.test(String(path))
}

function isPdfPath(path) {
  return String(path).toLowerCase().endsWith('.pdf')
}

function fileName(path) {
  return String(path).split('/').pop() || ''
}

function extensionLabel(path) {
  const name = fileName(path)
  const dot = name.lastIndexOf('.')
  return dot < 0 ? 'FILE' : name.slice(dot + 1).toUpperCase()
}

/**
 * Serverga yuklangan fayllar kartasi: ko'rish (dialog), qo'shish, o'chirish.
 * paths: string[]; signedUrls: { [path]: url }; onUpload(File[]); onDelete(path).
 */
function UploadedFilesCard({ title, icon, accept, paths, signedUrls, uploading, deletingPath, onUpload, onDelete, emptyText }) {
  const [preview, setPreview] = useState(null)
  const [broken, setBroken] = useState({})

  return (
    <Card
      title={title}
      icon={icon}
      count={paths.length}
      actions={
        onUpload && (
          <label className={`ui-btn ui-btn--secondary ui-btn--sm${uploading ? ' is-busy' : ''}`}>
            {uploading ? 'Yuklanmoqda...' : "＋ Qo'shish"}
            <input
              type="file"
              multiple
              hidden
              accept={accept}
              disabled={uploading || Boolean(deletingPath)}
              onChange={(event) => {
                const files = Array.from(event.target.files || [])
                event.target.value = ''
                if (files.length > 0) onUpload(files)
              }}
            />
          </label>
        )
      }
    >
      {paths.length === 0 ? (
        <EmptyState>{emptyText || "Fayl yo'q"}</EmptyState>
      ) : (
        <div className="ui-files">
          {paths.map((path) => {
            const url = signedUrls[path]
            const image = isImagePath(path) && !broken[path]
            return (
              <div key={path} className="ui-file" title={fileName(path)}>
                <button
                  type="button"
                  className="ui-file__thumb"
                  disabled={!url || deletingPath === path}
                  onClick={() => url && setPreview({ path, url, image, pdf: isPdfPath(path) })}
                >
                  {image && url ? (
                    <img
                      src={url}
                      alt={fileName(path)}
                      loading="lazy"
                      onError={() => setBroken((current) => ({ ...current, [path]: true }))}
                    />
                  ) : (
                    extensionLabel(path)
                  )}
                </button>
                <span className="ui-file__name">{fileName(path)}</span>
                {onDelete && (
                  <button
                    type="button"
                    className="ui-file__remove"
                    disabled={Boolean(deletingPath)}
                    aria-label="Faylni o'chirish"
                    onClick={() => onDelete(path)}
                  >
                    {deletingPath === path ? '…' : '×'}
                  </button>
                )}
              </div>
            )
          })}
        </div>
      )}

      <Dialog
        open={Boolean(preview)}
        title={preview ? fileName(preview.path) : ''}
        size={preview?.pdf ? 'xl' : 'wide'}
        onClose={() => setPreview(null)}
        actions={
          preview && (
            <a href={preview.url} download className="ui-btn ui-btn--primary">
              Yuklab olish
            </a>
          )
        }
      >
        {preview?.pdf ? (
          <iframe src={preview.url} title={fileName(preview.path)} className="ui-dialog__frame" />
        ) : preview?.image ? (
          <img src={preview.url} alt={fileName(preview.path)} className="ui-dialog__media" />
        ) : (
          <p className="ui-dialog__text">Bu faylni ko&apos;rish uchun yuklab oling.</p>
        )}
      </Dialog>
    </Card>
  )
}

export default UploadedFilesCard
