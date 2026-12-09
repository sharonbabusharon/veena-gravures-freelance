import { useId, type ReactNode, type Ref } from 'react'

/*
  A line drawing of a complete rotogravure packaging line, left to right:
  artwork, cylinder engraving, four print stations, lamination, slitting,
  pouch making, quality checks and dispatch.

  Each stage is a <g> with data-state "done", "active" or "todo"; styling for
  those states lives in index.css (.stage, .stage-accent). The main printed web
  is a separate path so the scroll scene can draw it in as the line runs.
*/

export const STAGE_COUNT = 8

/** Horizontal extent of each stage in the 1600-wide drawing, for cropped views. */
export const STAGE_BOUNDS: [number, number][] = [
  [0, 160],
  [160, 320],
  [330, 790],
  [830, 1000],
  [1010, 1180],
  [1190, 1370],
  [1340, 1490],
  [1480, 1600],
]

const MARKER_X = [80, 240, 560, 905, 1095, 1280, 1415, 1542]
const STATIONS = [
  { x: 470, ink: 'var(--color-plate-c)' },
  { x: 560, ink: 'var(--color-plate-m)' },
  { x: 650, ink: 'var(--color-plate-y)' },
  { x: 740, ink: 'var(--color-signal)' },
]

type State = 'done' | 'active' | 'todo'

function Stage({ state, children }: { state: State; children: ReactNode }) {
  return (
    <g className="stage" data-state={state}>
      {children}
    </g>
  )
}

/** A reel of film seen end-on: outer wrap, inner wraps and the core. */
function Reel({ x, y, r }: { x: number; y: number; r: number }) {
  return (
    <>
      <circle cx={x} cy={y} r={r} />
      <circle cx={x} cy={y} r={r * 0.68} strokeDasharray="2 4" opacity="0.6" />
      <circle cx={x} cy={y} r={Math.max(4, r * 0.2)} />
    </>
  )
}

function MiniPouch({ x, y }: { x: number; y: number }) {
  return <path d={`M${x} ${y}h22l1 26q0 4-4 4h-16q-4 0-4-4z M${x} ${y + 5}h22`} />
}

type Props = {
  active: number
  /** Fade every stage except the active one (used by the cropped mobile cards). */
  isolate?: boolean
  viewBox?: string
  webRef?: Ref<SVGPathElement>
  floorRef?: Ref<SVGPathElement>
  showMarkers?: boolean
  className?: string
}

export function ProcessDiagram({ active, isolate = false, viewBox = '0 0 1600 370', webRef, floorRef, showMarkers = true, className = '' }: Props) {
  const id = useId().replace(/:/g, '')
  const cells = `cells-${id}`
  const state = (i: number): State => {
    if (i === active) return 'active'
    if (isolate) return 'todo'
    return i < active ? 'done' : 'todo'
  }

  return (
    <svg
      viewBox={viewBox}
      className={className}
      fill="none"
      stroke="currentColor"
      strokeWidth="1.4"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      preserveAspectRatio="xMidYMid meet"
    >
      <defs>
        <pattern id={cells} width="7" height="7" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
          <rect x="2" y="2" width="3" height="3" fill="currentColor" stroke="none" opacity="0.55" />
        </pattern>
      </defs>

      {/* Factory floor */}
      <path d="M0 320H1600" opacity="0.22" />

      {/* 01 Artwork and approval */}
      <Stage state={state(0)}>
        <rect x="34" y="128" width="92" height="120" />
        <path d="M58 148H102L104 212Q104 218 98 218H62Q56 218 56 212Z" />
        <path d="M57 160H103" opacity="0.6" />
        <rect x="44" y="230" width="10" height="8" fill="var(--color-plate-c)" stroke="none" />
        <rect x="56" y="230" width="10" height="8" fill="var(--color-plate-m)" stroke="none" />
        <rect x="68" y="230" width="10" height="8" fill="var(--color-plate-y)" stroke="none" />
        <rect x="80" y="230" width="10" height="8" fill="var(--color-signal)" stroke="none" />
        <g strokeWidth="1">
          <circle cx="24" cy="118" r="4.5" />
          <path d="M24 110v16M16 118h16" />
          <circle cx="136" cy="118" r="4.5" />
          <path d="M136 110v16M128 118h16" />
        </g>
        <path d="M14 256H146M28 256V320M132 256V320" />
        <g className="stage-accent">
          <circle cx="110" cy="232" r="10" />
          <path d="M105 232l4 4 7-8" />
        </g>
      </Stage>

      {/* 02 Cylinder engraving */}
      <Stage state={state(1)}>
        <path d="M168 200H312" />
        <rect x="196" y="160" width="88" height="80" fill={`url(#${cells})`} stroke="none" />
        <ellipse cx="196" cy="200" rx="10" ry="40" />
        <path d="M196 160H284M196 240H284M284 160A10 40 0 0 1 284 240" />
        <path d="M172 200V320M308 200V320M162 320h20M298 320h20" />
        <g className="stage-accent">
          <path d="M232 98H248V120H232Z" />
          <path d="M240 120V142M235 142L240 154L245 142Z" />
        </g>
      </Stage>

      {/* 03 Gravure printing: unwind reel and four colour stations */}
      <Stage state={state(2)}>
        <Reel x={370} y={222} r={36} />
        <path d="M370 222L350 320M370 222L390 320" opacity="0.7" />
        {STATIONS.map(({ x, ink }) => (
          <g key={x}>
            <rect x={x - 36} y="84" width="72" height="236" opacity="0.18" />
            <path d={`M${x - 26} 98h52v24h-52z`} />
            <circle cx={x} cy="153" r="13" />
            <circle cx={x} cy="192" r="21" fill={`url(#${cells})`} />
            <circle cx={x} cy="192" r="21" />
            <path d={`M${x - 30} 212v24h60v-24`} />
            <rect x={x - 28} y="222" width="56" height="12" fill={ink} stroke="none" />
            <path className="stage-accent" d={`M${x + 16} 208l18 12`} strokeWidth="2" />
          </g>
        ))}
      </Stage>

      {/* 04 Lamination */}
      <Stage state={state(3)}>
        <rect x="842" y="40" width="126" height="280" opacity="0.18" />
        <Reel x={872} y={70} r={24} />
        <path d="M872 94Q876 166 918 170" />
        <circle cx="896" cy="204" r="10" />
        <path d="M880 214v14h32v-14" />
        <circle cx="930" cy="156" r="13" />
        <circle cx="930" cy="184" r="13" />
        <path d="M943 170H1076" strokeWidth="3.2" />
        <g className="stage-accent">
          <path d="M918 170h24" strokeWidth="3.2" />
        </g>
      </Stage>

      {/* 05 Slitting */}
      <Stage state={state(4)}>
        <rect x="1020" y="84" width="150" height="236" opacity="0.18" />
        <circle cx="1060" cy="186" r="14" />
        <g className="stage-accent">
          <circle cx="1060" cy="152" r="10" />
          <path d="M1060 142V162" />
        </g>
        <path d="M1076 170C1110 170 1120 102 1150 102" />
        <path d="M1076 170C1110 170 1120 152 1150 152" />
        <path d="M1076 170C1110 170 1120 202 1150 202" />
        <Reel x={1150} y={120} r={18} />
        <Reel x={1150} y={170} r={18} />
        <Reel x={1150} y={220} r={18} />
      </Stage>

      {/* 06 Pouch and bag making */}
      <Stage state={state(5)}>
        <path d="M1176 170H1204M1198 165l6 5-6 5" strokeDasharray="3 3" />
        <rect x="1210" y="110" width="140" height="130" />
        <Reel x={1240} y={150} r={16} />
        <path d="M1240 166H1336" />
        <g className="stage-accent">
          <rect x="1280" y="136" width="12" height="24" />
          <rect x="1280" y="172" width="12" height="24" />
        </g>
        <path d="M1316 150V184" strokeDasharray="2 3" />
        <path d="M1336 166L1350 176M1350 240L1366 256" />
        <path d="M1222 240V320M1338 240V320" />
      </Stage>

      {/* 07 Quality checks */}
      <Stage state={state(6)}>
        <path d="M1350 262H1480" />
        {[1362, 1386, 1410, 1434, 1458].map((x) => (
          <circle key={x} cx={x} cy="268" r="4" />
        ))}
        <path d="M1360 272V320M1472 272V320" />
        <MiniPouch x={1372} y={230} />
        <MiniPouch x={1404} y={230} />
        <MiniPouch x={1436} y={230} />
        <circle cx="1415" cy="166" r="22" />
        <path d="M1431 182L1448 200" strokeWidth="3" />
        <g className="stage-accent">
          <path d="M1405 166l7 7 13-14" strokeWidth="2" />
        </g>
      </Stage>

      {/* 08 Packing and dispatch */}
      <Stage state={state(7)}>
        <path d="M1494 306H1590M1494 314H1590M1498 306V320M1542 306V320M1586 306V320" />
        {[
          [1500, 266],
          [1544, 266],
          [1500, 226],
          [1544, 226],
          [1522, 186],
        ].map(([x, y]) => (
          <g key={`${x}-${y}`}>
            <rect x={x} y={y} width="42" height="40" />
            <path d={`M${x + 21} ${y}v12`} opacity="0.6" />
          </g>
        ))}
        <g className="stage-accent">
          <path d="M1556 150h30M1578 144l8 6-8 6" strokeWidth="1.8" />
        </g>
      </Stage>

      {/* The printed web, drawn in by the scroll scene */}
      <path ref={webRef} className="process-web" d="M370 186L430 170H1076" strokeWidth="2" />

      {/* Progress along the floor */}
      <path ref={floorRef} d="M0 320H1600" stroke="var(--color-signal)" strokeWidth="2" className={floorRef ? '' : 'hidden'} />

      {showMarkers && (
        <g fill="currentColor" stroke="none" className="font-sans" fontSize="13" letterSpacing="2" textAnchor="middle">
          {MARKER_X.map((x, i) => (
            <text key={x} x={x} y="352" className="stage-marker" data-state={state(i)}>
              {String(i + 1).padStart(2, '0')}
            </text>
          ))}
        </g>
      )}
    </svg>
  )
}
