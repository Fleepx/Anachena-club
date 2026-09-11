import { useEffect, useRef, useState } from 'react'
import { usePopover, PopoverPanel } from './Popover.jsx'
import { Icon } from './icons.jsx'
import { monthGrid, monthKey, monthLabel, nextMonth, realToday, WEEKDAYS } from '../lib/inventory.js'

const toDate = (iso) => {
  const [y, m, d] = iso.split('-').map(Number)
  return new Date(y, m - 1, d)
}

const toIso = (f) =>
  f.getFullYear() + '-' + String(f.getMonth() + 1).padStart(2, '0') + '-' + String(f.getDate()).padStart(2, '0')

const addDays = (iso, n) => {
  const f = toDate(iso)
  f.setDate(f.getDate() + n)
  return toIso(f)
}

const prevMonth = (key) => {
  const [y, m] = key.split('-').map(Number)
  const f = new Date(y, m - 2, 1)
  return f.getFullYear() + '-' + String(f.getMonth() + 1).padStart(2, '0')
}

const largo = (iso) =>
  toDate(iso).toLocaleDateString('es-CL', { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })

export default function DatePicker({ value, onChange, label, size, id }) {
  const pop = usePopover()
  const [view, setView] = useState(monthKey(value))
  const [foco, setFoco] = useState(value)
  const grid = useRef(null)
  const hoy = realToday()

  useEffect(() => {
    if (!pop.open) return
    setView(monthKey(value))
    setFoco(value)
  }, [pop.open, value])

  const visible = pop.open && Boolean(pop.pos)

  useEffect(() => {
    if (!visible) return
    grid.current?.querySelector(`[data-iso="${foco}"]`)?.focus()
  }, [visible, foco, view])

  const mover = (iso) => {
    setFoco(iso)
    setView(monthKey(iso))
  }

  const elegir = (iso) => {
    onChange(iso)
    pop.setOpen(false)
    pop.anchor.current?.focus()
  }

  const onKeyDown = (e) => {
    const pasos = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }
    if (pasos[e.key]) {
      e.preventDefault()
      mover(addDays(foco, pasos[e.key]))
    } else if (e.key === 'PageUp' || e.key === 'PageDown') {
      e.preventDefault()
      mover(addDays(foco, e.key === 'PageUp' ? -30 : 30))
    } else if (e.key === 'Escape') {
      e.preventDefault()
      pop.setOpen(false)
      pop.anchor.current?.focus()
    }
  }

  return (
    <>
      <button
        ref={pop.anchor}
        id={id}
        type="button"
        className={['sel', 'date-btn', size === 'sm' && 'sel-sm', pop.open && 'sel-open']
          .filter(Boolean)
          .join(' ')}
        aria-haspopup="dialog"
        aria-expanded={pop.open}
        aria-label={label ? label + ': ' + largo(value) : undefined}
        onClick={() => pop.setOpen(!pop.open)}
      >
        <Icon name="calendar" className="icon sel-caret" />
        <span className="sel-value">{largo(value)}</span>
      </button>
      <PopoverPanel pop={pop} className="cal-pop" role="dialog" aria-label={label ?? 'Elegir fecha'}>
        <div className="cal-pop-head">
          <button
            type="button"
            className="icon-btn"
            aria-label="Mes anterior"
            onClick={() => setView(prevMonth(view))}
          >
            <Icon name="caretLeft" />
          </button>
          <strong>{monthLabel(view)}</strong>
          <button
            type="button"
            className="icon-btn"
            aria-label="Mes siguiente"
            onClick={() => setView(nextMonth(view))}
          >
            <Icon name="caretRight" />
          </button>
        </div>
        <div className="cal-pop-grid" role="grid" ref={grid} onKeyDown={onKeyDown}>
          {WEEKDAYS.map((d, i) => (
            <span key={i} className="cal-pop-wd" aria-hidden="true">
              {d}
            </span>
          ))}
          {monthGrid(view).map((c, i) =>
            c ? (
              <button
                key={c.iso}
                type="button"
                data-iso={c.iso}
                tabIndex={c.iso === foco ? 0 : -1}
                aria-pressed={c.iso === value}
                aria-label={largo(c.iso)}
                className={[
                  'cal-pop-day',
                  c.iso === value && 'cal-pop-day-on',
                  c.iso === hoy && 'cal-pop-day-today'
                ]
                  .filter(Boolean)
                  .join(' ')}
                onClick={() => elegir(c.iso)}
              >
                {c.day}
              </button>
            ) : (
              <span key={'v' + i} />
            )
          )}
        </div>
        <div className="cal-pop-foot">
          <button type="button" className="link-btn" onClick={() => elegir(hoy)}>
            Hoy
          </button>
        </div>
      </PopoverPanel>
    </>
  )
}
