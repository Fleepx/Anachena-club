import { company, VAT_RATE } from '../data/config.js'

export const TINTA = [51, 51, 51]
export const ROJO = [204, 0, 0]
export const FONDO = [249, 249, 249]

export const M = 15
export const AN = 185.9

const Y_BLOQUES = 184
const LOGO_W = 34
const LOGO_H = 27.7
const MAX_OBS = 8

export const money = (n) => '$' + Math.round(n).toLocaleString('es-CL')

export const dmy = (iso) => {
  const [y, m, d] = iso.split('-')
  return `${d}-${m}-${y}`
}

export const unitLabel = (qty, unit) => {
  const n = Number(qty).toLocaleString('es-CL')
  if (!unit) return n
  if (qty === 1 || unit.length <= 2 || !/^[a-záéíóúñ]+$/i.test(unit)) return n + ' ' + unit
  return n + ' ' + unit + (/[aeiou]$/i.test(unit) ? 's' : 'es')
}

export const slug = (text) =>
  String(text)
    .toLowerCase()
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')

let loader = null
export async function loadJsPDF() {
  if (!loader) {
    loader = import('jspdf').catch((err) => {
      loader = null
      throw err
    })
  }
  const mod = await loader
  return mod.jsPDF
}

let logoCache = null
export async function loadLogo() {
  if (!logoCache) {
    logoCache = import('../assets/brand/logo-pdf.png?inline').catch((err) => {
      logoCache = null
      throw err
    })
  }
  try {
    return (await logoCache).default
  } catch {
    return null
  }
}

export async function renderDocument({
  title,
  docNumber,
  issuedAt,
  fields,
  columns,
  rows,
  observations,
  neto,
  legal,
  logo
}) {
  const JsPDF = await loadJsPDF()
  const logoData = logo !== undefined ? logo : await loadLogo()
  const doc = new JsPDF({ unit: 'mm', format: 'letter' })

  const tinta = () => {
    doc.setTextColor(...TINTA)
    doc.setDrawColor(...TINTA)
  }
  tinta()

  const xCol = []
  columns.reduce((acc, c, i) => {
    xCol[i] = acc
    return acc + c.w
  }, M)
  const px = (i) => (columns[i].a === 'right' ? xCol[i] + columns[i].w - 2 : xCol[i] + 2)

  const ajustar = (txt, ancho, size, min) => {
    let s = size
    doc.setFontSize(s)
    while (doc.getTextWidth(txt) > ancho && s > min) {
      s -= 0.2
      doc.setFontSize(s)
    }
  }

  const xDatos = logoData ? M + LOGO_W + 8 : M
  const bw = 58
  const bx = M + AN - bw

  if (logoData) doc.addImage(logoData, 'PNG', M, 14, LOGO_W, LOGO_H, undefined, 'SLOW')

  tinta()
  const anchoDatos = bx - xDatos - 4
  const linea = (txt, yy, size, estilo) => {
    doc.setFont('helvetica', estilo)
    ajustar(txt, anchoDatos, size, 5.5)
    doc.text(txt, xDatos, yy)
  }

  linea(company.name, 20, 8.4, 'bold')
  linea(company.line, 25, 7.6, 'normal')
  linea(`${company.address}  ·  ${company.phone}`, 29.5, 7.6, 'normal')
  linea(`${company.email}  ·  ${company.web}`, 34, 7.6, 'normal')

  doc.setDrawColor(...ROJO).setLineWidth(0.5)
  doc.rect(bx, 15, bw, 20)
  doc.setTextColor(...ROJO).setFont('helvetica', 'bold').setFontSize(8)
  doc.text(company.rut, bx + bw / 2, 21, { align: 'center' })
  doc.setFontSize(12)
  doc.text(title, bx + bw / 2, 27.5, { align: 'center' })
  doc.setFontSize(10)
  doc.text('N ' + docNumber, bx + bw / 2, 33, { align: 'center' })

  tinta()
  doc.setLineWidth(0.3)
  doc.rect(bx, 37, bw, 7)
  doc.setFont('helvetica', 'normal').setFontSize(8)
  doc.text('Fecha de emisión: ' + dmy(issuedAt), bx + bw / 2, 41.6, { align: 'center' })

  let y = 50
  doc.setLineWidth(0.3).rect(M, y, AN, 20)

  fields.forEach(([label, valor], i) => {
    const cx = i % 2 === 0 ? M + 3 : M + 100
    const cy = y + 6 + Math.floor(i / 2) * 6
    const texto = String(valor || '-')
    const ancho = (i % 2 === 0 ? M + 97 : M + AN - 2) - (cx + 22)
    doc.setFont('helvetica', 'bold').setFontSize(8.2).text(label, cx, cy)
    doc.setFont('helvetica', 'normal')
    ajustar(texto, ancho, 8.2, 6)
    doc.text(texto, cx + 22, cy)
  })

  y += 26

  const encabezado = () => {
    doc.setFillColor(...FONDO).setLineWidth(0.3)
    columns.forEach((c, i) => doc.rect(xCol[i], y, c.w, 7, 'FD'))
    doc.setFont('helvetica', 'bold').setFontSize(7.8)
    columns.forEach((c, i) => doc.text(c.t, px(i), y + 4.6, { align: c.a }))
    y += 7
  }

  const nuevaPagina = () => {
    doc.setLineWidth(0.3).rect(M, y, AN, Y_BLOQUES - y)
    doc.addPage()
    tinta()
    doc.setFont('helvetica', 'normal').setFontSize(7.6)
    doc.text(title + ' N ' + docNumber + '  ·  continuación', M, 12)
    y = 18
    encabezado()
  }

  encabezado()

  for (const row of rows) {
    doc.setFont('helvetica', 'normal').setFontSize(8)
    const nombre = doc.splitTextToSize(String(row.cells[0]), columns[0].w - 4)
    const alto = Math.max(7, 3.4 * nombre.length + 3.6)

    if (y + alto > Y_BLOQUES) nuevaPagina()

    doc.setFont('helvetica', 'normal').setFontSize(8)
    columns.forEach((c, i) => doc.rect(xCol[i], y, c.w, alto))
    doc.text(nombre, px(0), y + 4.8, { align: columns[0].a })
    row.cells.slice(1).forEach((valor, k) => {
      if (valor !== '' && valor != null) doc.text(String(valor), px(k + 1), y + 4.8, { align: columns[k + 1].a })
    })
    y += alto
  }

  if (y < Y_BLOQUES) doc.setLineWidth(0.3).rect(M, y, AN, Y_BLOQUES - y)

  const iva = Math.round(neto * VAT_RATE)
  const total = neto + iva

  const filas = [
    ['Moneda', 'PESO CHILENO', false],
    ['Monto Neto', money(neto), false],
    ['Monto Exento', money(0), false],
    ['IVA 19%', money(iva), false],
    ['Total', money(total), true]
  ]

  const yb = Y_BLOQUES + 5
  const hBloque = 7 + filas.length * 6.6
  const wObs = 110
  const wTot = AN - wObs

  doc.setLineWidth(0.3)
  doc.setFillColor(...FONDO)
  doc.rect(M, yb, wObs, 7, 'FD')
  doc.setFont('helvetica', 'bold').setFontSize(7.8)
  doc.text('OBSERVACIONES', M + 2, yb + 4.6)
  doc.rect(M, yb + 7, wObs, hBloque - 7)

  doc.setFont('helvetica', 'normal').setFontSize(7.6)
  const obs = observations
    .flatMap((l) => (l ? doc.splitTextToSize(l, wObs - 4) : ['']))
    .slice(0, MAX_OBS)
  obs.forEach((l, i) => {
    if (l) doc.text(l, M + 2, yb + 12 + i * 3.8)
  })

  const xt = M + wObs
  doc.setFillColor(...FONDO)
  doc.rect(xt, yb, wTot, 7, 'FD')
  doc.setFont('helvetica', 'bold').setFontSize(7.8)
  doc.text('RESUMEN', xt + 2, yb + 4.6)

  let yt = yb + 7
  filas.forEach(([label, valor, fuerte]) => {
    doc.rect(xt, yt, wTot, 6.6)
    doc.setFont('helvetica', fuerte ? 'bold' : 'normal').setFontSize(fuerte ? 9 : 8)
    doc.text(label, xt + 2, yt + 4.5)
    doc.text(valor, xt + wTot - 2, yt + 4.5, { align: 'right' })
    yt += 6.6
  })

  doc.setFont('helvetica', 'normal').setFontSize(6.8)
  doc.text(legal, M, yb + hBloque + 6)
  doc.text(company.web, M + AN, yb + hBloque + 6, { align: 'right' })

  const paginas = doc.getNumberOfPages()
  if (paginas > 1) {
    for (let p = 1; p <= paginas; p++) {
      doc.setPage(p)
      tinta()
      doc.setFont('helvetica', 'normal').setFontSize(6.8)
      doc.text('Página ' + p + ' de ' + paginas, M + AN, 272, { align: 'right' })
    }
  }

  return { doc, neto, iva, total }
}
