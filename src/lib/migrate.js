import { dishes as seedDishes, DISH_CATEGORIES, COURSES } from '../data/setups.js'

const TIPO_LEGADO = {
  wedding: 'Boda',
  graduation: 'Graduación',
  gala: 'Gala corporativa',
  birthday: 'Cumpleaños'
}

const CURSO_LEGADO = { menu: 'fondo', cocktail: 'coctel' }

const CURSOS = new Set(COURSES.map((c) => c.id))

export const isLegacySetups = (setups) =>
  Array.isArray(setups) && setups.length > 0 && setups.some((s) => s.kind !== 'dish' || !s.course)

function convertirLegado(setups) {
  if (!isLegacySetups(setups)) return setups

  const convertidos = setups
    .filter((s) => s.kind === 'menu' || s.kind === 'cocktail' || (s.kind === 'dish' && s.course))
    .map((s) => (s.kind === 'dish' ? s : { ...s, kind: 'dish', course: CURSO_LEGADO[s.kind] }))

  const ids = new Set(convertidos.map((s) => s.id))
  return [...convertidos, ...seedDishes.filter((d) => !ids.has(d.id))]
}

function soloIngredientes(setups, itemById) {
  return setups
    .filter((s) => CURSOS.has(s.course))
    .map((s) => {
      if (!itemById) return s
      const lines = s.lines.filter((l) => {
        const item = itemById[l.itemId]
        return !item || DISH_CATEGORIES.includes(item.category)
      })
      return lines.length === s.lines.length ? s : { ...s, lines }
    })
}

export function migrateSetups(setups, itemById) {
  if (!Array.isArray(setups) || setups.length === 0) return seedDishes
  return soloIngredientes(convertirLegado(setups), itemById)
}

export function migrateEvents(events, rawSetups, validIds) {
  if (!Array.isArray(events)) return events
  const nombres = Object.fromEntries((rawSetups ?? []).map((s) => [s.id, s.name]))

  return events.map((e) => {
    let out = e
    if (!(Array.isArray(e.dishIds) && e.eventType)) {
      const { setupId, menuId, cocktailId, ...resto } = e
      out = {
        ...resto,
        eventType: e.eventType ?? TIPO_LEGADO[setupId] ?? nombres[setupId] ?? 'Evento',
        dishIds: Array.isArray(e.dishIds) ? e.dishIds : [cocktailId, menuId].filter(Boolean)
      }
    }
    if (validIds && out.dishIds.some((id) => !validIds.has(id))) {
      out = { ...out, dishIds: out.dishIds.filter((id) => validIds.has(id)) }
    }
    return out
  })
}

export function migrateSlices(slices, fallback = {}) {
  const out = { ...slices }

  const items = slices.items ?? fallback.items
  const itemById = items ? Object.fromEntries(items.map((i) => [i.id, i])) : null

  const raw = slices.setups ?? fallback.setups
  if (slices.setups) out.setups = migrateSetups(slices.setups, itemById)

  const vigentes = out.setups ?? fallback.setups
  const validIds = vigentes && !isLegacySetups(vigentes) ? new Set(vigentes.map((s) => s.id)) : null
  if (slices.events) out.events = migrateEvents(slices.events, raw, validIds)

  return out
}
