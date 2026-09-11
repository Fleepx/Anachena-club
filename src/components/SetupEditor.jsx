import { useMemo, useState } from 'react'
import { useInventory } from '../store/store.jsx'
import { CATEGORIES } from '../data/items.js'
import { COURSES, DISH_CATEGORIES } from '../data/setups.js'
import { totalYield } from '../lib/inventory.js'
import Select from './Select.jsx'
import Segmented from './Segmented.jsx'
import NumberField, { toNumber } from './NumberField.jsx'
import YieldInput from './YieldInput.jsx'

const MODOS = [
  { value: 'guest', label: 'Por persona' },
  { value: 'fixed', label: 'Fija' }
]

const round = (n) => Math.ceil(n - 0.000001)

const LABEL = Object.fromEntries(
  [...CATEGORIES.asset, ...CATEGORIES.consumable].map((c) => [c.id, c.label])
)

export default function SetupEditor() {
  const {
    dishes,
    items,
    itemById,
    events,
    setupPatch,
    setupLine,
    itemPatch,
    createSetup,
    deleteSetup
  } = useInventory()

  const [course, setCourse] = useState('fondo')
  const delCurso = dishes.filter((d) => d.course === course)
  const [dishId, setDishId] = useState(delCurso[0]?.id)
  const [simGuests, setSimGuests] = useState(200)
  const [adding, setAdding] = useState(false)
  const [newName, setNewName] = useState('')
  const [basedOn, setBasedOn] = useState('')

  const dish = delCurso.find((d) => d.id === dishId) ?? delCurso[0]
  const meta = COURSES.find((c) => c.id === course)
  const usedBy = events.filter((e) => (e.dishIds ?? []).includes(dish?.id)).length

  const rows = useMemo(() => {
    if (!dish) return []
    return dish.lines
      .map((l) => {
        const item = itemById[l.itemId]
        if (!item) return null
        const total = l.perGuest != null ? round(l.perGuest * simGuests) : l.qty
        const rate = totalYield(item)
        return { line: l, item, total, gross: rate < 1 ? round(total / rate) : total, rate }
      })
      .filter(Boolean)
      .sort((a, b) => a.item.name.localeCompare(b.item.name))
  }, [dish, itemById, simGuests])

  const insumos = items.filter((i) => i.type === 'consumable' && DISH_CATEGORIES.includes(i.category))
  const sinUsar = insumos.filter((i) => !dish?.lines.some((l) => l.itemId === i.id))

  const elegirCurso = (c) => {
    setCourse(c)
    setDishId(dishes.find((d) => d.course === c)?.id)
    setAdding(false)
  }

  const crear = () => {
    const id = 'dish-' + Date.now()
    createSetup({ id, name: newName, course, basedOn: basedOn || undefined })
    setDishId(id)
    setNewName('')
    setBasedOn('')
    setAdding(false)
  }

  return (
    <>
      <section className="page-head">
        <div className="section-head">
          <h2>Platos</h2>
          <p>
            Las opciones que el club le ofrece al cliente. Cada evento elige sus platos, y de acá
            sale cuánto hay que comprar.
          </p>
        </div>
        <div className="page-actions">
          {!adding && (
            <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
              Nuevo plato
            </button>
          )}
        </div>
      </section>

      <div className="course-tabs">
        <Segmented
          label="Tiempo"
          value={course}
          onChange={elegirCurso}
          options={COURSES.map((c) => ({
            value: c.id,
            label: c.label + ' ' + dishes.filter((d) => d.course === c.id).length
          }))}
        />
      </div>
      <p className="kind-hint">{meta.hint}</p>

      {adding && (
        <div className="add-panel">
          <div className="form-panel">
            <div className="form-head">
              <div>
                <h3>Nuevo plato de {meta.label.toLowerCase()}</h3>
                <p>Se puede partir de cero o copiar los insumos de otro plato.</p>
              </div>
            </div>
            <div className="form-grid">
              <label className="field">
                <span className="field-label">Nombre</span>
                <input
                  className="input"
                  type="text"
                  value={newName}
                  placeholder="Ej: Crema de zapallo"
                  onChange={(e) => setNewName(e.target.value)}
                />
              </label>
              <div className="field">
                <span className="field-label">Copiar insumos de</span>
                <Select
                  label="Copiar insumos de"
                  value={basedOn}
                  onChange={setBasedOn}
                  options={[
                    { value: '', label: 'Ninguno, empezar vacío' },
                    ...dishes.map((d) => ({
                      value: d.id,
                      label: d.name,
                      hint: COURSES.find((c) => c.id === d.course)?.label
                    }))
                  ]}
                />
              </div>
            </div>
            <div className="form-foot">
              <div className="form-total">
                <span>Tiempo</span>
                <strong>{meta.label}</strong>
              </div>
              <div className="form-actions">
                <button type="button" className="btn btn-ghost" onClick={() => setAdding(false)}>
                  Cancelar
                </button>
                <button
                  type="button"
                  className="btn btn-primary"
                  disabled={!newName.trim()}
                  onClick={crear}
                >
                  Crear plato
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {delCurso.length === 0 ? (
        <div className="ev-empty">
          <strong>No hay platos de {meta.label.toLowerCase()}</strong>
          <p>Creá el primero con el botón de arriba.</p>
        </div>
      ) : (
        <>
          <div className="chips dish-list" role="group" aria-label={'Platos de ' + meta.label}>
            {delCurso.map((d) => (
              <button
                key={d.id}
                type="button"
                className={d.id === dish?.id ? 'chip chip-active' : 'chip'}
                aria-pressed={d.id === dish?.id}
                onClick={() => setDishId(d.id)}
              >
                {d.name}
              </button>
            ))}
          </div>

          {dish && (
            <>
              <section className="stats dish-stats">
                <div className="stat">
                  <strong className="stat-value">{dish.lines.length}</strong>
                  <span className="stat-label">Insumos en el plato</span>
                </div>
                <div className="stat">
                  <strong className="stat-value">{usedBy}</strong>
                  <span className="stat-label">{usedBy === 1 ? 'Evento lo eligió' : 'Eventos lo eligieron'}</span>
                </div>
              </section>

              <div className="setup-bar">
                <label className="field setup-name">
                  <span className="field-label">Nombre</span>
                  <input
                    className="input"
                    type="text"
                    value={dish.name}
                    onChange={(e) => setupPatch(dish.id, { name: e.target.value })}
                  />
                </label>

                <div className="field setup-course">
                  <span className="field-label">Tiempo</span>
                  <Select
                    label="Tiempo"
                    value={dish.course}
                    onChange={(c) => {
                      setupPatch(dish.id, { course: c })
                      setCourse(c)
                    }}
                    options={COURSES.map((c) => ({ value: c.id, label: c.label }))}
                  />
                </div>

                <div className="setup-sim">
                  <NumberField
                    label="Simular para"
                    value={String(simGuests)}
                    onChange={(v) => setSimGuests(Math.max(1, Math.floor(toNumber(v))))}
                    unit="personas"
                    stepper
                  />
                </div>

                {usedBy === 0 && (
                  <button
                    type="button"
                    className="link-btn danger"
                    onClick={() => {
                      deleteSetup(dish.id)
                      setDishId(delCurso.find((d) => d.id !== dish.id)?.id)
                    }}
                  >
                    Borrar plato
                  </button>
                )}
              </div>

              {rows.length === 0 ? (
                <div className="ev-empty">
                  <strong>Este plato todavía no tiene insumos</strong>
                  <p>Agregá los ingredientes con su cantidad por persona.</p>
                </div>
              ) : (
                <LineTable
                  title="Insumos del plato"
                  rows={rows}
                  simGuests={simGuests}
                  setupId={dish.id}
                  setupLine={setupLine}
                  itemPatch={itemPatch}
                />
              )}

              <div className="setup-add field">
                <span className="field-label">Agregar ingrediente al plato</span>
                <span className="field-hint">
                  Solo ingredientes de la preparación: carnes, verduras, abarrotes y lácteos.
                  Bebidas y desechables se estiman aparte.
                </span>
                {sinUsar.length === 0 ? (
                  <p className="block-empty">Ya están todos los ingredientes.</p>
                ) : (
                  <Select
                    label="Agregar insumo al plato"
                    value=""
                    placeholder="Elegí un insumo"
                    onChange={(v) => v && setupLine(dish.id, v, { perGuest: 0.1 })}
                    options={sinUsar.map((i) => ({
                      value: i.id,
                      label: i.name,
                      hint: LABEL[i.category] + ' · ' + i.unit
                    }))}
                  />
                )}
              </div>
            </>
          )}
        </>
      )}
    </>
  )
}

function LineTable({ title, rows, simGuests, setupId, setupLine, itemPatch }) {
  return (
    <div className="purchase-block">
      <h3 className="block-title">{title}</h3>
      <div className="table-wrap">
        <table className="table table-compact">
          <thead>
            <tr>
              <th>Insumo</th>
              <th className="num">Cantidad</th>
              <th>Modo</th>
              <th className="num">Receta p/ {simGuests}</th>
              <th
                className="num th-help"
                title="Lo que se pierde al limpiar, pelar o deshuesar, antes de cocinar. Un lomo rinde 75%: de 1 kg comprado quedan 750 g limpios. Es del insumo: cambia en todos los platos que lo usan."
              >
                Limpieza
              </th>
              <th
                className="num th-help"
                title="Lo que pasa en el fuego. La carne pierde agua y grasa: un bife queda en 84%, una pechuga en 75%. El arroz gana peso: 1 kg crudo rinde 2,8 kg, o sea 280%. Lo que no se cocina va en 100%. Es del insumo: cambia en todos los platos que lo usan."
              >
                Cocción
              </th>
              <th
                className="num th-help"
                title="Cuánto hay que comprar para que llegue al plato lo que pide la receta. Un lomo se compra con grasa y cordón: rinde 75%, así que para 50 kg de receta hay que comprar 67."
              >
                Comprar
              </th>
              <th />
            </tr>
          </thead>
          <tbody>
            {rows.map(({ line, item, total, gross, rate }) => {
              const porPersona = line.perGuest != null
              return (
                <tr key={item.id}>
                  <td>
                    <span className="cell-name">{item.name}</span>
                    <span className="cell-unit">
                      {item.unit}
                      {porPersona && ' por persona'}
                    </span>
                  </td>
                  <td className="num">
                    <input
                      className="qty-input"
                      type="number"
                      min="0"
                      step={porPersona ? '0.01' : '1'}
                      aria-label={'Cantidad de ' + item.name}
                      value={porPersona ? line.perGuest : line.qty}
                      onChange={(e) => {
                        const v = Math.max(0, Number(e.target.value) || 0)
                        setupLine(setupId, item.id, porPersona ? { perGuest: v } : { qty: Math.floor(v) })
                      }}
                    />
                  </td>
                  <td>
                    <Segmented
                      size="sm"
                      label={'Modo de ' + item.name}
                      options={MODOS}
                      value={porPersona ? 'guest' : 'fixed'}
                      onChange={(v) =>
                        setupLine(
                          setupId,
                          item.id,
                          v === 'guest'
                            ? { perGuest: line.qty != null ? line.qty / simGuests : 0.1 }
                            : { qty: total }
                        )
                      }
                    />
                  </td>
                  <td className="num">
                    <span className="qty">{total}</span>
                    <span className="unit">{item.unit}</span>
                  </td>
                  <td className="num">
                    <YieldInput
                      label={'Limpieza de ' + item.name}
                      value={item.yieldRate}
                      onChange={(v) => itemPatch(item.id, { yieldRate: v })}
                    />
                  </td>
                  <td className="num">
                    <YieldInput
                      label={'Cocción de ' + item.name}
                      value={item.cookingYield}
                      max={400}
                      onChange={(v) => itemPatch(item.id, { cookingYield: v })}
                    />
                  </td>
                  <td className="num">
                    <span className={rate < 1 ? 'qty qty-gross' : 'qty muted'}>{gross}</span>
                    <span className="unit">rinde {Math.round(rate * 100)}%</span>
                  </td>
                  <td className="num">
                    <button
                      type="button"
                      className="link-btn danger"
                      onClick={() => setupLine(setupId, item.id, null)}
                    >
                      Quitar
                    </button>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}
