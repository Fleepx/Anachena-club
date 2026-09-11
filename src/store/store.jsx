import { createContext, useContext, useEffect, useMemo, useReducer, useRef, useState } from 'react'
import { CATALOG_VERSION, items as seedItems } from '../data/items.js'
import { breakageReports as seedReports } from '../data/breakage.js'
import { events as seedEvents } from '../data/events.js'
import { dishes as seedSetups } from '../data/setups.js'
import { migrateSlices } from '../lib/migrate.js'
import { realToday } from '../lib/inventory.js'
import { WAREHOUSE_BY_CATEGORY } from '../data/warehouses.js'
import {
  SYNCED,
  clearConfig,
  headSha,
  metaSha,
  readAll,
  readConfig,
  readMeta,
  saveConfig,
  writeChanged,
  writeMeta
} from '../lib/gitstore.js'

const STORAGE_KEY = 'cac-inventory-v6'
const InventoryContext = createContext(null)

function aplicarBajas(items, lines) {
  const byId = Object.fromEntries(lines.map((l) => [l.itemId, l]))

  return items.map((item) => {
    const line = byId[item.id]
    if (!line) return item
    return {
      ...item,
      stockOnHand: Math.max(item.stockOnHand - line.qty, 0),
      stockBroken:
        line.reason === 'broken' ? (item.stockBroken ?? 0) + line.qty : item.stockBroken ?? 0
    }
  })
}

function reducer(state, action) {
  const now = state.simulatedDate ?? realToday()

  switch (action.type) {
    case 'hydrate':
      return {
        ...state,
        ...migrateSlices(action.payload, {
          setups: state.setups,
          items: state.items,
          purchases: state.purchases
        })
      }

    case 'closeEvent': {
      const { eventId, lines, note, closedBy } = action.payload
      const clean = lines.filter((l) => l.qty > 0)

      const esAdmin = (state.role ?? 'admin') === 'admin'

      const parte = {
        id: 'br-' + eventId + '-' + Date.now(),
        eventId,
        closedAt: now,
        closedBy: closedBy || 'Sin firmar',
        lines: clean,
        note: note || '',
        status: esAdmin ? 'confirmed' : 'draft'
      }

      return {
        ...state,
        items: esAdmin ? aplicarBajas(state.items, clean) : state.items,
        reports: [...state.reports, parte]
      }
    }

    case 'confirmReport': {
      const parte = state.reports.find((r) => r.id === action.payload.id)
      if (!parte || parte.status === 'confirmed') return state

      return {
        ...state,
        items: aplicarBajas(state.items, parte.lines),
        reports: state.reports.map((r) =>
          r.id === parte.id
            ? { ...r, status: 'confirmed', confirmedAt: now, confirmedBy: action.payload.by || '' }
            : r
        )
      }
    }

    case 'discardReport': {
      const parte = state.reports.find((r) => r.id === action.payload)
      if (!parte || parte.status === 'confirmed') return state
      return { ...state, reports: state.reports.filter((r) => r.id !== parte.id) }
    }

    case 'addStock': {
      const { itemId, qty, unitCost, note } = action.payload
      if (!(qty > 0)) return state

      return {
        ...state,
        items: state.items.map((item) =>
          item.id === itemId
            ? {
                ...item,
                stockOnHand: Math.round((item.stockOnHand + qty) * 1000) / 1000,
                ...(unitCost > 0 ? { unitCost, priceConfirmed: true } : {})
              }
            : item
        ),
        purchases: [
          ...state.purchases,
          {
            id: 'pu-' + Date.now(),
            itemId,
            qty,
            unitCost: unitCost > 0 ? unitCost : null,
            at: now,
            note: note || ''
          }
        ]
      }
    }

    case 'createItem': {
      const { name, type, category, unit, qty, unitCost, minStock, warehouse, detail } = action.payload
      const clean = String(name || '').trim()
      if (!clean) return state

      const base = clean
        .toLowerCase()
        .normalize('NFD')
        .replace(/[̀-ͯ]/g, '')
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-|-$/g, '')

      let id = base || 'item'
      let n = 2
      while (state.items.some((i) => i.id === id)) id = base + '-' + n++

      const item = {
        id,
        name: clean,
        type,
        category,
        unit: unit || 'unidad',
        stockOnHand: qty > 0 ? qty : 0,
        stockOut: 0,
        stockBroken: 0,
        unitCost: unitCost > 0 ? unitCost : null,
        ...(unitCost > 0 ? { priceConfirmed: true } : {}),
        warehouse: warehouse || WAREHOUSE_BY_CATEGORY[category],
        detail: detail || '',
        ...(type === 'consumable' ? { minStock: minStock > 0 ? minStock : 0 } : {})
      }

      return {
        ...state,
        items: [...state.items, item],
        purchases:
          qty > 0
            ? [
                ...state.purchases,
                {
                  id: 'pu-' + Date.now(),
                  itemId: id,
                  qty,
                  unitCost: unitCost > 0 ? unitCost : null,
                  at: now,
                  note: 'Alta de item'
                }
              ]
            : state.purchases
      }
    }

    case 'createEvent': {
      const e = action.payload
      const clean = String(e.clientName || '').trim()
      if (!clean || !e.date) return state

      const existentes = new Set(state.setups.map((s) => s.id))

      return {
        ...state,
        events: [
          ...state.events,
          {
            id: 'ev-' + Date.now(),
            clientName: clean,
            eventType: String(e.eventType || '').trim() || 'Evento',
            dishIds: (e.dishIds ?? []).filter((id) => existentes.has(id)),
            date: e.date,
            startTime: e.startTime || '20:00',
            guestCount: Math.max(1, Math.floor(Number(e.guestCount) || 0)),
            contactName: String(e.contactName || '').trim(),
            contactPhone: String(e.contactPhone || '').trim(),
            contactEmail: String(e.contactEmail || '').trim(),
            pricePerGuest: Math.max(0, Math.round(Number(e.pricePerGuest) || 0)),
            eventCosts: Math.max(0, Math.round(Number(e.eventCosts) || 0)),
            notes: String(e.notes || '').trim(),
            status: e.status === 'tentative' ? 'tentative' : 'confirmed'
          }
        ]
      }
    }

    case 'eventPatch':
      return {
        ...state,
        events: state.events.map((e) =>
          e.id === action.payload.id ? { ...e, ...action.payload.patch } : e
        )
      }

    case 'importItems': {
      const { nuevos, actualizados, type } = action.payload

      const parches = new Map(actualizados.map((a) => [a.id, a.datos]))
      let items = state.items.map((i) => (parches.has(i.id) ? { ...i, ...parches.get(i.id) } : i))

      const usados = new Set(items.map((i) => i.id))
      const creados = nuevos.map((datos, n) => {
        const base =
          datos.name
            .toLowerCase()
            .normalize('NFD')
            .replace(/[̀-ͯ]/g, '')
            .replace(/[^a-z0-9]+/g, '-')
            .replace(/^-|-$/g, '') || 'item'

        let id = base
        let k = 2
        while (usados.has(id)) id = base + '-' + k++
        usados.add(id)

        return {
          id,
          type,
          stockOut: 0,
          stockBroken: 0,
          unitCost: null,
          ...datos
        }
      })

      return { ...state, items: [...items, ...creados] }
    }

    case 'itemPatch':
      return {
        ...state,
        items: state.items.map((i) =>
          i.id === action.payload.id ? { ...i, ...action.payload.patch } : i
        )
      }

    case 'moveStock': {
      const { itemId, from, to, qty } = action.payload
      const cantidad = Math.floor(Number(qty) || 0)
      if (cantidad <= 0 || from === to) return state

      return {
        ...state,
        items: state.items.map((i) => {
          if (i.id !== itemId) return i

          const actual = i.stock ?? { [i.warehouse]: i.stockOnHand }
          const disponible = actual[from] ?? 0
          const mueve = Math.min(cantidad, disponible)
          if (mueve <= 0) return i

          const stock = { ...actual, [from]: disponible - mueve, [to]: (actual[to] ?? 0) + mueve }
          const total = Object.values(stock).reduce((sum, n) => sum + n, 0)
          const principal = Object.entries(stock).sort((a, b) => b[1] - a[1])[0]?.[0]

          return { ...i, stock, stockOnHand: total, warehouse: principal ?? i.warehouse }
        })
      }
    }

    case 'setupPatch':
      return {
        ...state,
        setups: state.setups.map((s) =>
          s.id === action.payload.id ? { ...s, ...action.payload.patch } : s
        )
      }

    case 'setupLine': {
      const { setupId, itemId, patch } = action.payload
      return {
        ...state,
        setups: state.setups.map((s) => {
          if (s.id !== setupId) return s
          const existe = s.lines.some((l) => l.itemId === itemId)

          if (patch === null) return { ...s, lines: s.lines.filter((l) => l.itemId !== itemId) }

          const lines = existe
            ? s.lines.map((l) => (l.itemId === itemId ? { itemId, ...patch } : l))
            : [...s.lines, { itemId, ...patch }]

          return { ...s, lines }
        })
      }
    }

    case 'createSetup': {
      const name = String(action.payload.name || '').trim()
      if (!name) return state
      const base = state.setups.find((s) => s.id === action.payload.basedOn)
      return {
        ...state,
        setups: [
          ...state.setups,
          {
            id: action.payload.id ?? 'dish-' + Date.now(),
            name,
            kind: 'dish',
            course: action.payload.course ?? base?.course ?? 'fondo',
            lines: base ? base.lines : [],
            custom: true
          }
        ]
      }
    }

    case 'deleteSetup': {
      const id = action.payload
      const enUso = state.events.some((e) => (e.dishIds ?? []).includes(id))
      if (enUso) return state
      return { ...state, setups: state.setups.filter((s) => s.id !== id) }
    }

    case 'dropDemoEvents': {
      const demoIds = new Set(state.events.filter((e) => e.demo).map((e) => e.id))
      return {
        ...state,
        events: state.events.filter((e) => !e.demo),
        reports: state.reports.filter((r) => !demoIds.has(r.eventId))
      }
    }

    case 'setRole':
      return { ...state, role: action.payload === 'staff' ? 'staff' : 'admin' }

    case 'setDate':
      return { ...state, simulatedDate: action.payload || null }

    case 'reset':
      return initialState()

    default:
      return state
  }
}

function initialState() {
  return {
    items: seedItems,
    events: seedEvents,
    setups: seedSetups,
    reports: seedReports,
    purchases: [],
    simulatedDate: null,
    role: 'admin'
  }
}

function mergePorId(semilla, guardado) {
  if (!Array.isArray(guardado) || guardado.length === 0) return semilla

  const porId = new Map(semilla.map((x) => [x.id, x]))
  for (const x of guardado) {
    porId.set(x.id, { ...porId.get(x.id), ...x })
  }
  return [...porId.values()]
}

function load() {
  const base = initialState()
  try {
    const raw = localStorage.getItem(STORAGE_KEY)
    if (!raw) return base

    const saved = JSON.parse(raw)
    if (!saved?.items?.length) return base

    return {
      ...base,
      ...saved,
      ...migrateSlices({
        items: mergePorId(base.items, saved.items),
        purchases: saved.purchases ?? [],
        setups: mergePorId(base.setups, saved.setups),
        events: mergePorId(base.events, saved.events)
      })
    }
  } catch {
    return base
  }
}

const INTERVALO_MS = 12000

export function InventoryProvider({ children }) {
  const [state, dispatch] = useReducer(reducer, null, load)
  const [config, setConfigState] = useState(readConfig)
  const [syncError, setSyncError] = useState(null)
  const [syncing, setSyncing] = useState(false)

  const shas = useRef({})
  const forzar = useRef(null)
  const remote = useRef(null)
  const commit = useRef(null)
  const ready = useRef(false)
  const latest = useRef(state)
  latest.current = state

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(state))
    } catch {
    }
  }, [state])

  const aplicar = (slices) => {
    remote.current = slices
    dispatch({ type: 'hydrate', payload: slices })
  }

  useEffect(() => {
    if (!config) {
      ready.current = false
      return
    }

    let vivo = true
    let timer = null

    const fallo = (e) => {
      if (!vivo) return
      if (e.status === 401) {
        clearConfig()
        setConfigState(null)
        setSyncError(null)
        return
      }
      setSyncError(e.message)
    }

    const primeraCarga = async () => {
      const { slices, shas: leidos } = await readAll(config)
      if (!vivo) return

      shas.current = leidos
      shas.current.meta = await metaSha(config)

      const meta = await readMeta(config)
      const vacio = !slices.items || slices.items.length === 0
      const catalogoViejo = !vacio && meta?.catalog !== CATALOG_VERSION

      const enElRepo = { ...slices }

      for (const n of SYNCED) {
        const remoto = slices[n]
        const local = latest.current[n] ?? []
        if ((!remoto || remoto.length === 0) && local.length > 0) slices[n] = local
      }

      if (vacio) {
        const semilla = Object.fromEntries(SYNCED.map((n) => [n, latest.current[n] ?? []]))
        await writeChanged(config, null, semilla, shas.current, 'Cargar datos iniciales')
        await writeMeta(config, { catalog: CATALOG_VERSION }, shas.current)
        remote.current = semilla
      } else if (catalogoViejo) {
        const operativo = { events: slices.events, reports: slices.reports, purchases: slices.purchases }
        dispatch({ type: 'hydrate', payload: operativo })

        const catalogo = { items: latest.current.items, setups: latest.current.setups }
        await writeChanged(config, slices, { ...slices, ...catalogo }, shas.current, 'Actualizar catálogo')
        await writeMeta(config, { catalog: CATALOG_VERSION }, shas.current)
        remote.current = { ...enElRepo, ...catalogo }
      } else {
        dispatch({ type: 'hydrate', payload: slices })
        remote.current = enElRepo
      }

      commit.current = await headSha(config)
      ready.current = true
      setSyncError(null)
    }

    const sinSubir = () =>
      SYNCED.some(
        (n) =>
          JSON.stringify(latest.current[n] ?? []) !== JSON.stringify(remote.current?.[n] ?? [])
      )

    const bajar = async () => {
      const { slices, shas: leidos } = await readAll(config)
      if (!vivo) return
      shas.current = { ...leidos, meta: shas.current.meta }
      commit.current = await headSha(config)
      aplicar(slices)
      setSyncError(null)
    }

    forzar.current = async () => {
      if (!ready.current) return primeraCarga()
      if (sinSubir()) await subir()
      await bajar()
    }

    const subir = async () => {
      await writeChanged(config, remote.current, latest.current, shas.current)
      remote.current = Object.fromEntries(SYNCED.map((n) => [n, latest.current[n] ?? []]))
      commit.current = await headSha(config)
      setSyncError(null)
    }

    const ciclo = async () => {
      if (!vivo) return

      if (sinSubir()) {
        await subir()
        return
      }

      const sha = await headSha(config)
      if (!vivo || sha === commit.current) return
      await bajar()
    }

    const tick = () => (ready.current ? ciclo() : primeraCarga())

    timer = setInterval(() => tick().catch(fallo), INTERVALO_MS)
    tick().catch(fallo)

    return () => {
      vivo = false
      if (timer) clearInterval(timer)
    }
  }, [config])

  useEffect(() => {
    if (!config || !ready.current) return

    let cancelado = false
    const id = setTimeout(async () => {
      try {
        setSyncing(true)
        const escritos = await writeChanged(config, remote.current, state, shas.current)
        if (cancelado) return

        if (escritos.length > 0) {
          remote.current = Object.fromEntries(SYNCED.map((n) => [n, state[n] ?? []]))
          commit.current = null
        }
        setSyncError(null)
      } catch (e) {
        if (cancelado) return
        if (e.status === 409 || /guardó primero/.test(e.message)) {
          const { slices, shas: leidos } = await readAll(config).catch(() => ({}))
          if (slices) {
            shas.current = leidos
            aplicar(slices)
          }
          setSyncError('Otro dispositivo guardó primero. Se recargaron los datos: repetí lo último que hiciste.')
        } else {
          setSyncError(e.message)
        }
      } finally {
        if (!cancelado) setSyncing(false)
      }
    }, 600)

    return () => {
      cancelado = true
      clearTimeout(id)
    }
  }, [state, config])

  const deviceRole = config?.role === 'staff' ? 'staff' : 'admin'

  useEffect(() => {
    if (deviceRole === 'staff' && state.role !== 'staff') dispatch({ type: 'setRole', payload: 'staff' })
  }, [deviceRole, state.role])

  const value = useMemo(() => {
    const itemById = Object.fromEntries(state.items.map((i) => [i.id, i]))
    const esAdmin = deviceRole === 'admin' && (state.role ?? 'admin') === 'admin'
    const setupById = Object.fromEntries(state.setups.map((s) => [s.id, s]))
    const reportByEvent = Object.fromEntries(state.reports.map((r) => [r.eventId, r]))
    return {
      syncOn: Boolean(config),
      refresh: () => forzar.current?.(),
      pendiente:
        Boolean(config) &&
        SYNCED.some(
          (n) => JSON.stringify(state[n] ?? []) !== JSON.stringify(remote.current?.[n] ?? [])
        ),
      syncError,
      syncing,
      connect: (cfg) => {
        saveConfig(cfg)
        setConfigState(cfg)
      },
      disconnect: () => {
        clearConfig()
        setConfigState(null)
        setSyncError(null)
      },
      today: state.simulatedDate ?? realToday(),
      deviceRole,
      role: esAdmin ? 'admin' : 'staff',
      isAdmin: esAdmin,
      canEdit: esAdmin,
      canSeeMoney: esAdmin,
      simulatedDate: state.simulatedDate,
      items: state.items,
      itemById,
      events: state.events,
      setups: state.setups,
      dishes: state.setups.filter((s) => s.kind === 'dish'),
      setupById,
      reports: state.reports,
      reportByEvent,
      purchases: state.purchases,
      closeEvent: (payload) => dispatch({ type: 'closeEvent', payload }),
      confirmReport: (id, by) => dispatch({ type: 'confirmReport', payload: { id, by } }),
      discardReport: (id) => dispatch({ type: 'discardReport', payload: id }),
      addStock: (payload) => dispatch({ type: 'addStock', payload }),
      createItem: (payload) => dispatch({ type: 'createItem', payload }),
      createEvent: (payload) => dispatch({ type: 'createEvent', payload }),
      dropDemoEvents: () => dispatch({ type: 'dropDemoEvents' }),
      eventPatch: (id, patch) => dispatch({ type: 'eventPatch', payload: { id, patch } }),
      itemPatch: (id, patch) => dispatch({ type: 'itemPatch', payload: { id, patch } }),
      moveStock: (payload) => dispatch({ type: 'moveStock', payload }),
      importItems: (payload) => dispatch({ type: 'importItems', payload }),
      setupPatch: (id, patch) => dispatch({ type: 'setupPatch', payload: { id, patch } }),
      setupLine: (setupId, itemId, patch) =>
        dispatch({ type: 'setupLine', payload: { setupId, itemId, patch } }),
      createSetup: (payload) => dispatch({ type: 'createSetup', payload }),
      deleteSetup: (id) => dispatch({ type: 'deleteSetup', payload: id }),
      setDate: (iso) => dispatch({ type: 'setDate', payload: iso }),
      setRole: (r) => deviceRole === 'admin' && dispatch({ type: 'setRole', payload: r }),
      reset: () => dispatch({ type: 'reset' })
    }
  }, [state, config, syncError, syncing, deviceRole])

  return <InventoryContext.Provider value={value}>{children}</InventoryContext.Provider>
}

export function useInventory() {
  const ctx = useContext(InventoryContext)
  if (!ctx) throw new Error('useInventory fuera de InventoryProvider')
  return ctx
}
