import React, { useState } from 'react'
import { Outlet } from 'react-router-dom'
import AppHeader from './AppHeader'

function AppLayout({ user, token, onLogout, onUpdateUser }) {
  const [sidebarOpen, setSidebarOpen] = useState(false)

  return (
    <div className="app-layout">
      <AppHeader 
        sidebarOpen={sidebarOpen} 
        setSidebarOpen={setSidebarOpen}
        user={user}
        onLogout={onLogout}
      />
      
      <main className="app-main">
        <div className="container-fluid">
          <div className="row">
            <div className="col-12">
              <Outlet />
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}

export default AppLayout
