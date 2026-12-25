import { Button, Dialog } from '../ui'

function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel = 'Tasdiqlash',
  cancelLabel = 'Bekor qilish',
  loading = false,
  danger = false,
  onConfirm,
  onCancel,
}) {
  return (
    <Dialog
      open={open}
      title={title}
      tone={danger ? 'danger' : undefined}
      busy={loading}
      onClose={onCancel}
      actions={
        <>
          {cancelLabel ? (
            <Button variant="ghost" onClick={onCancel} disabled={loading}>
              {cancelLabel}
            </Button>
          ) : null}
          <Button variant={danger ? 'danger' : 'primary'} onClick={onConfirm} disabled={loading}>
            {loading ? 'Kutilmoqda...' : confirmLabel}
          </Button>
        </>
      }
    >
      {description && <p className="ui-dialog__text">{description}</p>}
    </Dialog>
  )
}

export default ConfirmDialog
