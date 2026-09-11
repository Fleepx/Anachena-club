import { useId } from 'react'
import { Icon } from './icons.jsx'

export const toNumber = (raw) => Number(String(raw ?? '').replace(',', '.')) || 0

const clean = (raw, decimals) => {
  if (!decimals) return raw.replace(/\D/g, '')
  const t = raw.replace(/\./g, ',').replace(/[^\d,]/g, '')
  const [entero, ...resto] = t.split(',')
  return resto.length ? entero + ',' + resto.join('').slice(0, 3) : entero
}

const show = (n) => String(Math.round(n * 1000) / 1000).replace('.', ',')

export default function NumberField({
  label,
  value,
  onChange,
  unit,
  prefix,
  decimals,
  stepper,
  placeholder,
  hint,
  autoFocus,
  onEnter,
  onEscape
}) {
  const id = useId()
  const n = toNumber(value)
  const step = (d) => onChange(show(Math.max(0, n + d)))

  const onKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault()
      onEnter?.()
    } else if (e.key === 'Escape') {
      onEscape?.()
    } else if (stepper && (e.key === 'ArrowUp' || e.key === 'ArrowDown')) {
      e.preventDefault()
      step(e.key === 'ArrowUp' ? 1 : -1)
    }
  }

  return (
    <div className="nf">
      <label className="nf-label" htmlFor={id}>
        {label}
      </label>
      <div className="nf-box">
        {stepper && (
          <button
            type="button"
            className="nf-step"
            aria-label="Restar uno"
            disabled={n <= 0}
            onClick={() => step(-1)}
          >
            <Icon name="minus" />
          </button>
        )}
        {prefix && <span className="nf-affix">{prefix}</span>}
        <input
          id={id}
          className="nf-input"
          type="text"
          inputMode={decimals ? 'decimal' : 'numeric'}
          autoComplete="off"
          value={value}
          placeholder={placeholder}
          autoFocus={autoFocus}
          onChange={(e) => onChange(clean(e.target.value, decimals))}
          onKeyDown={onKeyDown}
        />
        {unit && <span className="nf-affix">{unit}</span>}
        {stepper && (
          <button type="button" className="nf-step" aria-label="Sumar uno" onClick={() => step(1)}>
            <Icon name="plus" />
          </button>
        )}
      </div>
      {hint && <span className="nf-hint">{hint}</span>}
    </div>
  )
}
