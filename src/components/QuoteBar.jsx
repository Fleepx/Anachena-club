import { useState } from 'react'
import { useInventory } from '../store/store.jsx'
import { descargarCotizacion, nextQuoteNumber } from '../lib/cotizacion.js'
import { clp, formatDate } from '../lib/inventory.js'
import NumberField, { toNumber } from './NumberField.jsx'
import { usePopover, PopoverPanel } from './Popover.jsx'
import { Icon } from './icons.jsx'

export default function QuoteBar({ event }) {
  const { events, setupById, today, eventPatch } = useInventory()
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState(null)
  const [price, setPrice] = useState('')

  const docNumber = event.quoteNumber ?? nextQuoteNumber(events)

  if (!event.pricePerGuest) {
    const value = Math.round(toNumber(price))
    const guardar = () => value > 0 && eventPatch(event.id, { pricePerGuest: value })
    return (
      <div className="quote-bar quote-bar-empty">
        <div className="quote-price">
          <NumberField
            label="Valor por persona"
            value={price}
            onChange={setPrice}
            prefix="$"
            placeholder="0"
            hint="Este evento no tiene valor. Cargalo para poder cotizar"
            onEnter={guardar}
          />
        </div>
        <div className="quote-sum">
          <span>{event.guestCount} personas</span>
          <strong>{value > 0 ? clp(value * event.guestCount) : '—'}</strong>
        </div>
        <div className="quote-actions">
          <button type="button" className="btn btn-primary" disabled={value <= 0} onClick={guardar}>
            Guardar valor
          </button>
        </div>
      </div>
    )
  }

  const total = event.pricePerGuest * event.guestCount

  const emitir = async () => {
    setBusy(true)
    setError(null)
    try {
      await descargarCotizacion({ event, setupById, docNumber, issuedAt: today })
      if (!event.quoteNumber) eventPatch(event.id, { quoteNumber: docNumber })
    } catch {
      setError('No se pudo generar la cotización. Intentá de nuevo.')
    } finally {
      setBusy(false)
    }
  }

  const correo = {
    to: event.contactEmail ?? '',
    asunto: `Cotización N° ${docNumber} — ${event.eventType ?? 'evento'} ${formatDate(event.date)}`,
    cuerpo: [
      `Estimado/a ${event.contactName || event.clientName}:`,
      '',
      `Adjunto la cotización N° ${docNumber} por el evento del ${formatDate(event.date)}`,
      `para ${event.guestCount} personas.`,
      '',
      `Valor por persona: ${clp(event.pricePerGuest)}`,
      `Total neto: ${clp(total)}`,
      '',
      'Quedamos atentos.',
      '',
      'Club de Eventos Anachena'
    ].join('\n')
  }

  return (
    <div className="quote-bar">
      <div className="quote-sum">
        <span>
          {event.quoteNumber ? `Cotización N° ${event.quoteNumber} · ` : ''}
          {event.guestCount} personas × {clp(event.pricePerGuest)}
        </span>
        <strong>{clp(total)}</strong>
      </div>
      <div className="quote-actions">
        <MailMenu correo={correo} onPdf={emitir} />
        <button type="button" className="btn btn-primary" disabled={busy} onClick={emitir}>
          {busy ? 'Generando...' : 'Descargar cotización'}
        </button>
      </div>
      {error && <p className="error-line">{error}</p>}
    </div>
  )
}

const enc = encodeURIComponent

const DESTINOS = [
  {
    id: 'gmail',
    label: 'Gmail',
    url: (c) => `https://mail.google.com/mail/?view=cm&fs=1&to=${enc(c.to)}&su=${enc(c.asunto)}&body=${enc(c.cuerpo)}`
  },
  {
    id: 'outlook',
    label: 'Outlook',
    url: (c) =>
      `https://outlook.live.com/mail/0/deeplink/compose?to=${enc(c.to)}&subject=${enc(c.asunto)}&body=${enc(c.cuerpo)}`
  },
  {
    id: 'app',
    label: 'Programa de correo del equipo',
    url: (c) => `mailto:${c.to}?subject=${enc(c.asunto)}&body=${enc(c.cuerpo)}`
  }
]

function MailMenu({ correo, onPdf }) {
  const pop = usePopover()
  const [copiado, setCopiado] = useState(false)

  const abrir = (d) => {
    if (d.id === 'app') window.location.href = d.url(correo)
    else window.open(d.url(correo), '_blank', 'noopener')
    pop.setOpen(false)
    onPdf()
  }

  const copiar = async () => {
    try {
      await navigator.clipboard.writeText(
        (correo.to ? 'Para: ' + correo.to + '\n' : '') + 'Asunto: ' + correo.asunto + '\n\n' + correo.cuerpo
      )
      setCopiado(true)
      setTimeout(() => setCopiado(false), 2500)
    } catch {
      setCopiado(false)
    }
    pop.setOpen(false)
    onPdf()
  }

  return (
    <>
      <button
        ref={pop.anchor}
        type="button"
        className={pop.open ? 'btn btn-ghost btn-icon-left btn-on' : 'btn btn-ghost btn-icon-left'}
        aria-haspopup="menu"
        aria-expanded={pop.open}
        onClick={() => pop.setOpen(!pop.open)}
      >
        <Icon name="envelope" />
        {copiado ? 'Texto copiado' : 'Preparar correo'}
      </button>
      <PopoverPanel pop={pop} className="menu-pop" role="menu" aria-label="Preparar correo">
        {!correo.to && <p className="menu-note">El evento no tiene correo cargado: el destinatario queda vacío.</p>}
        {DESTINOS.map((d) => (
          <button key={d.id} type="button" role="menuitem" className="menu-item" onClick={() => abrir(d)}>
            {d.label}
          </button>
        ))}
        <button type="button" role="menuitem" className="menu-item" onClick={copiar}>
          Copiar el texto
        </button>
        <p className="menu-note">La cotización se descarga para adjuntarla.</p>
      </PopoverPanel>
    </>
  )
}
