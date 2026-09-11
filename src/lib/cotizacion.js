import { FIRST_QUOTE_NUMBER } from '../data/config.js'
import { COURSES } from '../data/setups.js'
import { renderDocument, money, dmy, slug } from './pdfBase.js'

const COL = [
  { t: 'DESCRIPCIÓN', w: 78, a: 'left' },
  { t: 'CANTIDAD', w: 26, a: 'right' },
  { t: 'DETALLE', w: 26, a: 'left' },
  { t: 'VALOR UNIT.', w: 26, a: 'right' },
  { t: 'TOTAL', w: 29.9, a: 'right' }
]

const VALIDEZ_DIAS = 15

const sumarDias = (iso, dias) => {
  const [y, m, d] = iso.split('-').map(Number)
  const f = new Date(y, m - 1, d + dias)
  return (
    f.getFullYear() +
    '-' +
    String(f.getMonth() + 1).padStart(2, '0') +
    '-' +
    String(f.getDate()).padStart(2, '0')
  )
}

export const nextQuoteNumber = (events) =>
  Math.max(FIRST_QUOTE_NUMBER - 1, ...events.map((e) => e.quoteNumber ?? 0)) + 1

export async function generarCotizacion({ event, setupById, docNumber, logo, issuedAt }) {
  const emitida = issuedAt ?? event.date
  const vence = sumarDias(emitida, VALIDEZ_DIAS)
  const tipo = event.eventType ?? ''
  const personas = event.guestCount.toLocaleString('es-CL') + ' personas'
  const neto = event.guestCount * event.pricePerGuest
  const platos = (event.dishIds ?? []).map((id) => setupById?.[id]).filter(Boolean)

  const rows = [
    {
      cells: [
        'Arriendo de salón y servicio de banquetería' + (tipo ? ' - ' + tipo.toLowerCase() : ''),
        personas,
        'Por persona',
        money(event.pricePerGuest),
        money(neto)
      ]
    }
  ]

  for (const curso of COURSES) {
    const delCurso = platos.filter((p) => p.course === curso.id)
    if (delCurso.length === 0) continue
    rows.push({
      cells: [curso.label + ': ' + delCurso.map((p) => p.name).join(', '), personas, 'Incluido', '', '']
    })
  }

  const { doc, iva, total } = await renderDocument({
    title: 'COTIZACIÓN',
    docNumber,
    issuedAt: emitida,
    logo,
    fields: [
      ['Señor(es)', event.clientName],
      ['Evento', tipo || '-'],
      ['Contacto', event.contactName],
      ['Fecha evento', dmy(event.date) + (event.startTime ? '  ' + event.startTime + ' hrs' : '')],
      ['Teléfono', event.contactPhone],
      ['Email', event.contactEmail]
    ],
    columns: COL,
    rows,
    observations: [
      'EVENTO: ' + (tipo ? tipo.toUpperCase() + ' ' : '') + 'PARA ' + personas.toUpperCase(),
      'FECHA: ' + dmy(event.date) + (event.startTime ? '  DESDE LAS ' + event.startTime : ''),
      'VALOR POR PERSONA: ' + money(event.pricePerGuest),
      '',
      'VALIDEZ DE PRECIO ' + VALIDEZ_DIAS + ' DÍAS (HASTA EL ' + dmy(vence) + ')'
    ],
    neto,
    legal: 'Documento sujeto a disponibilidad de fecha.'
  })

  return {
    doc,
    filename: 'cotizacion-' + docNumber + '-' + slug(event.clientName) + '.pdf',
    neto,
    iva,
    total,
    vence
  }
}

export async function descargarCotizacion(params) {
  const { doc, filename, total, vence } = await generarCotizacion(params)
  doc.save(filename)
  return { filename, total, vence }
}
