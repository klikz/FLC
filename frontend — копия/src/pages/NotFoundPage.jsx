import { Link } from 'react-router-dom'

function NotFoundPage() {
  return (
    <section className="content-card content-card--fill not-found-page">
      <p className="not-found-page__code">404</p>
      <h1>Sahifa topilmadi</h1>
      <p className="content-message">
        Siz izlayotgan sahifa mavjud emas yoki uni ko&apos;rish uchun ruxsatingiz yo&apos;q.
      </p>
      <Link to="/" className="primary-button">
        Bosh sahifaga qaytish
      </Link>
    </section>
  )
}

export default NotFoundPage
