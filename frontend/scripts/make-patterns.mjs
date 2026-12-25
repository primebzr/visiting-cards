// Writes src/patterns.css: one SVG drawing per pattern, used as a mask so it takes the card's own colour (--p).
// Run: node scripts/make-patterns.mjs  (only when a pattern changes; the CSS file is committed)
import { writeFileSync } from 'node:fs'

const W = '#000'
const s = (w, h, body) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" fill="none" stroke="${W}" stroke-linecap="round" stroke-linejoin="round">${body}</svg>`

// name: [svg, size on the printed card (cqw), size on the digital card (px), repeat, position]
const P = {
  ecg: [s(220, 60, '<path stroke-width="2.4" d="M0 34H78l8-14 9 28 10-44 10 40 7-10H220"/>'), '40cqw 11cqw', '150px 41px', 'repeat', '0 46%'],
  bubbles: [s(80, 80, '<circle cx="18" cy="20" r="11" stroke-width="2"/><circle cx="58" cy="52" r="15" stroke-width="2"/><circle cx="62" cy="14" r="5" stroke-width="2"/><circle cx="20" cy="64" r="6" stroke-width="2"/><circle cx="40" cy="38" r="2.5" fill="#000"/>'), '15cqw 15cqw', '70px 70px', 'repeat', '0 0'],
  circuit: [s(96, 96, '<path stroke-width="2" d="M0 24h28l12 12h22M62 36v26l10 10h24M14 96V70l12-12h18M48 0v14l14 14M96 52H80"/><circle cx="62" cy="36" r="3.5" fill="#000"/><circle cx="44" cy="58" r="3.5" fill="#000"/><circle cx="62" cy="28" r="3" stroke-width="2"/><circle cx="80" cy="52" r="3" stroke-width="2"/>'), '18cqw 18cqw', '84px 84px', 'repeat', '0 0'],
  stripes: [s(40, 40, '<path stroke-width="6" stroke-linecap="butt" d="M-10 50 50 -10M10 70 70 10M-30 30 30 -30"/>'), '6cqw 6cqw', '26px 26px', 'repeat', '0 0'],
  floral: [s(90, 90, '<g stroke-width="1.8"><g transform="translate(28 28)"><ellipse rx="6" ry="13" transform="translate(0 -11)"/><ellipse rx="6" ry="13" transform="rotate(72) translate(0 -11)"/><ellipse rx="6" ry="13" transform="rotate(144) translate(0 -11)"/><ellipse rx="6" ry="13" transform="rotate(216) translate(0 -11)"/><ellipse rx="6" ry="13" transform="rotate(288) translate(0 -11)"/><circle r="3.5" fill="#000"/></g><path d="M58 70c8-10 20-10 26 0M62 62c2 6 0 12-4 16"/><circle cx="76" cy="20" r="3" fill="#000"/></g>'), '17cqw 17cqw', '80px 80px', 'repeat', '0 0'],
  dots: [s(24, 24, '<circle cx="6" cy="6" r="3.2" fill="#000" stroke="none"/><circle cx="18" cy="18" r="2" fill="#000" stroke="none"/>'), '5cqw 5cqw', '22px 22px', 'repeat', '0 0'],
  mandala: [s(200, 200, '<g stroke-width="1.6" transform="translate(100 100)"><circle r="92"/><circle r="80" stroke-dasharray="3 5"/><circle r="56"/><circle r="30"/><circle r="10" fill="#000"/>' + Array.from({ length: 16 }, (_, i) => `<path transform="rotate(${i * 22.5})" d="M0-56C10-66 10-78 0-90C-10-78-10-66 0-56Z"/><path transform="rotate(${i * 22.5 + 11.25})" d="M0-30C7-38 7-46 0-54C-7-46-7-38 0-30Z"/>`).join('') + '</g>'), '42cqw 42cqw', '230px 230px', 'no-repeat', '108% -40%'],
  leaves: [s(96, 96, '<g stroke-width="2"><path d="M14 52C14 28 34 14 54 12C54 36 38 52 14 52ZM14 52 44 22"/><path d="M58 88C58 70 72 60 88 58C88 76 76 88 58 88ZM58 88 80 66"/><path d="M70 30c6-6 14-8 20-6"/></g>'), '18cqw 18cqw', '82px 82px', 'repeat', '0 0'],
  ruled: [s(40, 18, '<path stroke-width="1.4" d="M0 17H40"/>'), '8cqw 4cqw', '40px 18px', 'repeat', '0 0'],
  confetti: [s(100, 100, '<g stroke-width="2.4"><path d="M12 14l10 4M70 10l6 10M40 46l12-4M84 60l-4 12M18 78l10-6M60 86l12 2"/><path stroke-width="2" d="M30 22c4-4 8 4 12 0s8 4 12 0M64 44c3-4 7 2 10-2"/><circle cx="54" cy="66" r="3" fill="#000"/><circle cx="88" cy="30" r="2.5" fill="#000"/><circle cx="8" cy="46" r="2.5" fill="#000"/><rect x="30" y="64" width="6" height="6" transform="rotate(30 33 67)" fill="#000"/></g>'), '20cqw 20cqw', '90px 90px', 'repeat', '0 0'],
  speed: [s(160, 48, '<g stroke-width="3"><path d="M10 10H70M90 10h40M30 24h90M0 38h44M64 38h60M140 24h16"/></g>'), '34cqw 10cqw', '150px 45px', 'repeat', '0 0'],
  hex: [s(56, 64, '<g stroke-width="2"><path d="M28 4 50 16V40L28 52 6 40V16Z"/><circle cx="28" cy="28" r="7"/></g>'), '11cqw 12.6cqw', '52px 60px', 'repeat', '0 0'],
  skyline: [s(320, 90, '<g stroke-width="2"><path d="M0 90V60h22V40h18v50M40 90V22h26v68M66 90V50h20V30l12-10 12 10v60M110 90V44h30v46M140 90V12h22v78M162 90V54h28v36M190 90V34h18l8-10 8 10v56M224 90V58h24V44h20v46M268 90V26h26v64M294 90V62h26"/><path d="M48 32h4M58 32h4M48 44h4M58 44h4M48 56h4M58 56h4M146 24h4M154 24h4M146 36h4M154 36h4M146 48h4M154 48h4M274 38h4M284 38h4M274 50h4M284 50h4"/></g>'), '86cqw 24cqw', '360px 100px', 'repeat-x', '0 100%'],
  diamonds: [s(40, 40, '<path stroke-width="1.6" d="M20 2 38 20 20 38 2 20Z"/><circle cx="20" cy="20" r="2" fill="#000" stroke="none"/>'), '8cqw 8cqw', '34px 34px', 'repeat', '0 0'],
}

const url = svg => `url("data:image/svg+xml,${encodeURIComponent(svg).replace(/'/g, '%27')}")`
let css = `/* made by scripts/make-patterns.mjs - edit that file, not this one */
/* pattern layer: <i class="pat p-NAME"> inside .nfc (printed card) and .cv-hero (digital card top).
   It sits only where there is no text: inside the coloured wave / top band, drawn in white, so the details stay easy to read. */
.pat{position:absolute;pointer-events:none;-webkit-mask-repeat:var(--pr);mask-repeat:var(--pr);-webkit-mask-position:var(--pp);mask-position:var(--pp);-webkit-mask-image:var(--pi);mask-image:var(--pi)}
/* light printed card: same shape as the wave at the bottom */
.nfc .pat{z-index:0;left:-15%;right:-15%;bottom:-66%;height:80%;border-radius:50%;transform:rotate(-7deg);background:#fff;opacity:.28;-webkit-mask-size:var(--pz);mask-size:var(--pz);-webkit-mask-position:0 0;mask-position:0 0}
/* dark printed card: inside the dark top band, behind the name */
.nfc.m-dark .pat{left:0;right:0;top:0;bottom:auto;height:26cqw;border-radius:0 0 50% 50%/0 0 6cqw 6cqw;transform:none;background:var(--p);opacity:.3}
/* digital card: soft, only in the upper part of the top area */
.cv-hero .pat{inset:0;z-index:-1;border-radius:inherit;background:var(--p);opacity:.1;-webkit-mask-image:var(--pi),linear-gradient(180deg,#000,transparent 75%);mask-image:var(--pi),linear-gradient(180deg,#000,transparent 75%);-webkit-mask-size:var(--ph),100% 100%;mask-size:var(--ph),100% 100%;-webkit-mask-repeat:var(--pr),no-repeat;mask-repeat:var(--pr),no-repeat;-webkit-mask-position:var(--pp),0 0;mask-position:var(--pp),0 0;-webkit-mask-composite:source-in;mask-composite:intersect}
.cv-hero.dark .pat{opacity:.2}
/* one-picture patterns: placed in a corner */
.nfc .pat.p-mandala{-webkit-mask-size:30cqw;mask-size:30cqw;-webkit-mask-position:62% 12%;mask-position:62% 12%;opacity:.35}
.nfc.m-dark .pat.p-mandala{-webkit-mask-size:34cqw;mask-size:34cqw;-webkit-mask-position:100% 40%;mask-position:100% 40%;opacity:.3}
.nfc .pat.p-skyline{-webkit-mask-position:0 6%;mask-position:0 6%}
.nfc.m-dark .pat.p-skyline{-webkit-mask-position:0 100%;mask-position:0 100%}
.nfc .pat.p-ecg{-webkit-mask-repeat:repeat-x;mask-repeat:repeat-x;-webkit-mask-position:0 16%;mask-position:0 16%;opacity:.45}
.nfc.m-dark .pat.p-ecg{-webkit-mask-position:0 55%;mask-position:0 55%}
.cv-hero .pat.p-ecg{-webkit-mask-repeat:repeat-x,no-repeat;mask-repeat:repeat-x,no-repeat;-webkit-mask-position:0 18px,0 0;mask-position:0 18px,0 0;opacity:.18}
/* classic frame (lawyers, CAs...): a thin double border instead of a drawing */
.pat.p-frame{background:none;-webkit-mask:none;mask:none}
.nfc .pat.p-frame,.nfc.m-dark .pat.p-frame{background:none;-webkit-mask:none;mask:none;inset:2.6cqw;height:auto;transform:none;border:.25cqw solid var(--p);border-radius:2.4cqw;outline:.25cqw solid var(--p);outline-offset:-1.4cqw;z-index:2;opacity:.75}
.cv-hero .pat.p-frame,.cv-hero.dark .pat.p-frame{background:none;-webkit-mask:none;mask:none;inset:7px 7px 2px;border:1px solid var(--p);border-radius:14px 14px 50% 50%/14px 14px 30px 30px;opacity:.6}
@media print{.pat{-webkit-print-color-adjust:exact;print-color-adjust:exact}}
`
for (const [n, [svg, pz, ph, pr, pp]] of Object.entries(P)) css += `.p-${n}{--pi:${url(svg)};--pz:${pz};--ph:${ph};--pr:${pr};--pp:${pp}}\n`
writeFileSync(new URL('../src/patterns.css', import.meta.url), css)
console.log('patterns.css:', Object.keys(P).length + 1, 'patterns')
