import QRCode from 'qrcode'

export function QrCode({ text, className = '' }: { text: string; className?: string }) {
  const { size, data } = QRCode.create(text, { errorCorrectionLevel: 'M' }).modules
  let path = ''
  data.forEach((dark, i) => {
    if (dark) path += `M${i % size} ${Math.floor(i / size)}h1v1h-1z`
  })

  // Scanners need a clear border four squares wide.
  return (
    <svg
      role="img"
      aria-label="Your QR code"
      viewBox={`-4 -4 ${size + 8} ${size + 8}`}
      shapeRendering="crispEdges"
      className={`bg-white ${className}`}
    >
      <path d={path} className="fill-ink" />
    </svg>
  )
}
