import './App.css'
import { Navigate, NavLink, Route, Routes } from 'react-router-dom'
import AdminPage from './AdminPage.jsx'
import SupportDeskPage from './SupportDeskPage.jsx'

function App() {
  return (
    <div>
      <div className="app" style={{ paddingBottom: 0 }}>
        <div className="panel" style={{ marginBottom: 16 }}>
          <div className="navBar">
            <div className="navLeft">
              <NavLink className={({ isActive }) => `navLink ${isActive ? 'active' : ''}`} to="/">
                Support Desk
              </NavLink>
              <NavLink className={({ isActive }) => `navLink ${isActive ? 'active' : ''}`} to="/admin">
                Admin
              </NavLink>
            </div>
          </div>
        </div>
      </div>

      <Routes>
        <Route path="/" element={<SupportDeskPage />} />
        <Route path="/admin" element={<AdminPage />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </div>
  )
}

export default App
