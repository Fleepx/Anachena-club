import { useEffect, useId, useRef, useState } from 'react'
import { usePopover, PopoverPanel } from './Popover.jsx'
import { Icon } from './icons.jsx'

export default function Select({
  value,
  onChange,
  options,
  label,
  id,
  placeholder = 'Elegí una opción',
  size,
  className
}) {
  const pop = usePopover()
  const listId = useId()
  const [active, setActive] = useState(-1)
  const list = useRef(null)
  const buscado = useRef({ texto: '', hasta: 0 })

  const idx = options.findIndex((o) => o.value === value)
  const actual = options[idx]

  const abrir = () => {
    setActive(idx >= 0 ? idx : 0)
    pop.setOpen(true)
  }

  const elegir = (o) => {
    onChange(o.value)
    pop.setOpen(false)
    pop.anchor.current?.focus()
  }

  useEffect(() => {
    if (!pop.open) return
    list.current?.querySelector('[data-active="true"]')?.scrollIntoView({ block: 'nearest' })
  }, [pop.open, active])

  const onKeyDown = (e) => {
    if (!pop.open) {
      if (['ArrowDown', 'ArrowUp', 'Enter', ' '].includes(e.key)) {
        e.preventDefault()
        abrir()
      }
      return
    }
    if (e.key === 'ArrowDown') {
      e.preventDefault()
      setActive((a) => Math.min(options.length - 1, a + 1))
    } else if (e.key === 'ArrowUp') {
      e.preventDefault()
      setActive((a) => Math.max(0, a - 1))
    } else if (e.key === 'Home') {
      e.preventDefault()
      setActive(0)
    } else if (e.key === 'End') {
      e.preventDefault()
      setActive(options.length - 1)
    } else if (e.key === 'Enter' || e.key === ' ') {
      e.preventDefault()
      if (options[active]) elegir(options[active])
    } else if (e.key === 'Escape') {
      e.preventDefault()
      pop.setOpen(false)
    } else if (e.key === 'Tab') {
      pop.setOpen(false)
    } else if (e.key.length === 1) {
      const ahora = Date.now()
      const texto = (ahora < buscado.current.hasta ? buscado.current.texto : '') + e.key.toLowerCase()
      buscado.current = { texto, hasta: ahora + 700 }
      const i = options.findIndex((o) => String(o.label).toLowerCase().startsWith(texto))
      if (i >= 0) setActive(i)
    }
  }

  return (
    <>
      <button
        ref={pop.anchor}
        id={id}
        type="button"
        className={['sel', size === 'sm' && 'sel-sm', pop.open && 'sel-open', className]
          .filter(Boolean)
          .join(' ')}
        aria-haspopup="listbox"
        aria-expanded={pop.open}
        aria-controls={pop.open ? listId : undefined}
        aria-label={label}
        onClick={() => (pop.open ? pop.setOpen(false) : abrir())}
        onKeyDown={onKeyDown}
      >
        <span className={actual ? 'sel-value' : 'sel-value sel-placeholder'}>
          {actual ? actual.label : placeholder}
        </span>
        <Icon name="caretDown" className="icon sel-caret" />
      </button>
      <PopoverPanel pop={pop} className="sel-pop">
        <ul ref={list} id={listId} role="listbox" aria-label={label} className="sel-list">
          {options.map((o, i) => {
            const elegido = o.value === value
            return (
              <li
                key={String(o.value)}
                role="option"
                aria-selected={elegido}
                data-active={i === active}
                className={
                  'sel-opt' + (i === active ? ' sel-opt-active' : '') + (elegido ? ' sel-opt-on' : '')
                }
                onPointerEnter={() => setActive(i)}
                onClick={() => elegir(o)}
              >
                <span className="sel-opt-text">
                  {o.label}
                  {o.hint && <span className="sel-hint">{o.hint}</span>}
                </span>
                {elegido && <Icon name="check" className="icon sel-check" />}
              </li>
            )
          })}
        </ul>
      </PopoverPanel>
    </>
  )
}
