import { useId, type ReactNode } from 'react'

/*
  Technical line drawings of each packaging format, drawn the way a converter
  specifies a pack: outline, hatched seal areas, hidden lines dashed, and
  dimension ticks. Feature details (notch, zip, seam, handle) sit in an accent
  group that turns red when the parent card is hovered.

  All drawings share a 200 x 240 viewBox so cards line up.
*/

const ACCENT = 'text-steel-light transition-colors duration-500 group-hover:text-signal group-focus-visible:text-signal'

function Frame({ children, label }: { children: (hatch: string) => ReactNode; label: string }) {
  const id = useId().replace(/:/g, '')
  const hatch = `hatch-${id}`
  return (
    <svg viewBox="0 0 200 240" role="img" aria-label={label} className="h-full w-full" fill="none">
      <defs>
        <pattern id={hatch} width="4.5" height="4.5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <line x1="0" y1="0" x2="0" y2="4.5" stroke="currentColor" strokeWidth="0.9" opacity="0.45" />
        </pattern>
      </defs>
      <g stroke="currentColor" strokeWidth="1.25" strokeLinejoin="round" strokeLinecap="round">
        {children(`url(#${hatch})`)}
      </g>
    </svg>
  )
}

/** Width and height dimension ticks, the mark of a technical drawing. */
function Dimensions({ x1, x2, y1, y2, wy, hx }: { x1: number; x2: number; y1: number; y2: number; wy: number; hx: number }) {
  return (
    <g className="text-steel-light" strokeWidth="0.8">
      <path d={`M${x1} ${wy}H${x2}M${x1} ${wy - 4}v8M${x2} ${wy - 4}v8`} />
      <path d={`M${hx} ${y1}V${y2}M${hx - 4} ${y1}h8M${hx - 4} ${y2}h8`} />
      <text x={(x1 + x2) / 2} y={wy + 12} textAnchor="middle" fill="currentColor" stroke="none" className="font-sans" fontSize="7" letterSpacing="1.5">
        W
      </text>
      <text x={hx + 8} y={(y1 + y2) / 2 + 2.5} fill="currentColor" stroke="none" className="font-sans" fontSize="7" letterSpacing="1.5">
        H
      </text>
    </g>
  )
}

/** Vertical crimp lines inside a seal band, as on a pillow pouch. */
function Crimp({ x1, x2, y1, y2 }: { x1: number; x2: number; y1: number; y2: number }) {
  const lines = []
  for (let x = x1 + 4; x < x2; x += 4) lines.push(`M${x} ${y1 + 2}V${y2 - 2}`)
  return <path d={lines.join('')} strokeWidth="0.7" opacity="0.5" />
}

function CentreSeal() {
  return (
    <Frame label="Line drawing of a centre seal pouch">
      {(hatch) => (
        <>
          <rect x="50" y="36" width="100" height="168" />
          <path d="M50 56H150M50 184H150" />
          <Crimp x1={50} x2={150} y1={36} y2={56} />
          <Crimp x1={50} x2={150} y1={184} y2={204} />
          <rect x="93" y="56" width="14" height="128" fill={hatch} strokeDasharray="4 3" />
          <g className={ACCENT}>
            <path d="M100 56V184" strokeWidth="1.5" strokeDasharray="4 3" />
            <path d="M150 64l-6 4 6 4" />
          </g>
          <Dimensions x1={50} x2={150} y1={36} y2={204} wy={220} hx={166} />
        </>
      )}
    </Frame>
  )
}

function ThreeSideSeal() {
  return (
    <Frame label="Line drawing of a three-side seal pouch">
      {(hatch) => (
        <>
          <path d="M50 52V200H150V52" />
          <path d="M50 52H150" strokeDasharray="5 4" />
          <rect x="50" y="52" width="12" height="148" fill={hatch} />
          <rect x="138" y="52" width="12" height="148" fill={hatch} />
          <rect x="62" y="188" width="76" height="12" fill={hatch} />
          <g className={ACCENT}>
            <path d="M50 70l6 4-6 4" />
            <path d="M84 40l16-10 16 10M100 30v18" strokeWidth="1" />
          </g>
          <Dimensions x1={50} x2={150} y1={52} y2={200} wy={218} hx={166} />
        </>
      )}
    </Frame>
  )
}

function standUpOutline() {
  return 'M52 36H148L151 190Q152 204 140 206H60Q48 204 49 190Z'
}

function StandUp() {
  return (
    <Frame label="Line drawing of a stand-up pouch">
      {(hatch) => (
        <>
          <path d={standUpOutline()} />
          <path d="M52 52H148" />
          <rect x="52" y="36" width="96" height="16" fill={hatch} stroke="none" />
          <path d="M50 174Q100 154 150 174" strokeDasharray="4 3" />
          <path d="M49.5 182L64 206M150.5 182L136 206" />
          <path d="M49.5 182L64 206H52Q48 204 49 190Z" fill={hatch} stroke="none" />
          <path d="M150.5 182L136 206H148Q152 204 151 190Z" fill={hatch} stroke="none" />
          <g className={ACCENT}>
            <path d="M148 62l-6 4 6 4" />
          </g>
          <Dimensions x1={52} x2={148} y1={36} y2={206} wy={222} hx={166} />
        </>
      )}
    </Frame>
  )
}

function Zipper() {
  return (
    <Frame label="Line drawing of a zipper pouch">
      {(hatch) => (
        <>
          <path d={standUpOutline()} />
          <path d="M52 50H148" />
          <rect x="52" y="36" width="96" height="14" fill={hatch} stroke="none" />
          <path d="M50 174Q100 154 150 174" strokeDasharray="4 3" />
          <path d="M49.5 182L64 206M150.5 182L136 206" />
          <g className={ACCENT}>
            <path d="M52 58H148" strokeDasharray="2 3" strokeWidth="1" />
            <path d="M52 68H148M52 73H148" strokeWidth="1.6" />
            <path d="M148 56l-6 3 6 3" />
          </g>
          <Dimensions x1={52} x2={148} y1={36} y2={206} wy={222} hx={166} />
        </>
      )}
    </Frame>
  )
}

function Large() {
  return (
    <Frame label="Line drawing of a large pouch with a handle cut-out">
      {(hatch) => (
        <>
          <rect x="38" y="26" width="124" height="186" />
          <rect x="38" y="26" width="124" height="30" fill={hatch} stroke="none" />
          <path d="M38 56H162M38 196H162" />
          <rect x="38" y="196" width="124" height="16" fill={hatch} stroke="none" />
          <path d="M52 56V196M148 56V196" strokeDasharray="4 3" />
          <g className={ACCENT}>
            <rect x="80" y="34" width="40" height="13" rx="6.5" strokeWidth="1.5" />
          </g>
          <text x="100" y="136" textAnchor="middle" fill="currentColor" stroke="none" className="font-sans" fontSize="9" letterSpacing="2" opacity="0.5">
            5 KG
          </text>
          <Dimensions x1={38} x2={162} y1={26} y2={212} wy={226} hx={176} />
        </>
      )}
    </Frame>
  )
}

function layer(y: number) {
  return `M44 ${y}H164L148 ${y + 34}H28Z`
}

function Laminate() {
  const id = useId().replace(/:/g, '')
  const cells = `cells-${id}`
  return (
    <Frame label="Exploded drawing of a three-layer laminate">
      {(hatch) => (
        <>
          <defs>
            <pattern id={cells} width="6" height="6" patternUnits="userSpaceOnUse">
              <circle cx="3" cy="3" r="1.1" fill="currentColor" stroke="none" opacity="0.55" />
            </pattern>
          </defs>
          <g strokeDasharray="3 3" strokeWidth="0.8" opacity="0.55">
            <path d="M60 74V108M132 74V108M60 142V176M132 142V176" />
          </g>
          <path d={layer(40)} fill={`url(#${cells})`} />
          <path d={layer(108)} fill={hatch} />
          <path d={layer(176)} />
          <g fill="currentColor" stroke="none" className="font-sans" fontSize="6.5" letterSpacing="1.6" opacity="0.7">
            <text x="44" y="33">PRINT</text>
            <text x="44" y="101">BARRIER</text>
            <text x="44" y="169">SEALANT</text>
          </g>
          <g className={ACCENT}>
            <path d="M176 40V210M172 40h8M172 210h8" strokeWidth="1.5" />
          </g>
        </>
      )}
    </Frame>
  )
}

function ShoppingBag() {
  return (
    <Frame label="Line drawing of a printed shopping bag">
      {(hatch) => (
        <>
          <rect x="44" y="84" width="112" height="128" />
          <rect x="44" y="84" width="112" height="12" fill={hatch} />
          <path d="M58 96V212M142 96V212" strokeDasharray="4 3" />
          <path d="M44 198H156" strokeDasharray="4 3" />
          <g className={ACCENT}>
            <path d="M76 84C76 40 124 40 124 84" strokeWidth="1.6" />
            <path d="M84 84C84 52 116 52 116 84" strokeWidth="1" />
          </g>
          <Dimensions x1={44} x2={156} y1={84} y2={212} wy={226} hx={170} />
        </>
      )}
    </Frame>
  )
}

const DRAWINGS: Record<string, () => ReactNode> = {
  'centre-seal-pouches': CentreSeal,
  'three-side-seal-pouches': ThreeSideSeal,
  'stand-up-pouches': StandUp,
  'zipper-pouches': Zipper,
  'large-pouches': Large,
  'three-layer-laminated-pouches': Laminate,
  'shopping-bags': ShoppingBag,
}

export function Dieline({ slug }: { slug: string }) {
  const Drawing = DRAWINGS[slug]
  return Drawing ? <Drawing /> : null
}
