import { useState } from 'react'
import { useInventory } from '../store/store.jsx'
import { checkAccess } from '../lib/gitstore.js'
import Segmented from './Segmented.jsx'

const ROLES = [
  { value: 'staff', label: 'Personal', hint: 'Ve el inventario, los eventos y las plantillas. No ve montos ni edita.' },
  { value: 'admin', label: 'Administración', hint: 'Maneja todo: precios, cotizaciones y balance.' }
]

export default function SyncPanel({ onDone }) {
  const { connect } = useInventory()
  const [owner, setOwner] = useState('Fleepx')
  const [repo, setRepo] = useState('Anachena-datos')
  const [token, setToken] = useState('')
  const [role, setRole] = useState('staff')
  const [probando, setProbando] = useState(false)
  const [error, setError] = useState(null)

  const conectar = async () => {
    setProbando(true)
    setError(null)
    const cfg = { owner: owner.trim(), repo: repo.trim(), token: token.trim(), role }
    try {
      await checkAccess(cfg)
      connect(cfg)
      onDone?.()
    } catch (e) {
      setError(e.message)
    } finally {
      setProbando(false)
    }
  }

  return (
    <div className="form-panel">
      <div className="form-head">
        <div>
          <h3>Conectar este equipo</h3>
        </div>
      </div>

      <div className="form-grid">
        <label className="field">
          <span className="field-label">Cuenta</span>
          <input className="input" type="text" value={owner} onChange={(e) => setOwner(e.target.value)} />
        </label>
        <label className="field">
          <span className="field-label">Repositorio de datos</span>
          <input className="input" type="text" value={repo} onChange={(e) => setRepo(e.target.value)} />
        </label>
        <label className="field wide">
          <span className="field-label">Token de acceso</span>
          <input
            className="input"
            type="password"
            value={token}
            placeholder="Pegá acá el token"
            onChange={(e) => setToken(e.target.value)}
          />
        </label>
        <div className="wide field">
          <span className="field-label">Este equipo es de</span>
          <Segmented options={ROLES} value={role} onChange={setRole} />
          <span className="field-hint">{ROLES.find((r) => r.value === role).hint}</span>
        </div>
      </div>

      {error && <p className="error-line">{error}</p>}

      <div className="form-foot">
        <span className="report-hint">
          El token y el perfil quedan guardados solo en este equipo.
        </span>
        <div className="form-actions">
          <button
            className="btn btn-primary"
            disabled={probando || !token.trim()}
            onClick={conectar}
          >
            {probando ? 'Probando...' : 'Conectar'}
          </button>
        </div>
      </div>
    </div>
  )
}
