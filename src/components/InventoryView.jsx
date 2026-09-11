import { Fragment, useEffect, useMemo, useState } from 'react'
import { CATEGORIES } from '../data/items.js'
import { warehouses, warehouseById } from '../data/warehouses.js'
import { useInventory } from '../store/store.jsx'
import { clp, isPast, monthKey, monthLabel, missingFor, formatDate } from '../lib/inventory.js'
import { monthlyPlan } from '../lib/monthly.js'
import MoveStock from './MoveStock.jsx'
import AddItemForm from './AddItemForm.jsx'
import ImportPanel from './ImportPanel.jsx'
import RestockRow, { fmtQty } from './RestockRow.jsx'
import { Icon } from './icons.jsx'

const enBodega = (item, id) =>
  item.stock ? item.stock[id] ?? 0 : item.warehouse === id ? item.stockOnHand : 0

const estaEn = (item, id) => (item.stock ? (item.stock[id] ?? 0) > 0 : item.warehouse === id)

const FAMILIAS = [
  { titulo: 'Comida', cats: ['meat', 'produce', 'dry', 'dairy'] },
  { titulo: 'Bebestibles', cats: ['drinks'] },
  { titulo: 'Desechables', cats: ['disposable'] }
]

const repartido = (item) =>
  item.stock && Object.values(item.stock).filter((n) => n > 0).length > 1

const bajoMinimo = (item) => item.stockOnHand < (item.minStock ?? 0)

export default function InventoryView({ type, title, subtitle }) {
  const { items, canEdit, canSeeMoney, isAdmin, events, itemById, setupById, today } =
    useInventory()
  const [query, setQuery] = useState('')
  const [category, setCategory] = useState('all')
  const [bodega, setBodega] = useState('all')
  const [filtro, setFiltro] = useState('todo')
  const [moviendo, setMoviendo] = useState(null)
  const [adding, setAdding] = useState(false)
  const [importing, setImporting] = useState(false)
  const [sumando, setSumando] = useState(null)
  const [recien, setRecien] = useState(null)

  useEffect(() => {
    if (!recien) return
    const id = setTimeout(() => setRecien(null), 4000)
    return () => clearTimeout(id)
  }, [recien])

  const isFood = type === 'consumable'
  const categories = CATEGORIES[type]
  const pool = useMemo(() => items.filter((i) => i.type === type), [items, type])

  const pendientes = useMemo(
    () =>
      events
        .filter((e) => !isPast(e, today))
        .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime)),
    [events, today]
  )
  const proximo = pendientes[0]
  const mesActual = monthKey(today)
  const delMes = pendientes.filter((e) => monthKey(e.date) === mesActual)

  const faltaProx = useMemo(
    () => missingFor(proximo, itemById, setupById),
    [proximo, itemById, setupById]
  )
  const faltaMes = useMemo(
    () =>
      Object.fromEntries(
        monthlyPlan(delMes, itemById, setupById).purchase.map((r) => [
          r.item.id,
          Math.round(r.buy * 1000) / 1000
        ])
      ),
    [delMes, itemById, setupById]
  )
  const nombreMes = monthLabel(mesActual).split(' ')[0].toLowerCase()

  const enAlerta = (i) => (isFood ? bajoMinimo(i) : (i.stockBroken ?? 0) > 0)
  const alerts = pool.filter(enAlerta)
  const conFaltaProx = pool.filter((i) => faltaProx[i.id])
  const conFaltaMes = pool.filter((i) => faltaMes[i.id])
  const brokenValue = pool.reduce((s, i) => s + (i.stockBroken ?? 0) * i.unitCost, 0)

  const pasaFiltro = (i) =>
    filtro === 'prox'
      ? Boolean(faltaProx[i.id])
      : filtro === 'mes'
        ? Boolean(faltaMes[i.id])
        : filtro === 'alertas'
          ? enAlerta(i)
          : true

  const visible = pool.filter((i) => {
    const matchCat = category === 'all' || i.category === category
    const matchBod = bodega === 'all' || estaEn(i, bodega)
    const matchText = i.name.toLowerCase().includes(query.trim().toLowerCase())
    return matchCat && matchBod && matchText && pasaFiltro(i)
  })

  const conteoPorBodega = Object.fromEntries(
    warehouses.map((w) => [w.id, pool.filter((i) => estaEn(i, w.id)).length])
  )
  const bodegasDelPanel = warehouses.filter((w) => conteoPorBodega[w.id] > 0)
  const variasBodegas = bodegasDelPanel.length > 1

  const puedeSumar = isFood && canEdit
  const columnas =
    (isFood ? 5 : 3) + (variasBodegas ? 1 : 0) + (puedeSumar || (!isFood && canEdit) ? 1 : 0)

  const falta = (n) =>
    n ? <span className="falta-n">{fmtQty(n)}</span> : <span className="muted">—</span>

  const grupos =
    isFood && category === 'all'
      ? FAMILIAS.map((f) => ({
          titulo: f.titulo,
          items: visible.filter((i) => f.cats.includes(i.category))
        })).filter((g) => g.items.length > 0)
      : [{ titulo: null, items: visible }]

  const porCategoria = (lista) => {
    const conocidas = categories
      .map((c) => ({ id: c.id, label: c.label, items: lista.filter((i) => i.category === c.id) }))
      .filter((c) => c.items.length > 0)
    const resto = lista.filter((i) => !categories.some((c) => c.id === i.category))
    return resto.length ? [...conocidas, { id: 'otros', label: 'Otros', items: resto }] : conocidas
  }

  const fila = (i) => {
    const low = isFood && bajoMinimo(i)
    const abierto = sumando === i.id
    const cantidad = bodega === 'all' ? i.stockOnHand : enBodega(i, bodega)

    return (
      <Fragment key={i.id}>
        <tr className={[low && 'row-low', abierto && 'row-open'].filter(Boolean).join(' ') || undefined}>
          <td>
            <span className="cell-name">{i.name}</span>
            {(i.detail || i.serialized) && (
              <span className="cell-sub">
                {[i.detail, i.serialized && 'ficha individual'].filter(Boolean).join(' · ')}
              </span>
            )}
          </td>
          <td className="num">
            <span className={low ? 'qty qty-low' : 'qty'}>{fmtQty(cantidad)}</span>
            <span className="unit">
              {bodega === 'all' ? i.unit : 'de ' + fmtQty(i.stockOnHand)}
            </span>
            {bodega === 'all' && repartido(i) && (
              <span className="unit reparto">
                {warehouses
                  .filter((w) => enBodega(i, w.id) > 0)
                  .map((w) => enBodega(i, w.id) + ' ' + w.subtitle.toLowerCase())
                  .join(' · ')}
              </span>
            )}
            {recien?.id === i.id && (
              <span className="added">
                +{fmtQty(recien.qty)} {i.unit}
              </span>
            )}
          </td>
          {isFood && (
            <>
              <td className="num col-falta">{falta(faltaProx[i.id])}</td>
              <td className="num col-falta">{falta(faltaMes[i.id])}</td>
            </>
          )}
          <td className="num">
            {isFood ? (
              <>
                <span className="muted">{fmtQty(i.minStock ?? 0)}</span>
                {low && (
                  <span className="falta">
                    faltan {fmtQty(Math.round(((i.minStock ?? 0) - i.stockOnHand) * 1000) / 1000)}
                  </span>
                )}
              </>
            ) : i.stockBroken > 0 ? (
              <span className="broken">{i.stockBroken}</span>
            ) : (
              <span className="muted">—</span>
            )}
          </td>
          {variasBodegas && (
            <td>
              <span className="cell-name">
                {i.stock
                  ? warehouses
                      .filter((w) => enBodega(i, w.id) > 0)
                      .map((w) => w.name)
                      .join(' y ') || 'Sin stock'
                  : warehouseById[i.warehouse]?.name ?? 'Sin bodega'}
              </span>
            </td>
          )}
          {!isFood && canEdit && (
            <td className="num">
              <button className="link-btn" onClick={() => setMoviendo(i.id)}>
                Mover
              </button>
            </td>
          )}
          {puedeSumar && (
            <td className="col-action">
              <button
                type="button"
                className={abierto ? 'row-add row-add-on' : 'row-add'}
                aria-expanded={abierto}
                aria-label={'Agregar ' + i.name}
                onClick={() => setSumando(abierto ? null : i.id)}
              >
                <Icon name="plus" />
                <span>Agregar</span>
              </button>
            </td>
          )}
        </tr>
        {abierto && (
          <RestockRow
            item={i}
            colSpan={columnas}
            onDone={(qty) => {
              setSumando(null)
              if (qty > 0) setRecien({ id: i.id, qty })
            }}
          />
        )}
      </Fragment>
    )
  }

  const tabla = (lista) => {
    const secciones = porCategoria(lista)
    const conSubtitulos = category === 'all' && secciones.length > 1

    return (
      <div className="table-wrap">
        <table className={'table table-inv table-fixed ' + (isFood ? 'table-food' : 'table-assets')}>
          <colgroup>
            <col />
            <col className={isFood ? 'w-num' : 'w-disp'} />
            {isFood && <col className="w-falta" />}
            {isFood && <col className="w-falta" />}
            <col className="w-num" />
            {variasBodegas && <col className="w-ubic" />}
            {!isFood && canEdit && <col className="w-mover" />}
            {puedeSumar && <col className="w-action" />}
          </colgroup>
          <thead>
            <tr>
              <th>Item</th>
              <th className="num">Disponible</th>
              {isFood && (
                <>
                  <th
                    className="num th-falta"
                    title={
                      proximo
                        ? 'Lo que falta para ' + proximo.clientName + ', ' + formatDate(proximo.date)
                        : 'No hay eventos por delante'
                    }
                  >
                    Falta próximo evento
                  </th>
                  <th
                    className="num th-falta"
                    title={'Lo que falta para todos los eventos que quedan en ' + nombreMes}
                  >
                    Falta en {nombreMes}
                  </th>
                </>
              )}
              <th className="num">{isFood ? 'Mínimo' : 'Rotas'}</th>
              {variasBodegas && <th>Ubicación</th>}
              {!isFood && canEdit && <th className="num"></th>}
              {puedeSumar && <th className="col-action" aria-label="Agregar" />}
            </tr>
          </thead>
          {secciones.map((s) => (
            <tbody key={s.id}>
              {conSubtitulos && (
                <tr className="cat-row">
                  <th colSpan={columnas} scope="rowgroup">
                    <span className="cat-name">{s.label}</span>
                    <span className="cat-count">{s.items.length}</span>
                  </th>
                </tr>
              )}
              {s.items.map(fila)}
            </tbody>
          ))}
        </table>
      </div>
    )
  }

  const hayFiltros = query.trim() || category !== 'all' || bodega !== 'all' || filtro !== 'todo'

  return (
    <>
      <section className="page-head">
        <div className="section-head">
          <h2>{title}</h2>
          <p>{subtitle}</p>
        </div>
        <div className="page-actions">
          {isAdmin && !importing && (
            <button
              className="btn btn-ghost"
              onClick={() => {
                setImporting(true)
                setAdding(false)
              }}
            >
              Planilla
            </button>
          )}
          {canEdit && !adding && (
            <button
              className="btn btn-primary"
              onClick={() => {
                setAdding(true)
                setImporting(false)
              }}
            >
              Añadir item
            </button>
          )}
        </div>
      </section>

      {importing && (
        <div className="add-panel">
          <ImportPanel type={type} onDone={() => setImporting(false)} />
        </div>
      )}

      {adding && (
        <div className="add-panel">
          <AddItemForm type={type} onDone={() => setAdding(false)} />
        </div>
      )}

      {isFood && (
      <p className="next-event">
        {proximo ? (
          <>
            <span className="next-event-label">Próximo evento</span>
            <strong>{proximo.clientName}</strong>
            <span>
              {formatDate(proximo.date)} · {proximo.guestCount.toLocaleString('es-CL')} personas
            </span>
            <span className="next-event-sep" aria-hidden="true" />
            <span>
              {delMes.length} {delMes.length === 1 ? 'evento' : 'eventos'} por delante en {nombreMes}
            </span>
          </>
        ) : (
          <span>No hay eventos por delante: no hay faltantes que calcular.</span>
        )}
      </p>
      )}

      <section className="stats">
        {[
          { id: 'todo', n: pool.length, label: 'Items en catálogo', tone: '' },
          { id: 'prox', n: conFaltaProx.length, label: 'Faltan para el próximo evento', tone: conFaltaProx.length ? ' stat-warn' : ' stat-ok' },
          { id: 'mes', n: conFaltaMes.length, label: 'Faltan en ' + nombreMes, tone: conFaltaMes.length ? ' stat-warn' : ' stat-ok' },
          {
            id: 'alertas',
            n: alerts.length,
            label: isFood ? 'Bajo el mínimo' : 'Con unidades rotas',
            tone: alerts.length ? ' stat-warn' : ' stat-ok'
          }
        ].filter((s) => isFood || (s.id !== 'prox' && s.id !== 'mes')).map((s) => {
          const on = filtro === s.id
          return (
            <button
              key={s.id}
              type="button"
              className={'stat stat-btn' + s.tone + (on ? ' stat-btn-on' : '')}
              aria-pressed={on}
              disabled={s.id !== 'todo' && s.n === 0}
              onClick={() => setFiltro(on ? 'todo' : s.id)}
            >
              <strong className="stat-value">{s.n}</strong>
              <span className="stat-label">
                {s.label}
                {s.id !== 'todo' && s.n > 0 && (
                  <em className="stat-hint">{on ? 'Ver todo' : 'Ver solo estos'}</em>
                )}
              </span>
            </button>
          )
        })}
        {!isFood && canSeeMoney && brokenValue > 0 && (
          <div className="stat stat-warn">
            <strong className="stat-value stat-value-sm">{clp(brokenValue)}</strong>
            <span className="stat-label">Perdido en roturas</span>
          </div>
        )}
      </section>

      {moviendo && (
        <div className="add-panel">
          <MoveStock
            item={pool.find((i) => i.id === moviendo)}
            destinos={warehouses.filter((w) => w.id !== 'insumos')}
            onDone={() => setMoviendo(null)}
          />
        </div>
      )}

      <div className="filters">
        <div className="search-box">
          <Icon name="search" className="icon search-icon" />
          <input
            className="search"
            type="text"
            inputMode="search"
            aria-label="Buscar item"
            placeholder="Buscar item"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            onKeyDown={(e) => e.key === 'Escape' && setQuery('')}
          />
          {query && (
            <button
              type="button"
              className="icon-btn search-clear"
              aria-label="Limpiar búsqueda"
              onClick={() => setQuery('')}
            >
              <Icon name="x" />
            </button>
          )}
        </div>

        {variasBodegas && (
          <div className="bodega-tabs">
            <button
              className={bodega === 'all' ? 'bodega bodega-active' : 'bodega'}
              onClick={() => setBodega('all')}
            >
              <span className="bodega-sub">Todo</span>
              <span className="bodega-n">{pool.length}</span>
            </button>
            {bodegasDelPanel.map((w) => (
              <button
                key={w.id}
                className={'bodega' + (bodega === w.id ? ' bodega-active' : '')}
                onClick={() => setBodega(w.id)}
                title={w.desc}
              >
                <span className="bodega-letra">{w.letter}</span>
                <span className="bodega-sub">{w.name}</span>
                <span className="bodega-n">{conteoPorBodega[w.id]}</span>
              </button>
            ))}
          </div>
        )}

        <div className="chips">
          <button
            className={category === 'all' ? 'chip chip-active' : 'chip'}
            onClick={() => setCategory('all')}
          >
            Todo
          </button>
          {categories.map((c) => (
            <button
              key={c.id}
              className={category === c.id ? 'chip chip-active' : 'chip'}
              onClick={() => setCategory(c.id)}
            >
              {c.label}
            </button>
          ))}
        </div>
      </div>

      {visible.length === 0 ? (
        <div className="table-wrap">
          <p className="empty">
            {filtro !== 'todo' && !query.trim()
              ? 'No hay items en este filtro con la categoría elegida.'
              : 'Ningún item coincide con la búsqueda.'}
            {hayFiltros && (
              <>
                {' '}
                <button
                  className="link-btn"
                  onClick={() => {
                    setQuery('')
                    setCategory('all')
                    setBodega('all')
                    setFiltro('todo')
                  }}
                >
                  Limpiar filtros
                </button>
              </>
            )}
          </p>
        </div>
      ) : (
        <div className="familias">
          {grupos.map((g) =>
            g.titulo ? (
              <section className="familia" key={g.titulo}>
                <header className="familia-head">
                  <h3>{g.titulo}</h3>
                  <span className="familia-count">
                    {g.items.length} {g.items.length === 1 ? 'insumo' : 'insumos'}
                  </span>
                  {g.items.some(bajoMinimo) && (
                    <span className="familia-alert">
                      {g.items.filter(bajoMinimo).length} bajo el mínimo
                    </span>
                  )}
                </header>
                {tabla(g.items)}
              </section>
            ) : (
              <Fragment key="todo">{tabla(g.items)}</Fragment>
            )
          )}
        </div>
      )}
    </>
  )
}
