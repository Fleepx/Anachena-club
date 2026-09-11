import { useState } from 'react'
import { CATEGORIES } from '../data/items.js'
import { warehouses, WAREHOUSE_BY_CATEGORY } from '../data/warehouses.js'
import { useInventory } from '../store/store.jsx'
import { clp, hasPrice, priceOf } from '../lib/inventory.js'
import Select from './Select.jsx'
import Segmented from './Segmented.jsx'
import NumberField, { toNumber } from './NumberField.jsx'
import { fmtQty } from './RestockRow.jsx'

const MODOS = [
  { value: 'restock', label: 'Sumar a uno existente' },
  { value: 'new', label: 'Item nuevo' }
]

export default function AddItemForm({ type, onDone }) {
  const { items, addStock, createItem, canSeeMoney } = useInventory()
  const [mode, setMode] = useState('restock')

  const pool = items.filter((i) => i.type === type)
  const categories = CATEGORIES[type]
  const isFood = type === 'consumable'

  const [itemId, setItemId] = useState(pool[0]?.id ?? '')
  const [qty, setQty] = useState('')
  const [unitCost, setUnitCost] = useState('')
  const [note, setNote] = useState('')

  const [name, setName] = useState('')
  const [category, setCategory] = useState(categories[0].id)
  const [unit, setUnit] = useState(isFood ? 'kg' : 'unidad')
  const [minStock, setMinStock] = useState('')
  const [detail, setDetail] = useState('')
  const [warehouse, setWarehouse] = useState('')

  const n = (v) => Math.max(0, toNumber(v))
  const selected = pool.find((i) => i.id === itemId)

  const validRestock = selected && n(qty) > 0
  const validNew = name.trim().length > 0 && n(qty) >= 0

  const submit = () => {
    if (mode === 'restock') {
      if (!validRestock) return
      addStock({ itemId, qty: n(qty), unitCost: n(unitCost), note })
    } else {
      if (!validNew) return
      createItem({
        name,
        type,
        category,
        unit,
        qty: n(qty),
        unitCost: n(unitCost),
        minStock: n(minStock),
        warehouse: warehouse || WAREHOUSE_BY_CATEGORY[category],
        detail
      })
    }
    onDone?.()
  }

  const totalCost = n(qty) * (n(unitCost) || priceOf(selected))

  return (
    <div className="form-panel">
      <div className="form-head">
        <div>
          <h3>Añadir al inventario</h3>
          <p>Registrá una compra o dá de alta algo que no estaba en el catálogo.</p>
        </div>
      </div>

      <div className="form-mode">
        <Segmented options={MODOS} value={mode} onChange={setMode} label="Qué querés hacer" />
      </div>

      <div className="form-grid">
        {mode === 'restock' ? (
          <>
            <div className="field wide">
              <span className="field-label">Item</span>
              <Select
                label="Item"
                value={itemId}
                onChange={setItemId}
                options={pool.map((i) => ({
                  value: i.id,
                  label: i.name,
                  hint: 'hay ' + fmtQty(i.stockOnHand) + ' ' + i.unit
                }))}
              />
            </div>
            <NumberField
              label="Cantidad"
              value={qty}
              onChange={setQty}
              unit={selected?.unit}
              decimals={isFood}
              stepper
              placeholder="0"
            />
            {canSeeMoney && (
              <NumberField
                label="Precio unitario"
                value={unitCost}
                onChange={setUnitCost}
                prefix="$"
                placeholder={hasPrice(selected) ? selected.unitCost.toLocaleString('es-CL') : '0'}
                hint="Opcional"
              />
            )}
            <label className="field wide">
              <span className="field-label">Nota</span>
              <input
                className="input"
                type="text"
                value={note}
                placeholder="Proveedor, N° de factura (opcional)"
                onChange={(e) => setNote(e.target.value)}
              />
            </label>
          </>
        ) : (
          <>
            <label className="field wide">
              <span className="field-label">Nombre</span>
              <input
                className="input"
                type="text"
                value={name}
                placeholder={isFood ? 'Ej: Pimienta molida' : 'Ej: Copa de cóctel'}
                onChange={(e) => setName(e.target.value)}
              />
            </label>
            <div className="field">
              <span className="field-label">Categoría</span>
              <Select
                label="Categoría"
                value={category}
                onChange={setCategory}
                options={categories.map((c) => ({ value: c.id, label: c.label }))}
              />
            </div>
            <label className="field">
              <span className="field-label">Unidad</span>
              <input
                className="input"
                type="text"
                value={unit}
                placeholder="unidad, kg, litro"
                onChange={(e) => setUnit(e.target.value)}
              />
            </label>
            <NumberField
              label="Cantidad inicial"
              value={qty}
              onChange={setQty}
              unit={unit}
              decimals={isFood}
              stepper
              placeholder="0"
            />
            {canSeeMoney && (
              <NumberField
                label="Precio unitario"
                value={unitCost}
                onChange={setUnitCost}
                prefix="$"
                placeholder="0"
              />
            )}
            {isFood && (
              <NumberField
                label="Stock mínimo"
                value={minStock}
                onChange={setMinStock}
                unit={unit}
                decimals
                placeholder="0"
              />
            )}
            <div className="field">
              <span className="field-label">Bodega</span>
              <Select
                label="Bodega"
                value={warehouse}
                onChange={setWarehouse}
                options={[
                  { value: '', label: 'Según la categoría' },
                  ...warehouses.map((w) => ({ value: w.id, label: w.name, hint: w.subtitle }))
                ]}
              />
            </div>
            <label className="field">
              <span className="field-label">Sector</span>
              <input
                className="input"
                type="text"
                value={detail}
                placeholder={isFood ? 'Cámara de frío' : 'Estante 3'}
                onChange={(e) => setDetail(e.target.value)}
              />
            </label>
          </>
        )}
      </div>

      <div className="form-foot">
        <div className="form-total">
          <span>{mode === 'restock' ? 'Entra al inventario' : 'Alta de item'}</span>
          {canSeeMoney && <strong>{totalCost > 0 ? clp(totalCost) : '—'}</strong>}
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={() => onDone?.()}>
            Cancelar
          </button>
          <button
            type="button"
            className="btn btn-primary"
            disabled={mode === 'restock' ? !validRestock : !validNew}
            onClick={submit}
          >
            {mode === 'restock' ? 'Sumar al stock' : 'Crear item'}
          </button>
        </div>
      </div>
    </div>
  )
}
