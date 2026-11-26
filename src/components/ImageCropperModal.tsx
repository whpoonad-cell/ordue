import { useEffect, useRef, useState } from 'react'
import { Modal } from './ui'
import { Icon } from './Icons'

const OUTPUT_WIDTH = 1200
const OUTPUT_HEIGHT = 900
const ASPECT = OUTPUT_WIDTH / OUTPUT_HEIGHT

interface Size {
  width: number
  height: number
}

interface Offset {
  x: number
  y: number
}

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value))

export function ImageCropperModal({
  open,
  src,
  onClose,
  onSave,
}: {
  open: boolean
  src: string
  onClose: () => void
  onSave: (dataUrl: string) => void
}) {
  const frameRef = useRef<HTMLDivElement>(null)
  const imageRef = useRef<HTMLImageElement>(null)
  const dragRef = useRef<{ pointerId: number; x: number; y: number; ox: number; oy: number } | null>(null)
  const [frame, setFrame] = useState<Size>({ width: 0, height: 0 })
  const [natural, setNatural] = useState<Size>({ width: 0, height: 0 })
  const [zoom, setZoom] = useState(1)
  const [offset, setOffset] = useState<Offset>({ x: 0, y: 0 })
  const [dragging, setDragging] = useState(false)

  useEffect(() => {
    if (!open) return
    setZoom(1)
    setOffset({ x: 0, y: 0 })
    setNatural({ width: 0, height: 0 })
    const element = frameRef.current
    if (!element) return
    const measure = () => {
      const rect = element.getBoundingClientRect()
      setFrame({ width: rect.width, height: rect.height })
    }
    measure()
    const observer = new ResizeObserver(measure)
    observer.observe(element)
    return () => observer.disconnect()
  }, [open, src])

  useEffect(() => {
    if (!src) return
    let active = true
    const image = new Image()
    image.onload = () => {
      if (active) setNatural({ width: image.naturalWidth, height: image.naturalHeight })
    }
    image.src = src
    return () => {
      active = false
    }
  }, [src])

  const coverScale =
    frame.width && frame.height && natural.width && natural.height
      ? Math.max(frame.width / natural.width, frame.height / natural.height)
      : 0
  const baseWidth = natural.width * coverScale
  const baseHeight = natural.height * coverScale

  const constrain = (next: Offset, nextZoom = zoom) => {
    const rw = baseWidth * nextZoom
    const rh = baseHeight * nextZoom
    return {
      x: clamp(next.x, -Math.max(0, (rw - frame.width) / 2), Math.max(0, (rw - frame.width) / 2)),
      y: clamp(next.y, -Math.max(0, (rh - frame.height) / 2), Math.max(0, (rh - frame.height) / 2)),
    }
  }

  useEffect(() => {
    setOffset((current) => constrain(current))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [zoom, frame.width, frame.height, baseWidth, baseHeight])

  const pointerDown = (event: React.PointerEvent<HTMLDivElement>) => {
    if (!coverScale) return
    event.currentTarget.setPointerCapture(event.pointerId)
    dragRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      ox: offset.x,
      oy: offset.y,
    }
    setDragging(true)
  }

  const pointerMove = (event: React.PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current
    if (!drag || drag.pointerId !== event.pointerId) return
    setOffset(
      constrain({
        x: drag.ox + (event.clientX - drag.x),
        y: drag.oy + (event.clientY - drag.y),
      }),
    )
  }

  const pointerUp = (event: React.PointerEvent<HTMLDivElement>) => {
    if (dragRef.current?.pointerId === event.pointerId) {
      dragRef.current = null
      setDragging(false)
    }
  }

  const save = () => {
    if (!natural.width || !coverScale) return
    const canvas = document.createElement('canvas')
    canvas.width = OUTPUT_WIDTH
    canvas.height = OUTPUT_HEIGHT
    const context = canvas.getContext('2d')
    if (!context) return
    const cropWidth = frame.width / (coverScale * zoom)
    const cropHeight = frame.height / (coverScale * zoom)
    const sx = (natural.width - cropWidth) / 2 - offset.x / (coverScale * zoom)
    const sy = (natural.height - cropHeight) / 2 - offset.y / (coverScale * zoom)
    context.fillStyle = '#fffaf3'
    context.fillRect(0, 0, OUTPUT_WIDTH, OUTPUT_HEIGHT)
    context.drawImage(
      imageRef.current ?? new Image(),
      clamp(sx, 0, natural.width - cropWidth),
      clamp(sy, 0, natural.height - cropHeight),
      cropWidth,
      cropHeight,
      0,
      0,
      OUTPUT_WIDTH,
      OUTPUT_HEIGHT,
    )
    onSave(canvas.toDataURL('image/jpeg', 0.9))
    onClose()
  }

  return (
    <Modal
      open={open}
      onClose={onClose}
      eyebrow="REWARD IMAGE"
      title="調整獎勵卡圖片"
      width={600}
      footer={
        <>
          <button type="button" className="btn btn-ghost" onClick={onClose}>取消</button>
          <button type="button" className="btn btn-primary" onClick={save} disabled={!natural.width}>
            <Icon name="check" size={14} /> 使用這張圖片
          </button>
        </>
      }
    >
      <div
        className={`image-crop-frame ${dragging ? 'is-dragging' : ''}`}
        ref={frameRef}
        style={{ aspectRatio: ASPECT }}
        onPointerDown={pointerDown}
        onPointerMove={pointerMove}
        onPointerUp={pointerUp}
        onPointerCancel={pointerUp}
      >
        {src && coverScale > 0 && (
          <img
            ref={imageRef}
            src={src}
            alt="獎勵卡預覽"
            draggable={false}
            style={{
              width: baseWidth,
              height: baseHeight,
              left: `calc(50% + ${offset.x}px - ${baseWidth / 2}px)`,
              top: `calc(50% + ${offset.y}px - ${baseHeight / 2}px)`,
              transform: `scale(${zoom})`,
            }}
          />
        )}
        <span className="image-crop-grid" />
        <span className="image-crop-hint"><Icon name="grip" size={13} /> 拖曳調整位置</span>
      </div>
      <div className="image-crop-controls">
        <span className="field-label">縮放</span>
        <input
          type="range"
          min={1}
          max={3}
          step={0.01}
          value={zoom}
          onChange={(event) => setZoom(Number(event.target.value))}
          aria-label="圖片縮放"
        />
        <span>{Math.round(zoom * 100)}%</span>
      </div>
      <p className="image-crop-note">圖片會以 4:3 比例儲存，焦點放在這裡最適合的位置。</p>
    </Modal>
  )
}
