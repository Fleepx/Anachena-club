import { useState } from 'react'
import { useInventory } from '../store/store.jsx'
import { HALL_CAPACITY } from '../data/config.js'
import { COURSES, EVENT_TYPES } from '../data/setups.js'
import { formatDate, clp } from '../lib/inventory.js'
import Select from './Select.jsx'
import DatePicker from './DatePicker.jsx'
import Segmented from './Segmented.jsx'
import NumberField, { toNumber } from './NumberField.jsx'

const OTRO = '__otro'

const HORAS = Array.from({ length: 96 }, (_, i) => {
  const h = String(Math.floor(i / 4)).padStart(2, '0')
  const m = String((i % 4) * 15).padStart(2, '0')
  return { value: h + ':' + m, label: h + ':' + m + ' hrs' }
})

const ESTADOS = [
  { value: 'confirmed', label: 'Confirmado' },
  { value: 'tentative', label: 'Por confirmar' }
]

const MODOS_PRECIO = [
  { value: 'perGuest', label: 'Por persona' },
  { value: 'total', label: 'Total del evento' }
]

function Field({ label, wide, children, warn }) {
  return (
    <div className={wide ? 'field wide' : 'field'}>
      <span className="field-label">{label}</span>
      {children}
      {warn}
    </div>
  )
}

export function DishPicker({ dishes, value, onChange }) {
  const toggle = (id) =>
    onChange((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]))

  return (
    <div className="dish-picker">
      {COURSES.map((c) => {
        const opciones = dishes.filter((d) => d.course === c.id)
        if (opciones.length === 0) return null
        return (
          <div className="dish-course" key={c.id}>
            <span className="dish-course-label">{c.label}</span>
            <div className="chips" role="group" aria-label={c.label}>
              {opciones.map((d) => {
                const on = value.includes(d.id)
                return (
                  <button
                    key={d.id}
                    type="button"
                    className={on ? 'chip chip-active' : 'chip'}
                    aria-pressed={on}
                    onClick={() => toggle(d.id)}
                  >
                    {d.name}
                  </button>
                )
              })}
            </div>
          </div>
        )
      })}
    </div>
  )
}

export default function EventForm({ onDone }) {
  const { events, dishes, createEvent, today, canSeeMoney } = useInventory()

  const tipos = [...new Set([...EVENT_TYPES, ...events.map((e) => e.eventType).filter(Boolean)])]

  const [clientName, setClientName] = useState('')
  const [tipo, setTipo] = useState(tipos[0])
  const [tipoNuevo, setTipoNuevo] = useState('')
  const [dishIds, setDishIds] = useState([])
  const [date, setDate] = useState(today)
  const [startTime, setStartTime] = useState('20:00')
  const [guestCount, setGuestCount] = useState('')
  const [contactName, setContactName] = useState('')
  const [contactPhone, setContactPhone] = useState('')
  const [contactEmail, setContactEmail] = useState('')
  const [price, setPrice] = useState('')
  const [priceMode, setPriceMode] = useState('perGuest')
  const [eventCosts, setEventCosts] = useState('')
  const [notes, setNotes] = useState('')
  const [status, setStatus] = useState('confirmed')

  const guests = Math.floor(toNumber(guestCount))

  const priceValue = Math.round(toNumber(price))
  const perGuest =
    priceMode === 'total' && guests > 0 ? Math.round(priceValue / guests) : priceValue
  const totalEvento = perGuest * guests

  const eventType = tipo === OTRO ? tipoNuevo.trim() : tipo

  const sameDay = events.filter((e) => e.date === date)
  const overCapacity = guests > HALL_CAPACITY
  const inThePast = date && date < today

  const valid = clientName.trim().length > 0 && date && guests > 0 && eventType.length > 0

  const submit = () => {
    if (!valid) return
    createEvent({
      clientName,
      eventType,
      dishIds,
      date,
      startTime,
      guestCount: guests,
      contactName,
      contactPhone,
      contactEmail,
      pricePerGuest: perGuest,
      eventCosts: Math.round(toNumber(eventCosts)),
      notes,
      status
    })
    onDone?.()
  }

  const elegidos = dishes.filter((d) => dishIds.includes(d.id))

  return (
    <div className="form-panel">
      <div className="form-head">
        <div>
          <h3>Nuevo evento</h3>
          <p>{date ? formatDate(date) : 'Elegí una fecha'}</p>
        </div>
      </div>

      <div className="form-grid">
        <label className="field">
          <span className="field-label">Cliente</span>
          <input
            className="input"
            type="text"
            value={clientName}
            placeholder="Ej: Familia Soto"
            onChange={(e) => setClientName(e.target.value)}
          />
        </label>

        <label className="field">
          <span className="field-label">Contacto</span>
          <input
            className="input"
            type="text"
            value={contactName}
            placeholder="Nombre"
            onChange={(e) => setContactName(e.target.value)}
          />
        </label>

        <label className="field">
          <span className="field-label">Teléfono</span>
          <input
            className="input"
            type="tel"
            value={contactPhone}
            placeholder="+56 9 ..."
            onChange={(e) => setContactPhone(e.target.value)}
          />
        </label>

        <Field label="Tipo de evento">
          <Select
            value={tipo}
            onChange={setTipo}
            options={[...tipos.map((t) => ({ value: t, label: t })), { value: OTRO, label: 'Otro (escribir)' }]}
            label="Tipo de evento"
          />
        </Field>

        {tipo === OTRO && (
          <label className="field">
            <span className="field-label">Nombre del tipo</span>
            <input
              className="input"
              type="text"
              value={tipoNuevo}
              placeholder="Bautizo, aniversario..."
              onChange={(e) => setTipoNuevo(e.target.value)}
            />
          </label>
        )}

        <Field
          label="Fecha"
          warn={
            <>
              {sameDay.length > 0 && (
                <span className="field-warn field-warn-strong">
                  Ya hay {sameDay.length === 1 ? 'un evento' : sameDay.length + ' eventos'} ese día:{' '}
                  {sameDay.map((e) => e.clientName).join(' · ')}. El salón es uno solo.
                </span>
              )}
              {inThePast && (
                <span className="field-warn">Esta fecha ya pasó: entra como evento realizado.</span>
              )}
            </>
          }
        >
          <DatePicker value={date} onChange={setDate} label="Fecha del evento" />
        </Field>

        <Field label="Hora">
          <Select value={startTime} onChange={setStartTime} options={HORAS} label="Hora de inicio" />
        </Field>

        <div className="field">
          <NumberField
            label="Personas"
            value={guestCount}
            onChange={setGuestCount}
            placeholder="0"
            stepper
          />
          {overCapacity && (
            <span className="field-warn">Supera la capacidad del salón ({HALL_CAPACITY}).</span>
          )}
        </div>

        <Field label="Estado">
          <Segmented options={ESTADOS} value={status} onChange={setStatus} label="Estado" />
        </Field>

        <label className="field">
          <span className="field-label">Correo</span>
          <input
            className="input"
            type="email"
            value={contactEmail}
            placeholder="cliente@correo.cl"
            onChange={(e) => setContactEmail(e.target.value)}
          />
        </label>

        <Field label="Menú que eligió el cliente" wide>
          <DishPicker dishes={dishes} value={dishIds} onChange={setDishIds} />
        </Field>

        {canSeeMoney && (
          <>
            <NumberField label="Valor" value={price} onChange={setPrice} prefix="$" placeholder="0" />

            <Field label="El valor es">
              <Segmented
                options={MODOS_PRECIO}
                value={priceMode}
                onChange={setPriceMode}
                label="El valor es"
              />
            </Field>

            <NumberField
              label="Gastos del evento"
              value={eventCosts}
              onChange={setEventCosts}
              prefix="$"
              placeholder="0"
              hint="Personal, música, decoración"
            />
          </>
        )}

        <label className="field wide">
          <span className="field-label">Notas</span>
          <input
            className="input"
            type="text"
            value={notes}
            placeholder="Pedidos especiales, horarios, lo que traiga el cliente"
            onChange={(e) => setNotes(e.target.value)}
          />
        </label>
      </div>

      <div className="form-foot">
        <div className="form-total">
          <span>
            {eventType || 'Sin tipo'}
            {guests > 0 && ' · ' + guests + ' personas'}
            {' · '}
            {elegidos.length === 0
              ? 'sin platos elegidos'
              : elegidos.length + (elegidos.length === 1 ? ' plato' : ' platos')}
            {canSeeMoney && perGuest > 0 && guests > 0 && ' · ' + clp(perGuest) + ' c/u'}
          </span>
          {canSeeMoney && <strong>{totalEvento > 0 ? clp(totalEvento) : '—'}</strong>}
        </div>
        <div className="form-actions">
          <button type="button" className="btn btn-ghost" onClick={() => onDone?.()}>
            Cancelar
          </button>
          <button type="button" className="btn btn-primary" disabled={!valid} onClick={submit}>
            Agendar evento
          </button>
        </div>
      </div>
    </div>
  )
}
