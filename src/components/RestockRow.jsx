import { useState } from 'react'
import { useInventory } from '../store/store.jsx'
import { clp, hasPrice, priceOf } from '../lib/inventory.js'
import NumberField, { toNumber } from './NumberField.jsx'

export const fmtQty = (n) => Number(n).toLocaleString('es-CL', { maximumFractionDigits: 3 })

export default function RestockRow({ item, colSpan, onDone }) {
  const { addStock, canSeeMoney } = useInventory()
  const [qty, setQty] = useState('')
  const [price, setPrice] = useState('')

  const cantidad = toNumber(qty)
  const precio = toNumber(price)
  const valid = cantidad > 0
  const queda = Math.round((item.stockOnHand + cantidad) * 1000) / 1000
  const costo = cantidad * (precio || priceOf(item))

  const aceptar = () => {
    if (!valid) return
    addStock({ itemId: item.id, qty: cantidad, unitCost: precio, note: '' })
    onDone(cantidad)
  }
  const cancelar = () => onDone(0)

  return (
    <tr className="restock-row">
      <td colSpan={colSpan}>
        <div className="restock">
          <div className="restock-head">
            <strong>Agregar {item.name}</strong>
            <span>
              Hay {fmtQty(item.stockOnHand)} {item.unit}
            </span>
          </div>

          <div className="restock-fields">
            <NumberField
              label="Cantidad"
              value={qty}
              onChange={setQty}
              unit={item.unit}
              decimals={item.type === 'consumable'}
              stepper
              placeholder="0"
              autoFocus
              onEnter={aceptar}
              onEscape={cancelar}
            />
            {canSeeMoney && (
            <NumberField
              label="Precio unitario"
              value={price}
              onChange={setPrice}
              prefix="$"
              placeholder={hasPrice(item) ? item.unitCost.toLocaleString('es-CL') : '0'}
              hint="Opcional. Si lo cambiás, reemplaza al anterior"
              onEnter={aceptar}
              onEscape={cancelar}
            />
            )}
          </div>

          <div className="restock-foot">
            {valid && (
              <span className="restock-sum">
                Quedan {fmtQty(queda)} {item.unit}
                {canSeeMoney && ' · compra de ' + clp(costo)}
              </span>
            )}
            <div className="restock-actions">
              <button type="button" className="btn btn-ghost" onClick={cancelar}>
                Cancelar
              </button>
              <button type="button" className="btn btn-primary" disabled={!valid} onClick={aceptar}>
                Aceptar
              </button>
            </div>
          </div>
        </div>
      </td>
    </tr>
  )
}
