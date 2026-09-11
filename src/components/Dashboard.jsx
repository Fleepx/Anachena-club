import { Fragment, useState } from 'react'
import EventForm from './EventForm.jsx'
import QuoteBar from './QuoteBar.jsx'
import { useInventory } from '../store/store.jsx'
import { belowMinimum, daysUntil, isPast, monthKey, monthLabel } from '../lib/inventory.js'
import { COURSES } from '../data/setups.js'

const toDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const cuando = (days) =>
  days === 0 ? 'Hoy' : days === 1 ? 'Mañana' : days < 7 ? 'En ' + days + ' días' : null

export default function Dashboard({ onGoTo }) {
  const { items, setupById, reportByEvent, today, events: allEvents, canEdit, isAdmin } =
    useInventory()
  const [adding, setAdding] = useState(false)

  const events = allEvents
    .filter((e) => !isPast(e, today))
    .sort((a, b) => (a.date + a.startTime).localeCompare(b.date + b.startTime))
  const toClose = allEvents.filter((e) => isPast(e, today) && !reportByEvent[e.id])

  const lowStock = belowMinimum(items)
  const totalGuests = events.reduce((s, e) => s + e.guestCount, 0)
  const esteMes = events.filter((e) => monthKey(e.date) === monthKey(today)).length

  const [ty, tm, td] = today.split('-').map(Number)
  const hoy = new Date(ty, tm - 1, td)

  const porMes = events.reduce((acc, e) => {
    const k = monthKey(e.date)
    const grupo = acc.find((g) => g.key === k)
    if (grupo) grupo.events.push(e)
    else acc.push({ key: k, events: [e] })
    return acc
  }, [])

  return (
    <>
      {isAdmin && toClose.length > 0 && (
        <button type="button" className="alert" onClick={() => onGoTo?.('breakage')}>
          <strong>
            {toClose.length}{' '}
            {toClose.length === 1 ? 'evento pasó y no tiene' : 'eventos pasaron y no tienen'} parte
            de roturas
          </strong>
          <span>
            {toClose.map((e) => e.clientName).join(' · ')} — hasta que se cierre, el stock que ves
            no es el real
          </span>
        </button>
      )}

      <section className="stats">
        <Stat value={events.length} label="Eventos próximos" />
        <Stat value={esteMes} label={'En ' + monthLabel(monthKey(today)).split(' ')[0].toLowerCase()} />
        <Stat value={totalGuests.toLocaleString('es-CL')} label="Personas agendadas" />
        <button
          type="button"
          className={'stat stat-btn' + (lowStock.length ? ' stat-warn' : ' stat-ok')}
          onClick={() => onGoTo?.('food')}
        >
          <strong className="stat-value">{lowStock.length}</strong>
          <span className="stat-label">
            Insumos bajo mínimo
            <em className="stat-hint">Ver insumos</em>
          </span>
        </button>
      </section>

      <section className="section">
        <div className="section-head section-head-row">
          <h2>Próximos eventos</h2>
          {canEdit && !adding && (
            <button type="button" className="btn btn-primary" onClick={() => setAdding(true)}>
              Nuevo evento
            </button>
          )}
        </div>

        {adding && (
          <div className="add-panel">
            <EventForm onDone={() => setAdding(false)} />
          </div>
        )}

        {events.length === 0 ? (
          <div className="ev-empty">
            <strong>No hay eventos agendados</strong>
            <p>Cuando se agende uno, acá aparece con su fecha, la cantidad de personas y el menú.</p>
          </div>
        ) : (
          porMes.map((g) => (
            <Fragment key={g.key}>
              <h3 className="ev-month">
                {monthLabel(g.key)}
                <span>
                  {g.events.length} {g.events.length === 1 ? 'evento' : 'eventos'}
                </span>
              </h3>
              <div className="ev-list">
                {g.events.map((e) => (
                  <EventCard
                    key={e.id}
                    event={e}
                    setupById={setupById}
                    days={daysUntil(e.date, hoy)}
                    showQuote={isAdmin}
                  />
                ))}
              </div>
            </Fragment>
          ))
        )}
      </section>
    </>
  )
}

function Stat({ value, label }) {
  return (
    <div className="stat">
      <strong className="stat-value">{value}</strong>
      <span className="stat-label">{label}</span>
    </div>
  )
}

function EventCard({ event, setupById, days, showQuote }) {
  const f = toDate(event.date)
  const platos = (event.dishIds ?? []).map((id) => setupById[id]).filter(Boolean)
  const de = (curso) => platos.filter((p) => p.course === curso)
  const cocktail = de('coctel')
  const menu = COURSES.filter((c) => c.id !== 'coctel')
    .map((c) => ({ curso: c.label, platos: de(c.id) }))
    .filter((c) => c.platos.length > 0)
  const pronto = cuando(days)
  const contacto = [event.contactName, event.contactPhone].filter(Boolean).join(' · ')

  return (
    <article className={'ev' + (days <= 1 ? ' ev-soon' : '')}>
      <div className="ev-date" aria-hidden="true">
        <span className="ev-wd">{f.toLocaleDateString('es-CL', { weekday: 'short' })}</span>
        <strong className="ev-day">{f.getDate()}</strong>
        <span className="ev-mon">{f.toLocaleDateString('es-CL', { month: 'short' })}</span>
      </div>

      <div className="ev-body">
        <div className="ev-top">
          <div className="ev-title">
            <h4>
              {event.clientName}
              {event.demo && <span className="tag-demo">prueba</span>}
            </h4>
            <p>
              {f.toLocaleDateString('es-CL', { weekday: 'long', day: 'numeric', month: 'long' })}
              {' · '}
              {event.startTime} hrs
              {event.eventType && ' · ' + event.eventType}
            </p>
          </div>
          <div className="ev-flags">
            {pronto && <span className="badge badge-soon">{pronto}</span>}
            {event.status === 'tentative' && <span className="badge badge-draft">Por confirmar</span>}
          </div>
        </div>

        <dl className="ev-facts">
          <div className="ev-fact ev-fact-main">
            <dt>Personas</dt>
            <dd>{event.guestCount.toLocaleString('es-CL')}</dd>
          </div>
          <div className="ev-fact ev-fact-menu">
            <dt>Menú</dt>
            <dd>
              {menu.length === 0 ? (
                <span className="ev-none">Sin platos elegidos</span>
              ) : (
                menu.map((c) => (
                  <span className="ev-course" key={c.curso}>
                    <em>{c.curso}</em> {c.platos.map((p) => p.name).join(' · ')}
                  </span>
                ))
              )}
            </dd>
          </div>
          {cocktail.length > 0 && (
            <div className="ev-fact">
              <dt>Cóctel</dt>
              <dd>{cocktail.map((p) => p.name).join(' · ')}</dd>
            </div>
          )}
          {contacto && (
            <div className="ev-fact ev-fact-wide">
              <dt>Contacto</dt>
              <dd>{contacto}</dd>
            </div>
          )}
        </dl>

        {event.notes && <p className="ev-notes">{event.notes}</p>}

        {showQuote && (
          <div className="ev-quote">
            <QuoteBar event={event} />
          </div>
        )}
      </div>
    </article>
  )
}
