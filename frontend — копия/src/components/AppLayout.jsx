import { Outlet } from 'react-router-dom'
import LongTextAssist from './LongTextAssist'
import Navbar from './Navbar'

function AppLayout() {
  return (
    <div className="app-shell">
      <Navbar />
      <main className="app-content">
        <Outlet />
      </main>
      <LongTextAssist />
    </div>
  )
}

export default AppLayout
