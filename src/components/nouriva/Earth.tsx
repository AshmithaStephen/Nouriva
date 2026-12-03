'use client'
import { useEffect, useRef, useState } from 'react'
import Image from 'next/image'

export default function Earth() {
  const canvas = useRef<HTMLCanvasElement>(null)
  const [ready, setReady] = useState(false)
  useEffect(() => {
    const controller = new AbortController()
    let dispose = () => {}
    import('./earth-scene')
      .then(async ({ createEarthScene }) => {
        if (controller.signal.aborted || !canvas.current) return
        dispose = await createEarthScene({
          canvas: canvas.current,
          signal: controller.signal,
          onReady: () => {
            if (!controller.signal.aborted) setReady(true)
          },
          onFallback: () => {
            if (!controller.signal.aborted) setReady(false)
          },
        })
        if (controller.signal.aborted) dispose()
      })
      .catch(() => {
        if (!controller.signal.aborted) setReady(false)
      })
    return () => {
      controller.abort()
      dispose()
    }
  }, [])
  return (
    <div
      className="earth-scene relative aspect-square w-full"
      aria-label="Earth with food and environmental connections"
    >
      <div
        className={`pointer-events-none absolute inset-0 transition-opacity duration-700 ${ready ? 'opacity-0' : 'opacity-100'}`}
        aria-hidden={ready}
      >
        <Image
          src="/images/nouriva-earth.png"
          alt="A lush green Earth surrounded by fresh vegetables, a tomato and artisan bread"
          fill
          priority
          sizes="(max-width: 768px) 95vw, 55vw"
          className="object-contain mix-blend-multiply"
        />
      </div>
      <canvas
        ref={canvas}
        className={`absolute inset-0 h-full w-full touch-pan-y rounded-2xl outline-offset-[-16px] transition-opacity duration-700 focus-visible:outline-2 focus-visible:outline-[#70945a] ${ready ? 'cursor-grab opacity-100 active:cursor-grabbing' : 'pointer-events-none opacity-0'}`}
        role="img"
        aria-label="Interactive 3D Earth. Drag to rotate, or use arrow keys. Space pauses automatic rotation; Home resets the view. On touch screens, swipe horizontally to rotate and vertically to scroll."
        tabIndex={ready ? 0 : -1}
        aria-hidden={!ready}
      />
      {ready && (
        <p className="pointer-events-none absolute bottom-[7%] left-1/2 -translate-x-1/2 whitespace-nowrap text-[9px] tracking-wide text-[#7b8870]">
          Drag to explore · Swipe on mobile
        </p>
      )}
      <div className="float-card absolute left-[0%] top-[26%] flex items-center gap-3 rounded-2xl border border-white/80 bg-white/95 px-4 py-3 shadow-xl shadow-[#284432]/7">
        <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#e8f0e5] text-[#214e38]">
          <svg
            width="22"
            height="22"
            fill="none"
            stroke="currentColor"
            strokeWidth="1.7"
            viewBox="0 0 24 24"
          >
            <path d="M12 21s-8-4.8-8-11a4.7 4.7 0 0 1 8-3 4.7 4.7 0 0 1 8 3c0 6.2-8 11-8 11Z" />
            <path d="m9 12 2 2 4-4" />
          </svg>
        </span>
        <div>
          <p className="text-[10px] text-[#7b817a]">Every meal matters</p>
          <p className="mt-0.5 text-xs font-semibold">A little extra. A lot of good.</p>
        </div>
      </div>
      <div className="float-card delay-float absolute bottom-[21%] right-[-1%] flex items-center gap-3 rounded-2xl border border-white bg-white/95 px-4 py-3 shadow-xl shadow-[#284432]/8">
        <span className="relative flex h-3 w-3">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-green-500/30" />
          <span className="relative h-3 w-3 rounded-full bg-[#6f9c60]" />
        </span>
        <div>
          <p className="text-[11px] font-semibold">Good food. Better connections.</p>
          <p className="mt-1 text-[10px] text-[#7b817a]">Powered by purpose. Matched by AI.</p>
        </div>
      </div>
    </div>
  )
}
