interface TicketBarcodeProps {
  value: string
  className?: string
}

/** Lightweight Code128-like bars from a string (no external barcode lib). */
export function TicketBarcode({ value, className }: TicketBarcodeProps) {
  const bars = value
    .split('')
    .flatMap((ch, i) => {
      const code = ch.charCodeAt(0)
      const widths = [1 + (code % 3), 1 + ((code >> 2) % 3), 1 + ((code >> 4) % 2)]
      return widths.map((w, j) => ({
        key: `${i}-${j}`,
        width: w,
        filled: (i + j) % 2 === 0,
      }))
    })

  return (
    <div className={className}>
      <div
        className="flex items-end justify-center gap-px h-16 bg-white px-3 py-2 border border-[var(--border-color)]"
        aria-hidden="true"
      >
        {bars.map((bar) => (
          <span
            key={bar.key}
            className={bar.filled ? 'bg-black' : 'bg-transparent'}
            style={{ width: `${bar.width * 2}px`, height: '100%' }}
          />
        ))}
      </div>
      <p className="mt-3 text-center font-mono text-2xl tracking-[0.35em] text-[var(--text-primary)]">
        {value}
      </p>
    </div>
  )
}
