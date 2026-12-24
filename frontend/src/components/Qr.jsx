import { useEffect, useState } from 'react'
import QRCode from 'qrcode'

export default function Qr({ text, size = 160, color = '#000000', className, onData }) {
  const [src, setSrc] = useState('')
  useEffect(() => {
    QRCode.toDataURL(text || ' ', { margin: 1, width: 600, errorCorrectionLevel: 'M', color: { dark: color, light: '#ffffff' } })
      .then(d => { setSrc(d); onData?.(d) }).catch(() => setSrc(''))
  }, [text, color]) // eslint-disable-line react-hooks/exhaustive-deps
  return src ? <img src={src} width={size} height={size} className={className} alt="QR code" /> : null
}
