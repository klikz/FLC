import { useEffect, useMemo, useState } from 'react'
import { Card } from './primitives'

function extensionOf(name) {
  const dot = String(name).lastIndexOf('.')
  return dot < 0 ? 'FILE' : String(name).slice(dot + 1).toUpperCase() || 'FILE'
}

/**
 * Fayl tanlash / sudrab tashlash zonasi (yuborishdan oldingi lokal fayllar uchun).
 * files: File[]; onAdd(File[]); onRemove(index).
 */
function FileDropZone({ title, icon, required, accept, hint = 'Tanlang yoki shu yerga tashlang', files, onAdd, onRemove }) {
  const [dragOver, setDragOver] = useState(false)
  const previews = useMemo(
    () =>
      files.map((file) => ({
        file,
        url: file.type?.startsWith('image/') ? URL.createObjectURL(file) : null,
      })),
    [files],
  )

  useEffect(
    () => () => {
      previews.forEach((item) => item.url && URL.revokeObjectURL(item.url))
    },
    [previews],
  )

  return (
    <Card
      title={
        <>
          {title}
          {required && <em className="ui-req">*</em>}
        </>
      }
      icon={icon}
      count={files.length}
      className={dragOver ? 'is-dragover' : undefined}
      onDragOver={(event) => {
        event.preventDefault()
        setDragOver(true)
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(event) => {
        event.preventDefault()
        setDragOver(false)
        onAdd(Array.from(event.dataTransfer.files || []))
      }}
    >
      <label className={`ui-drop${dragOver ? ' is-dragover' : ''}`}>
        <span className="ui-drop__icon" aria-hidden="true">
          ⬆
        </span>
        <span>{hint}</span>
        <input
          type="file"
          multiple
          hidden
          accept={accept}
          onChange={(event) => {
            onAdd(Array.from(event.target.files || []))
            event.target.value = ''
          }}
        />
      </label>
      {previews.length > 0 && (
        <div className="ui-files">
          {previews.map((item, index) => (
            <div key={`${item.file.name}-${index}`} className="ui-file" title={item.file.name}>
              <span className="ui-file__thumb">
                {item.url ? <img src={item.url} alt={item.file.name} /> : extensionOf(item.file.name)}
              </span>
              <span className="ui-file__name">{item.file.name}</span>
              <button
                type="button"
                className="ui-file__remove"
                onClick={() => onRemove(index)}
                aria-label={`${item.file.name} ni olib tashlash`}
              >
                ×
              </button>
            </div>
          ))}
        </div>
      )}
    </Card>
  )
}

export default FileDropZone
