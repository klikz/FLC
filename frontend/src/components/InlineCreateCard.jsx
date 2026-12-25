import { Button, Card, Fields } from '../ui'

/**
 * Sozlamalar sahifalaridagi "yangi yozuv" formasi: maydonlar va tugmalar bitta qatorda.
 * children — <Field> lar.
 */
function InlineCreateCard({ title, onSubmit, onCancel, creating, submitLabel = 'Yaratish', children }) {
  return (
    <Card title={title} icon="＋" accent>
      <form onSubmit={onSubmit}>
        <Fields>
          {children}
          <div className="ui-field ui-field--actions">
            <Button type="submit" variant="primary" disabled={creating}>
              {creating ? 'Saqlanmoqda...' : submitLabel}
            </Button>
            {onCancel && (
              <Button variant="ghost" onClick={onCancel} disabled={creating}>
                Bekor
              </Button>
            )}
          </div>
        </Fields>
      </form>
    </Card>
  )
}

export default InlineCreateCard
