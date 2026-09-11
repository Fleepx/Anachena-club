import { useRef } from 'react'

export default function Segmented({ options, value, onChange, label, size }) {
  const refs = useRef([])

  const onKeyDown = (e, i) => {
    if (e.key !== 'ArrowRight' && e.key !== 'ArrowLeft') return
    e.preventDefault()
    const next = (i + (e.key === 'ArrowRight' ? 1 : options.length - 1)) % options.length
    onChange(options[next].value)
    refs.current[next]?.focus()
  }

  return (
    <div className={size === 'sm' ? 'seg seg-sm' : 'seg'} role="radiogroup" aria-label={label}>
      {options.map((o, i) => {
        const on = o.value === value
        return (
          <button
            key={o.value}
            ref={(el) => (refs.current[i] = el)}
            type="button"
            role="radio"
            aria-checked={on}
            tabIndex={on ? 0 : -1}
            className={on ? 'seg-opt seg-opt-on' : 'seg-opt'}
            onClick={() => onChange(o.value)}
            onKeyDown={(e) => onKeyDown(e, i)}
          >
            {o.label}
          </button>
        )
      })}
    </div>
  )
}
