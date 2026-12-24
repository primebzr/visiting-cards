import { toPng } from 'html-to-image'

// Saves the printed card (front or back) as a PNG for the printer: 85.6 x 54 mm at about 370 dpi (1250 px wide)
export async function downloadCard(node, fileName) {
  const png = await toPng(node, { pixelRatio: 1250 / node.offsetWidth, cacheBust: true, style: { boxShadow: 'none', borderRadius: '0', border: 'none' } })
  const a = document.createElement('a')
  a.href = png
  a.download = fileName
  a.click()
}
