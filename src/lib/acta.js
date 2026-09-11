import { renderDocument, money, dmy, unitLabel, slug } from './pdfBase.js'

const REASON = { broken: 'Rota', missing: 'Extraviada' }

const COL = [
  { t: 'ITEM', w: 78, a: 'left' },
  { t: 'CANTIDAD', w: 24, a: 'right' },
  { t: 'ESTADO', w: 28, a: 'left' },
  { t: 'VALOR UNIT.', w: 26, a: 'right' },
  { t: 'TOTAL', w: 29.9, a: 'right' }
]

const contactOf = (event) => ({
  name: event.contactName?.trim() || 'Sin registrar',
  phone: event.contactPhone?.trim() || 'Sin registrar'
})

export async function generarActaCobro({ event, report, itemById, setupById, docNumber, logo, issuedAt }) {
  const contact = contactOf(event)

  const lines = report.lines
    .map((l) => ({ ...l, item: itemById[l.itemId] }))
    .filter((l) => l.item)

  const neto = lines.reduce((sum, l) => sum + l.qty * l.item.unitCost, 0)

  const { doc, iva, total } = await renderDocument({
    title: 'ACTA DE COBRO',
    docNumber,
    issuedAt: issuedAt ?? report.closedAt,
    logo,
    fields: [
      ['Señor(es)', event.clientName],
      ['Evento', event.eventType || '-'],
      ['Contacto', contact.name],
      ['Fecha evento', dmy(event.date)],
      ['Teléfono', contact.phone],
      ['Asistentes', event.guestCount + ' personas']
    ],
    columns: COL,
    rows: lines.map((l) => ({
      cells: [
        l.item.name,
        unitLabel(l.qty, l.item.unit),
        REASON[l.reason] ?? l.reason,
        money(l.item.unitCost),
        money(l.qty * l.item.unitCost)
      ]
    })),
    observations: [
      'RESPONSABLE: ' + contact.name.toUpperCase(),
      'TELÉFONO: ' + contact.phone,
      '',
      'EVENTO REALIZADO EL ' + dmy(event.date),
      '',
      'DETALLE DE ESPECIES ROTAS Y EXTRAVIADAS',
      'CONSTATADAS AL CIERRE DEL EVENTO.'
    ],
    neto,
    legal:
      'Documento emitido para constancia de las especies dañadas o no devueltas. El cobro queda sujeto a lo acordado con el cliente.'
  })

  return { doc, filename: 'acta-cobro-' + docNumber + '-' + slug(event.clientName) + '.pdf', neto, iva, total }
}

export async function descargarActa(params) {
  const { doc, filename } = await generarActaCobro(params)
  doc.save(filename)
  return filename
}
