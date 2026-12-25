import { useEffect, useRef, useState } from 'react'
import { getVirtualRange } from '../utils/virtualRange'

/**
 * Bir qatorli gorizontal virtual ro'yxat: elementlar sig'masa yonga scroll bo'ladi,
 * faqat ko'rinadigan elementlar DOMga chiqadi. Sichqoncha g'ildiragi ham yonga suradi.
 */
function HScrollList({ items, itemWidth = 220, gap = 6, height = 34, renderItem, getKey, empty, label }) {
  const boxRef = useRef(null)
  const [scrollLeft, setScrollLeft] = useState(0)
  const [width, setWidth] = useState(800)
  const step = itemWidth + gap

  useEffect(() => {
    const box = boxRef.current
    if (!box) return undefined
    const observer = new ResizeObserver(([entry]) => setWidth(entry.contentRect.width))
    observer.observe(box)
    // Vertikal g'ildirakni gorizontal siljishga aylantirish
    const onWheel = (event) => {
      if (Math.abs(event.deltaY) <= Math.abs(event.deltaX) || box.scrollWidth <= box.clientWidth) return
      event.preventDefault()
      box.scrollLeft += event.deltaY
    }
    box.addEventListener('wheel', onWheel, { passive: false })
    return () => {
      observer.disconnect()
      box.removeEventListener('wheel', onWheel)
    }
  }, [items.length])

  if (items.length === 0) {
    return <div className="ui-hscroll ui-hscroll--empty">{empty}</div>
  }

  const total = items.length * step - gap
  const { start, end } = getVirtualRange({
    scrollTop: scrollLeft,
    height: width,
    rowHeight: step,
    count: items.length,
    overscan: 4,
  })
  const canLeft = scrollLeft > 2
  const canRight = scrollLeft + width < total - 2
  const page = (direction) => boxRef.current?.scrollBy({ left: direction * width * 0.8, behavior: 'smooth' })

  return (
    <div className="ui-hscroll-wrap">
      {canLeft && (
        <button type="button" className="ui-hscroll__nav ui-hscroll__nav--left" onClick={() => page(-1)} aria-label="Chapga">
          ‹
        </button>
      )}
      <div
        ref={boxRef}
        className="ui-hscroll"
        style={{ height: height + 10 }}
        onScroll={(event) => setScrollLeft(event.currentTarget.scrollLeft)}
        role="listbox"
        aria-label={label}
        aria-multiselectable="true"
      >
        <div className="ui-hscroll__track" style={{ width: total, height }}>
          {items.slice(start, end).map((item, offset) => {
            const index = start + offset
            return (
              <div
                key={getKey ? getKey(item) : index}
                className="ui-hscroll__item"
                style={{ left: index * step, width: itemWidth, height }}
              >
                {renderItem(item, index)}
              </div>
            )
          })}
        </div>
      </div>
      {canRight && (
        <button type="button" className="ui-hscroll__nav ui-hscroll__nav--right" onClick={() => page(1)} aria-label="O'ngga">
          ›
        </button>
      )}
    </div>
  )
}

export default HScrollList
