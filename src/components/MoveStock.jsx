import { useState } from 'react'
import { useInventory } from '../store/store.jsx'
import { warehouses } from '../data/warehouses.js'
import Select from './Select.jsx'
import NumberField, { toNumber } from './NumberField.jsx'

const enBodega = (item, id) =>
  item.stock ? item.stock[id] ?? 0 : item.warehouse === id ? item.stockOnHand : 0

export default function MoveStock({ item, destinos, onDone }) {
  const { moveStock } = useInventory()

  const conStock = destinos.filter((w) => enBodega(item, w.id) > 0)
  const [from, setFrom] = useState(conStock[0]?.id ?? destinos[0].id)
  const [to, setTo] = useState(destinos.find((w) => w.id !== (conStock[0]?.id ?? destinos[0].id))?.id)
  const [qty, setQty] = useState('')

  const disponible = enBodega(item, from)
  const cantidad = Math.min(Math.max(Math.floor(toNumber(qty)), 0), disponible)

  const mover = () => {
    if (cantidad <= 0 || from === to) return
    moveStock({ itemId: item.id, from, to, qty: cantidad })
    onDone?.()
  }

  return (
    <div className="form-panel">
      <div className="form-head">
        <div>
          <h3>Mover {item.name}</h3>
          <p>
            {destinos
              .map((w) => w.name + ': ' + enBodega(item, w.id))
              .join(' · ')}
          </p>
        </div>
      </div>

      <div className="form-grid">
        <div className="field">
          <span className="field-label">Desde</span>
          <Select
            label="Desde"
            value={from}
            options={destinos.map((w) => ({ value: w.id, label: w.name + ' (' + enBodega(item, w.id) + ')' }))}
            onChange={(v) => {
              setFrom(v)
              if (v === to) setTo(destinos.find((w) => w.id !== v)?.id)
            }}
          />
        </div>

        <div className="field">
          <span className="field-label">Hacia</span>
          <Select
            label="Hacia"
            value={to}
            options={destinos.filter((w) => w.id !== from).map((w) => ({ value: w.id, label: w.name }))}
            onChange={setTo}
          />
        </div>

        <div className="field">
          <NumberField label="Cantidad" value={qty} onChange={setQty} placeholder="0" stepper />
          {toNumber(qty) > disponible && (
            <span className="field-warn">
              En {warehouses.find((w) => w.id === from)?.name} hay {disponible}.
            </span>
          )}
        </div>
      </div>

      <div className="form-foot">
        <div className="form-total">
          <span>{cantidad > 0 ? 'Se mueven ' + cantidad : 'Sin mover'}</span>
        </div>
        <div className="form-actions">
          <button className="btn btn-ghost" onClick={() => onDone?.()}>
            Cancelar
          </button>
          <button className="btn btn-primary" disabled={cantidad <= 0} onClick={mover}>
            Mover
          </button>
        </div>
      </div>
    </div>
  )
}
