import { useState } from 'react'
import { InventoryProvider, useInventory } from './store/store.jsx'
import { realToday } from './lib/inventory.js'
import SyncPanel from './components/SyncPanel.jsx'
import Dashboard from './components/Dashboard.jsx'
import MonthlyPlan from './components/MonthlyPlan.jsx'
import InventoryView from './components/InventoryView.jsx'
import BreakageView from './components/BreakageView.jsx'
import SetupEditor from './components/SetupEditor.jsx'
import FinanceView from './components/FinanceView.jsx'
import Segmented from './components/Segmented.jsx'
import DatePicker from './components/DatePicker.jsx'

const TABS = [
  { id: 'summary', label: 'Resumen' },
  { id: 'month', label: 'Mes', admin: true },
  { id: 'food', label: 'Insumos de comida' },
  { id: 'assets', label: 'Menaje e inmueble' },
  { id: 'setups', label: 'Platos', admin: true },
  { id: 'finance', label: 'Balance', admin: true },
  { id: 'breakage', label: 'Roturas', admin: true }
]

const PERFILES = [
  { value: 'admin', label: 'Admin' },
  { value: 'staff', label: 'Personal' }
]

function DateControl() {
  const { today, simulatedDate, setDate, role, setRole, deviceRole } = useInventory()

  if (deviceRole !== 'admin') return <span className="profile-chip">Personal</span>

  return (
    <div className="date-control">
      <Segmented options={PERFILES} value={role} onChange={setRole} label="Perfil" size="sm" />
      <DatePicker value={today} onChange={setDate} label="Día del sistema" size="sm" />
      {simulatedDate && simulatedDate !== realToday() && (
        <button type="button" className="link-btn" onClick={() => setDate(null)}>
          Volver a hoy
        </button>
      )}
    </div>
  )
}

function Bienvenida() {
  return (
    <div className="welcome">
      <div className="welcome-box">
        <img
          className="welcome-logo"
          src={import.meta.env.BASE_URL + 'brand/wordmark-negro.png'}
          alt="Anachena"
        />
        <SyncPanel />
      </div>
    </div>
  )
}

function Shell() {
  const [tab, setTab] = useState('summary')
  const { isAdmin, syncOn, syncError, syncing, refresh, pendiente } = useInventory()

  const visibles = TABS.filter((t) => !t.admin || isAdmin)
  const activa = visibles.some((t) => t.id === tab) ? tab : 'summary'

  if (!syncOn) return <Bienvenida />

  return (
    <div className="app">
      <header className="topbar">
          <div className="topbar-inner">
            <div className="brand">
              <img className="brand-mark" src={import.meta.env.BASE_URL + 'brand/isotipo.png'} alt="" />
              <div className="brand-text">
                <h1>
                  <img className="brand-word" src={import.meta.env.BASE_URL + 'brand/wordmark-negro.png'} alt="Anachena" />
                </h1>
                <p>Salón de eventos · Inventario</p>
              </div>
            </div>
            <DateControl />
            <button
              type="button"
              className={pendiente ? 'sync-chip sync-chip-off' : 'sync-chip'}
              disabled={syncing}
              onClick={() => refresh()}
            >
              {syncing ? 'Subiendo...' : pendiente ? 'Sin subir' : 'Actualizar'}
            </button>
          </div>
          <nav className="tabs">
            {visibles.map((t) => (
              <button
                key={t.id}
                type="button"
                className={activa === t.id ? 'tab tab-active' : 'tab'}
                aria-current={activa === t.id ? 'page' : undefined}
                onClick={() => setTab(t.id)}
              >
                {t.label}
              </button>
            ))}
          </nav>
        </header>

        {syncError && <p className="sync-warn">{syncError}</p>}

        <main className="content" key={activa}>
          {activa === 'summary' && <Dashboard onGoTo={setTab} />}
          {activa === 'month' && <MonthlyPlan />}
          {activa === 'food' && (
            <InventoryView
              type="consumable"
              title="Insumos de comida"
              subtitle="Se gastan en el evento y no vuelven. Lo que importa es reponer a tiempo."
            />
          )}
          {activa === 'assets' && (
            <InventoryView
              type="asset"
              title="Menaje e inmueble"
              subtitle="Sale al evento y vuelve. Lo que importa es cuánto se rompe."
            />
          )}
          {activa === 'setups' && <SetupEditor />}
          {activa === 'finance' && <FinanceView />}
          {activa === 'breakage' && <BreakageView />}
        </main>
    </div>
  )
}

export default function App() {
  return (
    <InventoryProvider>
      <Shell />
    </InventoryProvider>
  )
}
