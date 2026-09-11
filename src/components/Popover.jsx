import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react'
import { createPortal } from 'react-dom'

const GAP = 4
const MARGIN = 8

export function usePopover() {
  const [open, setOpen] = useState(false)
  const [pos, setPos] = useState(null)
  const anchor = useRef(null)
  const panel = useRef(null)

  const place = useCallback(() => {
    const r = anchor.current?.getBoundingClientRect()
    if (!r) return
    const w = panel.current?.offsetWidth ?? r.width
    const h = panel.current?.offsetHeight ?? 0
    const abajo = window.innerHeight - r.bottom
    const arriba = h > 0 && abajo < h + MARGIN && r.top > abajo
    setPos({
      top: arriba ? Math.max(MARGIN, r.top - h - GAP) : r.bottom + GAP,
      left: Math.max(MARGIN, Math.min(r.left, window.innerWidth - w - MARGIN)),
      minWidth: r.width
    })
  }, [])

  useLayoutEffect(() => {
    if (open) place()
    else setPos(null)
  }, [open, place])

  useEffect(() => {
    if (!open) return
    const fuera = (e) => {
      if (anchor.current?.contains(e.target) || panel.current?.contains(e.target)) return
      setOpen(false)
    }
    const escape = (e) => {
      if (e.key !== 'Escape') return
      setOpen(false)
      anchor.current?.focus()
    }
    document.addEventListener('pointerdown', fuera)
    document.addEventListener('keydown', escape)
    window.addEventListener('resize', place)
    window.addEventListener('scroll', place, true)
    return () => {
      document.removeEventListener('pointerdown', fuera)
      document.removeEventListener('keydown', escape)
      window.removeEventListener('resize', place)
      window.removeEventListener('scroll', place, true)
    }
  }, [open, place])

  return { open, setOpen, anchor, panel, pos, place }
}

export function PopoverPanel({ pop, className, children, ...rest }) {
  if (!pop.open) return null
  return createPortal(
    <div
      ref={pop.panel}
      className={'pop' + (className ? ' ' + className : '')}
      style={{
        top: pop.pos?.top ?? -9999,
        left: pop.pos?.left ?? -9999,
        minWidth: pop.pos?.minWidth,
        visibility: pop.pos ? 'visible' : 'hidden'
      }}
      {...rest}
    >
      {children}
    </div>,
    document.body
  )
}
