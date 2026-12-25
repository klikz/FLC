import { Banner, Button, Card, Checklist, DescList } from './primitives'

/**
 * Yaratish sahifalari uchun o'ng sticky panel: sig'im (children), ogohlantirishlar,
 * xulosa, tekshiruv ro'yxati va asosiy tugma.
 */
function CreateSidePanel({
  title,
  children,
  warnings = [],
  summary = [],
  checklist = [],
  submitLabel,
  submittingLabel = 'Saqlanmoqda...',
  submitting = false,
  submitDisabled = false,
  submitVariant = 'primary',
  onSubmit,
  footer,
}) {
  const doneCount = checklist.filter((item) => item.done).length
  return (
    <Card title={title} accent>
      {children}
      {warnings
        .filter((item) => item.show)
        .map((item) => (
          <Banner key={item.text} tone={item.tone || 'warn'}>
            {item.text}
          </Banner>
        ))}
      {summary.length > 0 && <DescList items={summary} />}
      {checklist.length > 0 && (
        <div className="ui-stack">
          <span className="ui-section-label">
            Tayyorlik · {doneCount}/{checklist.length}
          </span>
          <Checklist items={checklist} />
        </div>
      )}
      <div className="ui-side-submit">
        <Button
          type={onSubmit ? 'button' : 'submit'}
          variant={submitVariant}
          size="lg"
          block
          disabled={submitting || submitDisabled}
          onClick={onSubmit}
        >
          {submitting ? submittingLabel : submitLabel}
        </Button>
      </div>
      {footer}
    </Card>
  )
}

export default CreateSidePanel
