import { ButtonLink } from '../ui'

function NotFoundPage() {
  return (
    <section className="ui-notfound">
      <p className="ui-notfound__code">404</p>
      <h1 className="ui-page__title">Sahifa topilmadi</h1>
      <p className="ui-muted">Siz izlayotgan sahifa mavjud emas yoki uni ko&apos;rish uchun ruxsatingiz yo&apos;q.</p>
      <ButtonLink to="/" variant="primary">
        Bosh sahifaga qaytish
      </ButtonLink>
    </section>
  )
}

export default NotFoundPage
