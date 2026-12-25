import { Outlet } from 'react-router-dom'
import LongTextAssist from './LongTextAssist'
import Navbar from './Navbar'

function AppLayout() {
  return (
    <div className="ui-shell">
      <Navbar />
      <main className="ui-shell__main">
        <Outlet />
      </main>
      <LongTextAssist />
    </div>
  )
}

export default AppLayout
