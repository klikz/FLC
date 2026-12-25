import { useEffect, useRef } from 'react'

function SignaturePad({ onChange, disabled = false }) {
  const canvasRef = useRef(null)
  const drawingRef = useRef(false)

  useEffect(() => {
    const canvas = canvasRef.current
    if (!canvas) return
    const context = canvas.getContext('2d')
    context.lineWidth = 2
    context.lineCap = 'round'
    context.strokeStyle = '#111'
  }, [])

  const point = (event) => {
    const canvas = canvasRef.current
    const rect = canvas.getBoundingClientRect()
    return {
      x: ((event.clientX - rect.left) / rect.width) * canvas.width,
      y: ((event.clientY - rect.top) / rect.height) * canvas.height,
    }
  }

  const start = (event) => {
    if (disabled) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drawingRef.current = true
    const context = event.currentTarget.getContext('2d')
    const current = point(event)
    context.beginPath()
    context.moveTo(current.x, current.y)
  }

  const move = (event) => {
    if (!drawingRef.current || disabled) return
    const context = event.currentTarget.getContext('2d')
    const current = point(event)
    context.lineTo(current.x, current.y)
    context.stroke()
  }

  const finish = (event) => {
    if (!drawingRef.current) return
    drawingRef.current = false
    event.currentTarget.toBlob((blob) => {
      onChange?.(blob ? new File([blob], `signature-${Date.now()}.png`, { type: 'image/png' }) : null)
    }, 'image/png')
  }

  const clear = () => {
    const canvas = canvasRef.current
    canvas.getContext('2d').clearRect(0, 0, canvas.width, canvas.height)
    onChange?.(null)
  }

  return (
    <div className="signature-pad">
      <canvas
        ref={canvasRef}
        width="720"
        height="220"
        aria-label="Qabul qiluvchining elektron imzosi"
        onPointerDown={start}
        onPointerMove={move}
        onPointerUp={finish}
        onPointerCancel={finish}
      />
      <button type="button" className="ghost-button" onClick={clear} disabled={disabled}>
        Imzoni tozalash
      </button>
    </div>
  )
}

export default SignaturePad
