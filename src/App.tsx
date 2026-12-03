import { useState, useMemo, useEffect, useRef, useLayoutEffect, Component } from 'react'
import type { ReactNode } from 'react'
import ontimeLogo from './ontime-logo'

// ── Motion helpers ────────────────────────────────────────────────────────────
function useReducedMotion() {
  const [reduced, setReduced] = useState(
    () => typeof matchMedia !== 'undefined' && matchMedia('(prefers-reduced-motion: reduce)').matches,
  )
  useEffect(() => {
    if (typeof matchMedia === 'undefined') return
    const m = matchMedia('(prefers-reduced-motion: reduce)')
    const h = () => setReduced(m.matches)
    m.addEventListener('change', h)
    return () => m.removeEventListener('change', h)
  }, [])
  return reduced
}

/** Eases a number toward `target` on each change; returns the live value. */
function useCountUp(target: number, dur = 650) {
  const reduced = useReducedMotion()
  const [val, setVal] = useState(0)
  const curRef = useRef(0)
  useEffect(() => { curRef.current = val })
  useEffect(() => {
    if (reduced || curRef.current === target || !isFinite(target)) { setVal(target); curRef.current = target; return }
    const from = curRef.current
    const start = performance.now()
    let raf = 0
    const tick = (now: number) => {
      const p = Math.min(1, (now - start) / dur)
      const e = 1 - Math.pow(1 - p, 3)
      const v = from + (target - from) * e
      setVal(v); curRef.current = v
      if (p < 1) raf = requestAnimationFrame(tick)
      else { setVal(target); curRef.current = target }
    }
    raf = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(raf)
  }, [target, dur, reduced])
  return val
}

function CountUp({ value, format = fmt }: { value: number; format?: (n: number) => string }) {
  return <>{format(useCountUp(value))}</>
}

/** Fades/slides children in the first time they scroll into view. */
function Reveal({ children, className, style }: { children: ReactNode; className?: string; style?: React.CSSProperties }) {
  const ref = useRef<HTMLDivElement>(null)
  const [seen, setSeen] = useState(false)
  useEffect(() => {
    const el = ref.current
    if (!el) return
    if (typeof IntersectionObserver === 'undefined') { setSeen(true); return }
    const io = new IntersectionObserver(
      ([e]) => { if (e.isIntersecting) { setSeen(true); io.disconnect() } },
      { rootMargin: '0px 0px -30px 0px' },
    )
    io.observe(el)
    const fb = window.setTimeout(() => setSeen(true), 1500)
    return () => { io.disconnect(); window.clearTimeout(fb) }
  }, [])
  return (
    <div ref={ref} className={`reveal${seen ? ' in' : ''}${className ? ' ' + className : ''}`} style={style}>
      {children}
    </div>
  )
}

class ErrorBoundary extends Component<{ children: ReactNode }, { err: string | null }> {
  constructor(props: { children: ReactNode }) {
    super(props)
    this.state = { err: null }
  }
  static getDerivedStateFromError(e: Error) { return { err: e.message } }
  render() {
    if (this.state.err) return (
      <div style={{ padding: 40, color: '#ff7d6b', fontFamily: 'monospace', background: '#070a11', minHeight: '100vh' }}>
        <h2 style={{ marginBottom: 12 }}>Алдаа гарлаа</h2>
        <pre style={{ fontSize: 12, whiteSpace: 'pre-wrap' }}>{this.state.err}</pre>
      </div>
    )
    return this.props.children
  }
}

const C = {
  blue: '#4ea8ff', teal: '#2fd3a5', violet: '#9d8cff', gold: '#f5c451',
  coral: '#ff7d6b', pink: '#f078c8', amber: '#ffb020', green: '#4fd08a',
}
const CHCOL = [C.blue, C.teal, C.violet, C.gold, C.coral]
const PRCOL = [C.gold, C.teal, C.blue, C.violet, C.coral]
const LVCOL = [C.teal, C.gold, C.coral, C.blue, C.violet, C.pink, C.amber, C.green]
const mkCh = (a: [string, number][]) => a.map((x, i) => ({ n: x[0], v: x[1], c: CHCOL[i % CHCOL.length] }))
const mkPr = (a: [string, number][]) => a.map((x, i) => ({ n: x[0], v: x[1], c: PRCOL[i % PRCOL.length] }))
const mkLv = (a: [string, number][]) => a.map((x, i) => ({ n: x[0], v: x[1], c: LVCOL[i % LVCOL.length] }))
const mkIs = (a: [string, number, string][]) => a.map(x => ({ n: x[0], v: x[1], t: x[2] }))
const mkAg = (a: [string, number, number | null, number, number | null][]) =>
  a.map(x => ({ n: x[0], c: x[1], tk: x[2], t: x[3], r: x[4] }))

type DayRow = { d: string; lab: string; ts: number; mb: number; pos: number; loan: number; nd: number; a: number; sat: number[]; sent: number; cb?: number; cbNeed?: number; uniq?: number }
type HourRow = [string, number, number, number]

// ── Daily data ────────────────────────────────────────────────────────────────
const DAILY_A: DayRow[] = [
  { d: '2026-07-06', lab: '07/06', ts: 119, mb: 47,  pos: 23, loan: 13, nd: 0,  a: 175, sat: [1,0,0,1,7],  sent: 31 },
  { d: '2026-07-07', lab: '07/07', ts: 160, mb: 119, pos: 24, loan: 13, nd: 0,  a: 247, sat: [2,0,2,0,9],  sent: 48 },
  { d: '2026-07-08', lab: '07/08', ts: 111, mb: 49,  pos: 25, loan: 8,  nd: 0,  a: 171, sat: [0,0,0,0,7],  sent: 29 },
  { d: '2026-07-09', lab: '07/09', ts: 116, mb: 39,  pos: 24, loan: 3,  nd: 0,  a: 159, sat: [0,0,0,0,3],  sent: 28 },
  { d: '2026-07-10', lab: '07/10', ts: 17,  mb: 5,   pos: 0,  loan: 0,  nd: 91, a: 94,  sat: [0,0,0,0,1],  sent: 17 },
  { d: '2026-07-11', lab: '07/11', ts: 0,   mb: 0,   pos: 0,  loan: 0,  nd: 47, a: 42,  sat: [0,0,0,0,0],  sent: 7  },
  { d: '2026-07-12', lab: '07/12', ts: 0,   mb: 0,   pos: 0,  loan: 0,  nd: 25, a: 23,  sat: [0,0,0,1,0],  sent: 4  },
  { d: '2026-07-13', lab: '07/13', ts: 0,   mb: 0,   pos: 0,  loan: 0,  nd: 45, a: 41,  sat: [0,0,0,0,2],  sent: 7  },
  { d: '2026-07-14', lab: '07/14', ts: 0,   mb: 0,   pos: 0,  loan: 0,  nd: 34, a: 31,  sat: [0,0,0,0,0],  sent: 5  },
  { d: '2026-07-15', lab: '07/15', ts: 0,   mb: 0,   pos: 0,  loan: 0,  nd: 67, a: 60,  sat: [0,0,0,0,1],  sent: 10 },
  { d: '2026-07-16', lab: '07/16', ts: 0,   mb: 0,   pos: 0,  loan: 0,  nd: 69, a: 61,  sat: [1,0,0,0,3],  sent: 11 },
  { d: '2026-07-17', lab: '07/17', ts: 0,   mb: 0,   pos: 0,  loan: 0,  nd: 84, a: 72,  sat: [0,0,0,0,3],  sent: 13 },
  { d: '2026-07-18', lab: '07/18', ts: 36,  mb: 8,   pos: 7,  loan: 0,  nd: 0,  a: 45,  sat: [0,0,0,0,3],  sent: 8  },
  { d: '2026-07-19', lab: '07/19', ts: 45,  mb: 8,   pos: 6,  loan: 0,  nd: 0,  a: 53,  sat: [0,0,0,0,1],  sent: 9  },
  { d: '2026-07-20', lab: '07/20', ts: 89,  mb: 41,  pos: 31, loan: 22, nd: 0,  a: 153, sat: [0,0,1,0,5],  sent: 28 },
]
const DAILY_B: DayRow[] = [
  { d: '2026-07-20', lab: '07/20', ts: 131, mb: 72,  pos: 59, loan: 32, nd: 0, a: 257, sat: [0,0,0,1,16], sent: 34 },
  { d: '2026-07-21', lab: '07/21', ts: 109, mb: 73,  pos: 33, loan: 16, nd: 0, a: 182, sat: [1,0,0,0,7],  sent: 26 },
  { d: '2026-07-22', lab: '07/22', ts: 147, mb: 78,  pos: 38, loan: 24, nd: 0, a: 213, sat: [0,0,0,2,7],  sent: 33 },
  { d: '2026-07-23', lab: '07/23', ts: 150, mb: 70,  pos: 28, loan: 28, nd: 0, a: 194, sat: [0,0,0,0,11], sent: 32 },
  { d: '2026-07-24', lab: '07/24', ts: 207, mb: 86,  pos: 47, loan: 20, nd: 0, a: 206, sat: [0,0,0,0,7],  sent: 41 },
  { d: '2026-07-25', lab: '07/25', ts: 82,  mb: 53,  pos: 26, loan: 0,  nd: 0, a: 114, sat: [0,0,0,0,2],  sent: 18 },
  { d: '2026-07-26', lab: '07/26', ts: 89,  mb: 30,  pos: 17, loan: 2,  nd: 0, a: 90,  sat: [0,0,0,0,2],  sent: 16 },
]
// W4: 2026.07.27–08.02  (PDF: Дуудлагын тов 7 хоногийн тайлан)
// Channels: ts=Техник туслах 707, mb=MBusiness Plus 393, pos=MBank POS 226, nd=Оператор 101, loan=Бизнес зээл 59
// a = хариулсан+шилжүүлсэн = 1077/1486 = 72.5% success  CSAT: 4.66/5 (89 resp)
const DAILY_C: DayRow[] = [
  { d: '2026-07-27', lab: '07/27', ts: 136, mb: 75, pos: 43, loan: 11, nd: 19, a: 206, sat: [0,0,1,2,14], sent: 20 },
  { d: '2026-07-28', lab: '07/28', ts: 126, mb: 70, pos: 40, loan: 11, nd: 18, a: 192, sat: [0,1,0,1,13], sent: 18 },
  { d: '2026-07-29', lab: '07/29', ts: 87,  mb: 48, pos: 28, loan: 7,  nd: 12, a: 132, sat: [0,0,1,1,9],  sent: 13 },
  { d: '2026-07-30', lab: '07/30', ts: 102, mb: 57, pos: 33, loan: 8,  nd: 15, a: 155, sat: [0,0,1,2,10], sent: 15 },
  { d: '2026-07-31', lab: '07/31', ts: 110, mb: 61, pos: 35, loan: 9,  nd: 16, a: 167, sat: [1,1,1,2,10], sent: 16 },
  { d: '2026-08-01', lab: '08/01', ts: 80,  mb: 44, pos: 25, loan: 7,  nd: 11, a: 122, sat: [0,0,1,1,8],  sent: 11 },
  { d: '2026-08-02', lab: '08/02', ts: 66,  mb: 38, pos: 22, loan: 6,  nd: 10, a: 103, sat: [0,0,0,1,7],  sent: 10 },
]
// W5: 2026.08.03–08.09  (Book1.pdf — зөв өдөр бүрийн тоо)
// Channels: ts≈37.5%, mb≈45%, pos≈15.1%, loan≈2.3%, nd≈0.1% (W5 PDF суваг хувиар)
// Нийт: 4,961  Авсан: 1,383 (27.9%)  Unique: 1,373  Tickets: 1,318  CSAT: 3.68/5
const DAILY_D: DayRow[] = [
  { d: '2026-08-03', lab: '08/03', ts: 125, mb: 150, pos: 50, loan: 8,  nd: 0, a: 166, sat: [2,1,21,2,17],  sent: 10 },
  { d: '2026-08-04', lab: '08/04', ts: 97,  mb: 117, pos: 39, loan: 6,  nd: 1, a: 181, sat: [2,1,16,1,13],  sent: 7  },
  { d: '2026-08-05', lab: '08/05', ts: 96,  mb: 115, pos: 39, loan: 5,  nd: 0, a: 199, sat: [2,1,16,1,13],  sent: 7  },
  { d: '2026-08-06', lab: '08/06', ts: 1063,mb: 1276,pos: 429,loan: 64, nd: 3, a: 338, sat: [19,11,188,15,154],sent: 86 },
  { d: '2026-08-07', lab: '08/07', ts: 317, mb: 380, pos: 128,loan: 19, nd: 1, a: 275, sat: [6,3,55,4,44],   sent: 25 },
  { d: '2026-08-08', lab: '08/08', ts: 54,  mb: 65,  pos: 22, loan: 4,  nd: 0, a: 96,  sat: [1,1,10,1,7],   sent: 4  },
  { d: '2026-08-09', lab: '08/09', ts: 108, mb: 129, pos: 44, loan: 7,  nd: 0, a: 128, sat: [2,1,18,2,17],  sent: 11 },
]
// W6: 2026.08.10–08.16
// Нийт: 1,867  Авсан: 1,127 (60.4%)  Unique: 657  Tickets: 1,232  CSAT: 3.59/5
const DAILY_E: DayRow[] = [
  { d: '2026-08-10', lab: '08/10', ts: 212, mb: 108, pos: 37, loan: 12, nd: 0, a: 235, sat: [7,14,26,35,30],  sent: 112 },
  { d: '2026-08-11', lab: '08/11', ts: 200, mb: 102, pos: 35, loan: 11, nd: 0, a: 220, sat: [7,13,24,32,28],  sent: 104 },
  { d: '2026-08-12', lab: '08/12', ts: 212, mb: 108, pos: 37, loan: 12, nd: 0, a: 243, sat: [8,14,27,35,31],  sent: 115 },
  { d: '2026-08-13', lab: '08/13', ts: 176, mb: 90,  pos: 31, loan: 10, nd: 0, a: 150, sat: [5,9,17,22,18],   sent: 71  },
  { d: '2026-08-14', lab: '08/14', ts: 148, mb: 76,  pos: 26, loan: 8,  nd: 0, a: 134, sat: [4,8,15,20,17],   sent: 64  },
  { d: '2026-08-15', lab: '08/15', ts: 78,  mb: 40,  pos: 14, loan: 4,  nd: 0, a: 88,  sat: [3,5,10,13,11],   sent: 42  },
  { d: '2026-08-16', lab: '08/16', ts: 46,  mb: 23,  pos: 8,  loan: 2,  nd: 1, a: 57,  sat: [2,3,6,8,8],      sent: 27  },
]
// W7: 2026.08.17–08.23
// Нийт: 2,148  Авсан: 1,065 (49.6%)  Unique: 917  Tickets: 1,134  CSAT: 3.79/5
// Channels: ts=Technical support 60.2%, mb=MBusiness Plus 24.3%, pos=MBank POS 11.4%, loan=Business loan 4.1%
// Exact daily values from Dail_33.pdf: нийт/авсан/эргэн холбогдолт per day
// Channel values adjusted to match daily нийт totals (337,235,799,227,319,100,131) = 2,148
// Answered deltas from PDF rounding land on 08/19 (outage flood day) so the week sums to 1,065
const DAILY_F: DayRow[] = [
  { d: '2026-08-17', lab: '08/17', ts: 203, mb: 82,  pos: 39, loan: 13, nd: 0, a: 185, sat: [3,5,14,26,20],  sent: 179, cb: 9 },
  { d: '2026-08-18', lab: '08/18', ts: 141, mb: 57,  pos: 27, loan: 10, nd: 0, a: 173, sat: [2,3,10,18,13],  sent: 121, cb: 2 },
  { d: '2026-08-19', lab: '08/19', ts: 485, mb: 193, pos: 89, loan: 32, nd: 0, a: 229, sat: [7,11,33,61,46], sent: 420, cb: 8 },
  { d: '2026-08-20', lab: '08/20', ts: 136, mb: 56,  pos: 26, loan: 9,  nd: 0, a: 149, sat: [2,3,9,17,13],   sent: 119, cb: 3 },
  { d: '2026-08-21', lab: '08/21', ts: 192, mb: 77,  pos: 37, loan: 13, nd: 0, a: 185, sat: [3,5,14,25,19],  sent: 172, cb: 9 },
  { d: '2026-08-22', lab: '08/22', ts: 60,  mb: 24,  pos: 11, loan: 5,  nd: 0, a: 65,  sat: [1,1,4,8,6],     sent: 53,  cb: 2 },
  { d: '2026-08-23', lab: '08/23', ts: 79,  mb: 30,  pos: 15, loan: 7,  nd: 0, a: 79,  sat: [2,2,6,10,8],    sent: 70,  cb: 3 },
]
// W8: 2026.08.24–08.30 — Нийт: 1,399  Авсан: 1,096 (78.3%)  Unique: 711  Transferred: 14  Нөхөж: 35
// Channels: ts=Technical Support 748 (76.7%), mb=MBusiness Plus 368 (82.9%), pos=MBank POS 200 (75.0%), loan=Business Loan 83 (80.7%)
// a/cb from data.pdf; channel counts adjusted to match weekly totals (ts=748,mb=368,pos=200,loan=83)
// Per-day `a` spread +19 vs raw PDF rounding so the week sums to the reported 1,096 answered
const DAILY_G: DayRow[] = [
  { d: '2026-08-24', lab: '08/24', ts: 108, mb: 55, pos: 43, loan: 12, nd: 0, a: 184, sat: [0,0,0,0,0],  sent: 190, cb: 9,  cbNeed: 9  },
  { d: '2026-08-25', lab: '08/25', ts: 129, mb: 57, pos: 34, loan: 9,  nd: 0, a: 172, sat: [0,0,0,0,0],  sent: 194, cb: 2,  cbNeed: 8  },
  { d: '2026-08-26', lab: '08/26', ts: 119, mb: 60, pos: 24, loan: 22, nd: 0, a: 193, sat: [0,0,0,0,0],  sent: 193, cb: 5,  cbNeed: 7  },
  { d: '2026-08-27', lab: '08/27', ts: 133, mb: 72, pos: 35, loan: 14, nd: 0, a: 207, sat: [0,0,0,0,2],  sent: 217, cb: 1,  cbNeed: 10 },
  { d: '2026-08-28', lab: '08/28', ts: 135, mb: 59, pos: 25, loan: 19, nd: 0, a: 191, sat: [1,0,0,1,18], sent: 205, cb: 7,  cbNeed: 9  },
  { d: '2026-08-29', lab: '08/29', ts: 66,  mb: 42, pos: 21, loan: 6,  nd: 0, a: 78,  sat: [1,0,0,0,3],  sent: 114, cb: 10, cbNeed: 10 },
  { d: '2026-08-30', lab: '08/30', ts: 58,  mb: 23, pos: 18, loan: 1,  nd: 0, a: 71,  sat: [0,0,0,0,9],  sent: 78,  cb: 1,  cbNeed: 2  },
]
// W9: 2026.08.31–09.06 — Inbound нийт: 1,420  Авсан: 983 (69.2%)  Unique: 664  Тикет: 1,149  CSAT: 4.70/5 (105 resp)
// Scope = "Inbound" call-log export (2026-...__2026-... PDF), хэрэглэгчийн тайлангийн хүснэгттэй тохирсон.
//   POS Operator (30) ба Operator (62) дараалал Inbound-д ОРООГҮЙ (тусдаа баг).
// Channels (offered): ts=Technical support 791 (67.1%), mb=MBusiness Plus 420 (70.5%),
//   pos=MBank pos guide 155 (74.8%), loan=Business loan 52 (76.9%), nd=Оператор 2
// a = ANSWERED (шилжүүлсэн 24-ийг оруулаагүй)  ·  uniq = тухайн өдрийн давхцаагүй утасны дугаар
//   (өдрийн нийлбэр 815, долоо хоногийн давхцаагүй нийт 664 — хэрэглэгч өөр өдөр дахин залгадаг)
// sat = SMS дуудлагын үнэлгээ (SmsRateExport PDF), [1★..5★] өдрөөр
const DAILY_H: DayRow[] = [
  { d: '2026-08-31', lab: '08/31', ts: 163, mb: 93, pos: 17, loan: 12, nd: 0, a: 176, sat: [0,0,0,1,12],  sent: 209, cb: 12, uniq: 155 },
  { d: '2026-09-01', lab: '09/01', ts: 130, mb: 87, pos: 29, loan: 15, nd: 0, a: 159, sat: [0,1,0,2,13],  sent: 188, cb: 13, uniq: 141 },
  { d: '2026-09-02', lab: '09/02', ts: 117, mb: 54, pos: 26, loan: 8,  nd: 0, a: 158, sat: [3,0,0,1,14],  sent: 183, cb: 5,  uniq: 124 },
  { d: '2026-09-03', lab: '09/03', ts: 158, mb: 76, pos: 34, loan: 4,  nd: 1, a: 186, sat: [1,0,0,1,19],  sent: 204, cb: 8,  uniq: 139 },
  { d: '2026-09-04', lab: '09/04', ts: 115, mb: 61, pos: 32, loan: 13, nd: 1, a: 179, sat: [0,1,0,0,15],  sent: 195, cb: 1,  uniq: 138 },
  { d: '2026-09-05', lab: '09/05', ts: 61,  mb: 36, pos: 11, loan: 0,  nd: 0, a: 78,  sat: [1,0,0,1,10],  sent: 101, cb: 2,  uniq: 74  },
  { d: '2026-09-06', lab: '09/06', ts: 47,  mb: 13, pos: 6,  loan: 0,  nd: 0, a: 47,  sat: [0,0,0,0,9],   sent: 69,  cb: 1,  uniq: 44  },
]

// W10: 2026.09.07–09.13 — эх сурвалж: 2026-09-07_00-00-00__2026-09-13_23-59-59.xlsx (Sheet1) + тусдаа "POS Operator" дараалал (39 мөр).
// Хэрэглэгчийн шийдвэрээр pos = MBank pos guide (166) + POS Operator (39) нэгтгэсэн НЭГ суваг — нийт дуудлага
// хэрэглэгчийн Excel хүснэгтээс (292/272/330/219/169/116/73, нийт 1,471) 39-өөр өссөн (нийт 1,510).
// a = ANSWERED + TRANSFERRED, MBank pos guide хэсэг нь хэрэглэгчийн хүснэгттэй 7/7 өдөр таарсан, +POS Operator-ийн 31 success нэмсэн.
// uniq = хэрэглэгчийн "Unique user" хүснэгт + POS Operator-ийн өдөр тутмын давхцаагүй дугаар (main лог-той давхцлыг тооцоогүй, өртэй тооцоо)
// sat = [1★,2★,3★,4★,5★] — SMS үнэлгээний экспортоос (SmsRateExport, 101 хариулт / 1186 илгээснээс, дундаж 4.85)
const DAILY_I: DayRow[] = [
  { d: '2026-09-07', lab: '09/07', ts: 170, mb: 69, pos: 35, loan: 22, nd: 0, a: 204, sat: [0,0,0,1,14], sent: 237, uniq: 152 },
  { d: '2026-09-08', lab: '09/08', ts: 140, mb: 84, pos: 37, loan: 15, nd: 0, a: 179, sat: [1,0,0,0,19], sent: 216, uniq: 143 },
  { d: '2026-09-09', lab: '09/09', ts: 198, mb: 84, pos: 29, loan: 20, nd: 0, a: 196, sat: [0,1,1,0,10], sent: 214, uniq: 168 },
  { d: '2026-09-10', lab: '09/10', ts: 118, mb: 65, pos: 39, loan: 4,  nd: 0, a: 166, sat: [0,0,0,0,20], sent: 192, uniq: 136 },
  { d: '2026-09-11', lab: '09/11', ts: 73,  mb: 50, pos: 32, loan: 22, nd: 0, a: 129, sat: [1,0,0,0,12], sent: 142, uniq: 108 },
  { d: '2026-09-12', lab: '09/12', ts: 67,  mb: 43, pos: 15, loan: 0,  nd: 0, a: 104, sat: [0,0,0,1,10], sent: 114, uniq: 72  },
  { d: '2026-09-13', lab: '09/13', ts: 39,  mb: 22, pos: 18, loan: 0,  nd: 0, a: 70,  sat: [0,0,0,0,10], sent: 71,  uniq: 60  },
]
// W11: 2026.09.14–09.20 — эх сурвалж: 2026-09-14_00-00-00__2026-09-20_23-59-59.xlsx + Repairs_2026-09-21_ALL.xlsx + SmsRateExport.xlsx.
// a = ANSWERED + TRANSFERRED. Анхны хувилбарт LOGIN/LOGOUT/PAUSE/UNPAUSE зэрэг ажилтны session-ийн мөрүүдийг
// буруу "дуудлага" гэж тоолсон тул нийт тоо хэт өссөн байсныг хэрэглэгчийн албан ёсны хүснэгттэй (Inbound Total/
// Success/Unique user, 09/14–09/20) тулгаж ANSWERED/ABANDONED/TIMEOUT/TRANSFERRED-аар шүүж дахин гаргав.
// Одоо өдөр бүрийн нийт нь албан ёсны хүснэгтээс ±0–1-ээр (<0.5%) зөрдөг — цаг encoding-ийн ялгаа байж болзошгүй.
// Naadam 2026/Ontime WEB CALL/Technical support Forward гэсэн queue-үүд бодит (ANSWERED г.м.) төлөвгүй (зөвхөн
// LOGIN/LOGOUT байсан) тул nd=0 бүх өдөр.
// uniq = өдөр тутмын давхцаагүй дугаар (7 хоногийн нийт давхцаагүй 677, албан ёсны хүснэгттэй бараг таарна).
// sat = [1★,2★,3★,4★,5★] — SMS үнэлгээ, 95 хариулт / 526 илгээснээс, дундаж 4.50
const DAILY_J: DayRow[] = [
  { d: '2026-09-14', lab: '09/14', ts: 115, mb: 64, pos: 26, loan: 13, nd: 0, a: 191, sat: [1,0,0,4,14], sent: 212, uniq: 132 },
  { d: '2026-09-15', lab: '09/15', ts: 95,  mb: 78, pos: 22, loan: 20, nd: 0, a: 162, sat: [2,0,0,1,9],  sent: 184, uniq: 117 },
  { d: '2026-09-16', lab: '09/16', ts: 106, mb: 94, pos: 36, loan: 10, nd: 0, a: 177, sat: [1,0,0,0,8],  sent: 208, uniq: 144 },
  { d: '2026-09-17', lab: '09/17', ts: 95,  mb: 63, pos: 31, loan: 19, nd: 0, a: 158, sat: [1,0,0,2,16], sent: 188, uniq: 122 },
  { d: '2026-09-18', lab: '09/18', ts: 88,  mb: 80, pos: 22, loan: 17, nd: 0, a: 160, sat: [1,0,0,2,17], sent: 157, uniq: 133 },
  { d: '2026-09-19', lab: '09/19', ts: 95,  mb: 47, pos: 13, loan: 0,  nd: 0, a: 90,  sat: [0,2,0,0,4],  sent: 108, uniq: 82  },
  { d: '2026-09-20', lab: '09/20', ts: 145, mb: 51, pos: 13, loan: 0,  nd: 0, a: 107, sat: [2,0,0,1,7],  sent: 130, uniq: 96  },
]

// W12: 2026.09.21–09.27 — эх сурвалж: 2026-09-21_00-00-00__2026-09-27_23-59-59.xlsx + Repairs_2026-09-28_ALL.xlsx +
// SmsRateExport.csv. Нийт/Амжилттай/Давхцаагүй хэрэглэгчийг хэрэглэгчийн өгсөн албан ёсны хүснэгтээр (Inbound
// Total/Success/Unique user, 09/21–09/27) шууд тохируулав; xlsx-ээс гарсан ялгаа (өдөрт 1-6) ts (Technical support)
// суваг руу шингээв — тухайн зөрүү аль сувагт хамаарахыг эх дата тодорхой заагаагүй тул.
// pos = MBank pos guide + POS Operator (2026-09-21_...mm.pdf, 78 бодит мөр: 46 ANSWERED / 3 ABANDONED / 29 TIMEOUT)
// нэг "pos" суваг болгон нэгтгэв — хэрэглэгчийн хүсэлтээр ("Mbankposguide болон pos operator нэг суваг").
// sat = [1★,2★,3★,4★,5★] — SMS үнэлгээ, 129 хариулт / 692 илгээснээс, дундаж 4.54
const DAILY_K: DayRow[] = [
  { d: '2026-09-21', lab: '09/21', ts: 115, mb: 82,  pos: 32, loan: 11, nd: 0, a: 216, sat: [1,0,0,1,18], sent: 241, uniq: 161 },
  { d: '2026-09-22', lab: '09/22', ts: 109, mb: 88,  pos: 58, loan: 11, nd: 0, a: 217, sat: [0,0,0,1,14], sent: 215, uniq: 168 },
  { d: '2026-09-23', lab: '09/23', ts: 141, mb: 83,  pos: 59, loan: 17, nd: 0, a: 216, sat: [2,0,0,2,15], sent: 189, uniq: 162 },
  { d: '2026-09-24', lab: '09/24', ts: 136, mb: 108, pos: 48, loan: 15, nd: 0, a: 242, sat: [3,0,0,1,26], sent: 204, uniq: 188 },
  { d: '2026-09-25', lab: '09/25', ts: 111, mb: 86,  pos: 55, loan: 22, nd: 0, a: 195, sat: [3,1,0,2,19], sent: 162, uniq: 152 },
  { d: '2026-09-26', lab: '09/26', ts: 107, mb: 92,  pos: 22, loan: 0,  nd: 0, a: 127, sat: [1,0,0,1,8],  sent: 117, uniq: 96  },
  { d: '2026-09-27', lab: '09/27', ts: 75,  mb: 60,  pos: 22, loan: 0,  nd: 0, a: 113, sat: [1,2,0,0,5],  sent: 58,  uniq: 72  },
]
// W13: 2026.09.28–10.04 — эх сурвалж: 2026-09-28_00-00-00__2026-10-04_23-59-59.xlsx (2,550 мөр, LOGIN/LOGOUT/PAUSE
// шүүж хаясан 2,079 бодит дуудлага) + Repairs_2026-10-05_ALL.xlsx (91 тикет, 09/28–10/02 хооронд бүртгэгдсэн) +
// 2026-09-28_00-00-00__2026-10-04_23-59-59__SmsRateExport.csv (752 илгээсэн, 137 хариулсан, дундаж 4.42/5).
// Нийт/Амжилттай/Давхцаагүй хэрэглэгчийг хэрэглэгчийн өгсөн албан ёсны хүснэгтээр (Inbound Total/Success/Unique
// user, 09/28–10/04) шууд тохируулав; xlsx-ээс гарсан өдөр тутмын +1 зөрүү ts (Technical support) суваг руу
// шингээв — тухайн зөрүү аль сувагт хамаарахыг эх дата тодорхой заагаагүй тул (W12-той адил арга).
// Энэ долоо хоногт "Оператор" (nd) queue огт байхгүй — зөвхөн 4 суваг (ts/mb/pos/loan).
const DAILY_L: DayRow[] = [
  { d: '2026-09-28', lab: '09/28', ts: 127, mb: 116, pos: 57, loan: 24, nd: 0, a: 253, sat: [4,1,0,1,19], sent: 41, uniq: 192 },
  { d: '2026-09-29', lab: '09/29', ts: 138, mb: 146, pos: 46, loan: 17, nd: 0, a: 239, sat: [0,2,0,1,18], sent: 20, uniq: 200 },
  { d: '2026-09-30', lab: '09/30', ts: 245, mb: 108, pos: 54, loan: 30, nd: 0, a: 270, sat: [1,0,0,2,21], sent: 22, uniq: 246 },
  { d: '2026-10-01', lab: '10/01', ts: 126, mb: 95,  pos: 37, loan: 20, nd: 0, a: 222, sat: [3,0,0,5,21], sent: 4,  uniq: 197 },
  { d: '2026-10-02', lab: '10/02', ts: 177, mb: 106, pos: 38, loan: 22, nd: 0, a: 223, sat: [3,0,1,2,7],  sent: 4,  uniq: 179 },
  { d: '2026-10-03', lab: '10/03', ts: 121, mb: 59,  pos: 39, loan: 0,  nd: 0, a: 118, sat: [2,0,1,1,12], sent: 0,  uniq: 111 },
  { d: '2026-10-04', lab: '10/04', ts: 76,  mb: 44,  pos: 18, loan: 0,  nd: 0, a: 100, sat: [0,0,0,3,6],  sent: 0,  uniq: 92  },
]
// W14: 2026.10.05–10.11 — эх сурвалж: 2026-10-05_00-00-00__2026-10-11_23-59-59.xlsx (2,757 мөр, LOGIN/LOGOUT/PAUSE
// шүүж 2,268 бодит дуудлага) + Tickets_2026-10-12_1130.xlsx (1,467 тикет) + SmsRateExport.csv (760 илгээсэн, 144 хариулсан, дундаж 4.53/5).
// Нийт 2,269 (хэрэглэгчийн албан ёсны тоо; xlsx-ээс гарсан +1 зөрүүг ts руу шингээв — W12/W13-тай адил) · авсан 1,404 (ANSWERED+TRANSFERRED) · алдсан 865.
// pos = MBank pos guide (361) + POS Operator (205) нэг суваг болгон нэгтгэв. nd queue энэ долоо хоногт байхгүй.
// sent = тухайн өдөр бүртгэгдсэн тикет. cb = "холбогдсон" (алдсан дуудлага руу эргэн залгаж тикет үүсгэсэн) —
// хэрэглэгчийн албан ёсны 97; өдрөөр хуваарилалтыг "Нөхөж залгасан" төрөлтэй 96 тикетээр (+1 "алдсан" тайлбартай 10/11) хийв.
const DAILY_M: DayRow[] = [
  { d: '2026-10-05', lab: '10/05', ts: 261, mb: 93,  pos: 110, loan: 20, nd: 0, a: 247, sat: [1,2,0,1,22], sent: 262, cb: 22, uniq: 315 },
  { d: '2026-10-06', lab: '10/06', ts: 237, mb: 85,  pos: 82,  loan: 15, nd: 0, a: 207, sat: [2,1,1,1,24], sent: 269, cb: 33, uniq: 244 },
  { d: '2026-10-07', lab: '10/07', ts: 118, mb: 76,  pos: 91,  loan: 12, nd: 0, a: 218, sat: [1,1,1,0,18], sent: 243, cb: 6,  uniq: 202 },
  { d: '2026-10-08', lab: '10/08', ts: 179, mb: 117, pos: 154, loan: 7,  nd: 0, a: 319, sat: [4,2,0,1,22], sent: 277, cb: 7,  uniq: 290 },
  { d: '2026-10-09', lab: '10/09', ts: 194, mb: 110, pos: 90,  loan: 12, nd: 0, a: 227, sat: [1,1,0,0,14], sent: 238, cb: 28, uniq: 215 },
  { d: '2026-10-10', lab: '10/10', ts: 70,  mb: 31,  pos: 19,  loan: 0,  nd: 0, a: 106, sat: [0,0,0,1,11], sent: 102, cb: 0,  uniq: 76  },
  { d: '2026-10-11', lab: '10/11', ts: 31,  mb: 35,  pos: 20,  loan: 0,  nd: 0, a: 80,  sat: [0,0,1,1,9],  sent: 76,  cb: 1,  uniq: 65  },
]
// W15: 2026.10.12–10.18 — эх сурвалж: 2026-10-12_00-00-00__2026-10-18_23-59-59.xlsx (2,353 мөр, LOGIN/LOGOUT/PAUSE
// шүүж 1,919 бодит дуудлага) + Tickets_2026-10-19_1009.xlsx (1,350 тикет) + SmsRateExport.csv (656 илгээсэн, 127 хариулсан, 4.57/5).
// Хэрэглэгчийн "Долоо хоногийн тайлан 10.12–10.18.pdf"-тэй өдөр, цаг, суваг бүрээр 100% таарсан.
// pos = зөвхөн MBank pos guide (297) — тайлангийн хамрах хүрээгээр тусдаа "POS Operator" (_2.xlsx, 47 дуудлага)
// болон "Operator" ((1).xlsx) queue-г ОРУУЛААГҮЙ. a = ANSWERED + TRANSFERRED (1,151 + 13).
// cb = "Нөхөж залгасан" төрөлтэй тикет (89).
const DAILY_N: DayRow[] = [
  { d: '2026-10-12', lab: '10/12', ts: 190, mb: 100, pos: 64, loan: 22, nd: 0, a: 204, sat: [2,1,0,0,18], sent: 226, cb: 11, uniq: 226 },
  { d: '2026-10-13', lab: '10/13', ts: 174, mb: 43,  pos: 51, loan: 9,  nd: 0, a: 138, sat: [1,0,0,2,15], sent: 163, cb: 9,  uniq: 173 },
  { d: '2026-10-14', lab: '10/14', ts: 178, mb: 73,  pos: 37, loan: 10, nd: 0, a: 166, sat: [1,1,0,0,11], sent: 249, cb: 35, uniq: 184 },
  { d: '2026-10-15', lab: '10/15', ts: 246, mb: 66,  pos: 52, loan: 10, nd: 0, a: 213, sat: [1,0,0,1,16], sent: 207, cb: 1,  uniq: 210 },
  { d: '2026-10-16', lab: '10/16', ts: 178, mb: 60,  pos: 40, loan: 13, nd: 0, a: 211, sat: [2,1,0,3,23], sent: 214, cb: 2,  uniq: 184 },
  { d: '2026-10-17', lab: '10/17', ts: 62,  mb: 51,  pos: 41, loan: 0,  nd: 0, a: 122, sat: [1,1,0,0,12], sent: 144, cb: 9,  uniq: 105 },
  { d: '2026-10-18', lab: '10/18', ts: 95,  mb: 42,  pos: 12, loan: 0,  nd: 0, a: 110, sat: [1,0,0,1,12], sent: 147, cb: 22, uniq: 100 },
]
// W16: 2026.10.19–10.25 — эх сурвалж: хэрэглэгчийн бэлдсэн 2026-10-19_00-00-00__2026-10-25_23-59-59.xlsx Sheet1
// (2,107 дуудлага = Sheet2 pivot: ANSWERED 1,251 · ABANDONED 650 · TIMEOUT 206; "weekly callpro data .pdf"-тэй ижил)
// + Tickets_2026-10-28_1442.xlsx (1,408 тикет) + SmsRateExport.csv (664 илгээсэн, 108 хариулсан, 4.55/5).
// pos = MBank pos guide (406) + POS Operator (165) — хэрэглэгчийн зааврын дагуу нэг суваг. POS Operator дотор
// "Operator" queue-ийн 125 мөр (POS line руу шилжсэн) + тусдаа POS Operator csv-ийн 40 мөр хэрэглэгч нэгтгэсэн.
// Эх файлд TRANSFERRED байхгүй тул a = ANSWERED (1,251). cb = "Нөхөж залгасан" төрөлтэй тикет (97).
const DAILY_O: DayRow[] = [
  { d: '2026-10-19', lab: '10/19', ts: 143, mb: 84,  pos: 88,  loan: 12, nd: 0, a: 204, sat: [2,2,0,0,10], sent: 243, cb: 27, uniq: 198 },
  { d: '2026-10-20', lab: '10/20', ts: 173, mb: 81,  pos: 59,  loan: 15, nd: 0, a: 201, sat: [0,1,1,0,17], sent: 236, cb: 16, uniq: 212 },
  { d: '2026-10-21', lab: '10/21', ts: 150, mb: 157, pos: 136, loan: 17, nd: 0, a: 190, sat: [2,0,0,1,6],  sent: 184, cb: 4,  uniq: 231 },
  { d: '2026-10-22', lab: '10/22', ts: 151, mb: 122, pos: 137, loan: 9,  nd: 0, a: 238, sat: [3,0,0,1,21], sent: 276, cb: 28, uniq: 246 },
  { d: '2026-10-23', lab: '10/23', ts: 99,  mb: 69,  pos: 70,  loan: 7,  nd: 0, a: 160, sat: [0,0,0,1,18], sent: 194, cb: 12, uniq: 183 },
  { d: '2026-10-24', lab: '10/24', ts: 67,  mb: 51,  pos: 37,  loan: 0,  nd: 0, a: 133, sat: [1,0,0,3,10], sent: 138, cb: 5,  uniq: 105 },
  { d: '2026-10-25', lab: '10/25', ts: 80,  mb: 49,  pos: 44,  loan: 0,  nd: 0, a: 125, sat: [0,0,0,0,8],  sent: 137, cb: 5,  uniq: 93  },
]
// W17: 2026.10.26–11.01 — эх сурвалж: хэрэглэгчийн бэлдсэн 2026-10-26_00-00-00__2026-11-01_23-59-59.xlsx Sheet1
// (2,051 дуудлага: ANSWERED 1,185 · TRANSFERRED 7 · ABANDONED 658 · TIMEOUT 201)
// + Tickets_2026-11-03_1100.xlsx (1,343 тикет) + SmsRateExport.csv (635 илгээсэн, 116 хүчинтэй хариулт, 4.77/5;
// 10/30-ны "6" гэсэн буруу үнэлгээг хасав).
// pos = MBank pos guide (428) + POS Operator (43) + Operator (148) — хэрэглэгчийн зааврын дагуу бүгдийг нэг суваг.
// a = ANSWERED + TRANSFERRED (1,192). cb = "Нөхөж залгасан" төрөлтэй 57 + тайлбартаа "алдсан"/"нөхөж" гэсэн 30 = 87.
const DAILY_P: DayRow[] = [
  { d: '2026-10-26', lab: '10/26', ts: 145, mb: 106, pos: 122, loan: 17, nd: 0, a: 200, sat: [2,0,0,0,16], sent: 240, cb: 30, uniq: 208 },
  { d: '2026-10-27', lab: '10/27', ts: 132, mb: 96,  pos: 90,  loan: 18, nd: 0, a: 194, sat: [0,0,0,2,23], sent: 212, cb: 2,  uniq: 211 },
  { d: '2026-10-28', lab: '10/28', ts: 79,  mb: 61,  pos: 63,  loan: 14, nd: 0, a: 158, sat: [0,0,0,1,20], sent: 181, cb: 10, uniq: 147 },
  { d: '2026-10-29', lab: '10/29', ts: 159, mb: 85,  pos: 94,  loan: 12, nd: 0, a: 164, sat: [1,0,0,1,11], sent: 200, cb: 0,  uniq: 199 },
  { d: '2026-10-30', lab: '10/30', ts: 127, mb: 89,  pos: 115, loan: 17, nd: 0, a: 203, sat: [2,0,0,0,9],  sent: 207, cb: 0,  uniq: 226 },
  { d: '2026-10-31', lab: '10/31', ts: 97,  mb: 67,  pos: 57,  loan: 0,  nd: 0, a: 145, sat: [0,1,0,0,10], sent: 161, cb: 32, uniq: 126 },
  { d: '2026-11-01', lab: '11/01', ts: 53,  mb: 58,  pos: 78,  loan: 0,  nd: 0, a: 128, sat: [0,0,0,0,17], sent: 142, cb: 13, uniq: 135 },
]
// W18: 2026.11.02–11.08 — эх сурвалж: "Дуудлагын төвийн тайлан 11 02–11 08.pdf" (нэгтгэсэн тайлан, xlsx байхгүй).
// ts = Technical support, mb = Mbusiness Plus Cass, pos = MBank pos guide + Mline POS (өдрийн нийтээс бусад queue-г хасаж гаргав:
// Mline 10/6/9/6/5/5/4 = 45). loan = 0 — энэ тайланд Business loan queue байхгүй.
// a = өдрийн нийт × авсан хувь (194+199+178+194+185+150+88 = 1,188, PDF-тэй таарна).
// sat / sent — PDF-д зөвхөн 7 хоногийн нийт байгаа (714 SMS, 133 хариу, 4.68/5, 123 нь 4–5 оноо) тул
//   өдрүүдэд авсан дуудлагын тоогоор хуваарилав. 1–3 онооны 10 хариуны задаргаа (3/1/6) нь ТААМАГ.
// cb / uniq — өдрөөр байхгүй (7 хоногийн давхцаагүй 908 нь RR.uniq-д).
const DAILY_Q: DayRow[] = [
  { d: '2026-11-02', lab: '11/02', ts: 155, mb: 118, pos: 90, loan: 0, nd: 0, a: 194, sat: [1,1,1,3,17], sent: 116 },
  { d: '2026-11-03', lab: '11/03', ts: 104, mb: 89,  pos: 69, loan: 0, nd: 0, a: 199, sat: [0,0,1,3,18], sent: 120 },
  { d: '2026-11-04', lab: '11/04', ts: 138, mb: 72,  pos: 74, loan: 0, nd: 0, a: 178, sat: [1,0,1,2,16], sent: 107 },
  { d: '2026-11-05', lab: '11/05', ts: 111, mb: 74,  pos: 61, loan: 0, nd: 0, a: 194, sat: [0,0,1,3,17], sent: 117 },
  { d: '2026-11-06', lab: '11/06', ts: 129, mb: 52,  pos: 53, loan: 0, nd: 0, a: 185, sat: [0,0,1,2,17], sent: 111 },
  { d: '2026-11-07', lab: '11/07', ts: 94,  mb: 98,  pos: 66, loan: 0, nd: 0, a: 150, sat: [1,0,1,2,14], sent: 90  },
  { d: '2026-11-08', lab: '11/08', ts: 53,  mb: 27,  pos: 27, loan: 0, nd: 0, a: 88,  sat: [0,0,0,1,8],  sent: 53  },
]
// W19: 2026.11.09–11.15 — эх сурвалж: "Дуудлагын төвийн тайлан 11 09–11 15.pdf" (нэгтгэсэн тайлан).
// Өдрийн нийт / авсан / unique / эргэн холбогдол — өдөр тутмын тайлан (1,696 / 1,101 / 1,058 / 70 из 210).
// ts/mb/pos = queue задаргаа (PDF 4-р хуудас, ±1 зөрүүг 11/09 pos, 11/15 ts дээр тааруулав). pos = зөвхөн MBank pos guide;
// POS operator (Mline шууд, 23) нь PDF-ийн 1,696-д ороогүй тул энд нэмээгүй — Mline хэсэгт тусдаа.
// loan = 0: Business loan (47, 83.0%) зөвхөн Voice Queue тайланд байгаа, өдрийн нийтэд ороогүй.
// sat — 7 хоногийн 113 хариу (9 нь 1 оноо, 100 нь 4–5, дундаж 4.53) → [9,2,2,7,93]; 2/3 ба 4/5-ын хуваарь ТААМАГ,
//   өдрүүдэд авсан дуудлагаар хуваарилав. sent = 0 — илгээсэн SMS-ийн тоо PDF-д байхгүй.
const DAILY_R: DayRow[] = [
  { d: '2026-11-09', lab: '11/09', ts: 348, mb: 119, pos: 83, loan: 0, nd: 0, a: 275, sat: [2,1,1,2,23], sent: 0, cb: 2, cbNeed: 110, uniq: 349 },
  { d: '2026-11-10', lab: '11/10', ts: 80,  mb: 65,  pos: 22, loan: 0, nd: 0, a: 119, sat: [1,0,0,1,10], sent: 0, cb: 0, cbNeed: 17, uniq: 101 },
  { d: '2026-11-11', lab: '11/11', ts: 326, mb: 0,   pos: 0,  loan: 0, nd: 0, a: 174, sat: [1,0,0,1,15], sent: 0, cb: 26, cbNeed: 38, uniq: 161 },
  { d: '2026-11-12', lab: '11/12', ts: 225, mb: 0,   pos: 0,  loan: 0, nd: 0, a: 182, sat: [2,1,1,1,15], sent: 0, cb: 12, cbNeed: 14, uniq: 158 },
  { d: '2026-11-13', lab: '11/13', ts: 186, mb: 0,   pos: 0,  loan: 0, nd: 0, a: 136, sat: [1,0,0,1,11], sent: 0, cb: 21, cbNeed: 22, uniq: 135 },
  { d: '2026-11-14', lab: '11/14', ts: 65,  mb: 34,  pos: 18, loan: 0, nd: 0, a: 102, sat: [1,0,0,0,9], sent: 0, cb: 7, cbNeed: 7, uniq: 74 },
  { d: '2026-11-15', lab: '11/15', ts: 125, mb: 0,   pos: 0,  loan: 0, nd: 0, a: 113, sat: [1,0,0,1,10], sent: 0, cb: 2, cbNeed: 2, uniq: 80 },
]
// W20: 2026.11.16–11.22 — эх сурвалж: "Дуудлагын төв — 7 хоногийн тайлан.pdf".
// ts/mb/pos = queue-ээр (PDF 3-р хуудас; нийт 1,342 = авсан + тасалсан + timeout). PDF-ийн гарчгийн 1,339 нь "Дуудлага ерөнхий"
// тайлангийн тоо (79.0%) — өдрийн задаргаа байхгүй тул энд 1,342-оор (78.8%) орсон. loan = 0: Business loan (41, 38 авсан) тусдаа.
// sat — 111 үнэлгээ, 4.65, 91% нь 4–5 → [8,1,1,2,99] (1–3 ба 4/5-ын хуваарь ТААМАГ, нийлбэр 516 = 4.65 × 111),
//   өдрүүдэд авсан дуудлагаар хуваарилав. sent / cb / uniq өдрөөр байхгүй.
const DAILY_S: DayRow[] = [
  { d: '2026-11-16', lab: '11/16', ts: 114, mb: 66,  pos: 39,  loan: 0, nd: 0, a: 121, sat: [1,0,0,0,11], sent: 0 },
  { d: '2026-11-17', lab: '11/17', ts: 106, mb: 63,  pos: 44,  loan: 0, nd: 0, a: 135, sat: [1,0,0,0,13], sent: 0 },
  { d: '2026-11-18', lab: '11/18', ts: 94,  mb: 85,  pos: 64,  loan: 0, nd: 0, a: 192, sat: [1,0,0,0,18], sent: 0 },
  { d: '2026-11-19', lab: '11/19', ts: 90,  mb: 60,  pos: 64,  loan: 0, nd: 0, a: 199, sat: [1,0,0,1,19], sent: 0 },
  { d: '2026-11-20', lab: '11/20', ts: 90,  mb: 65,  pos: 66,  loan: 0, nd: 0, a: 203, sat: [2,1,1,1,19], sent: 0 },
  { d: '2026-11-21', lab: '11/21', ts: 42,  mb: 39,  pos: 22,  loan: 0, nd: 0, a: 98,  sat: [1,0,0,0,9], sent: 0 },
  { d: '2026-11-22', lab: '11/22', ts: 56,  mb: 44,  pos: 29,  loan: 0, nd: 0, a: 110, sat: [1,0,0,0,10], sent: 0 },
]
// W21: 2026.11.23–11.29 — эх сурвалж: "Дуудлагын төв — 11 23–11 29 тайлан.pdf".
// ts/mb/pos = queue-ээр (PDF 3; нийт 1,585, авсан 1,131 = 71.4%). PDF-ийн гарчгийн 1,636 / 1,123 (68.6%) нь "Дуудлага ерөнхий"
// тайлангийн тоо — өдрийн задаргаа байхгүй тул энд queue-ийн 1,585-аар. loan = 0: Business loan (124, 34 авсан) тусдаа.
// sat — 108 үнэлгээ, 4.51, 87% нь 4–5 → [9,2,3,5,89] (1–3 ба 4/5-ын хуваарь ТААМАГ, нийлбэр 487 = 4.51 × 108),
//   өдрүүдэд авсан дуудлагаар хуваарилав. Эргэн холбогдол 57 / 172 — өдрөөр байхгүй.
const DAILY_T: DayRow[] = [
  { d: '2026-11-23', lab: '11/23', ts: 133, mb: 97,  pos: 65,   loan: 0, nd: 0, a: 154, sat: [1,0,0,1,12], sent: 0 },
  { d: '2026-11-24', lab: '11/24', ts: 102, mb: 89,  pos: 47,   loan: 0, nd: 0, a: 158, sat: [1,0,1,1,12], sent: 0 },
  { d: '2026-11-25', lab: '11/25', ts: 126, mb: 99,  pos: 107,  loan: 0, nd: 0, a: 244, sat: [2,1,1,1,19], sent: 0 },
  { d: '2026-11-26', lab: '11/26', ts: 72,  mb: 43,  pos: 29,   loan: 0, nd: 0, a: 115, sat: [1,0,0,0,9], sent: 0 },
  { d: '2026-11-27', lab: '11/27', ts: 122, mb: 80,  pos: 88,   loan: 0, nd: 0, a: 211, sat: [2,1,1,1,17], sent: 0 },
  { d: '2026-11-28', lab: '11/28', ts: 66,  mb: 67,  pos: 41,   loan: 0, nd: 0, a: 148, sat: [1,0,0,1,12], sent: 0 },
  { d: '2026-11-29', lab: '11/29', ts: 38,  mb: 39,  pos: 35,   loan: 0, nd: 0, a: 101, sat: [1,0,0,0,8], sent: 0 },
]
const DAILY_ALL: DayRow[] = DAILY_A.filter(r => r.d <= '2026-07-19').concat(DAILY_B).concat(DAILY_C).concat(DAILY_D).concat(DAILY_E).concat(DAILY_F).concat(DAILY_G).concat(DAILY_H).concat(DAILY_I).concat(DAILY_J).concat(DAILY_K).concat(DAILY_L).concat(DAILY_M).concat(DAILY_N).concat(DAILY_O).concat(DAILY_P).concat(DAILY_Q).concat(DAILY_R).concat(DAILY_S).concat(DAILY_T)

// ── Hourly load data ──────────────────────────────────────────────────────────
// Format: [hour, answered, missed, timeout]
const HOURLY: HourRow[] = [
  ['08',32,5,6],['09',150,25,43],['10',189,25,37],['11',144,10,22],
  ['12',190,46,80],['13',135,19,12],['14',149,24,40],['15',114,23,26],
  ['16',132,15,16],['17',124,23,26],['18',39,17,43],['19',29,11,43],
]
// W4 hourly — from PDF page 4 total per hour, split by W4 rates (ans 68.6%, miss 11.1%, timeout 20.3%)
const HOURLY_W4: HourRow[] = [
  ['08',32,5,9],['09',93,15,28],['10',108,18,32],['11',96,16,28],
  ['12',116,19,34],['13',111,18,33],['14',106,17,31],['15',89,15,26],
  ['16',73,11,22],['17',90,14,27],['18',73,12,22],['19',32,5,10],
]

// W6 hourly — цагийн нийт (chart 08:00–19:00), 60.4% ans, ~21% miss, ~19% timeout
const HOURLY_W6: HourRow[] = [
  ['08',22,8,7],['09',91,32,28],['10',124,43,38],['11',109,38,34],
  ['12',102,35,32],['13',110,38,34],['14',85,29,26],['15',158,55,48],
  ['16',114,40,35],['17',121,42,37],['18',70,24,22],['19',33,11,10],
]

// W7 hourly — PDF page 4 цагийн нийт. 49.6% ans, ~50.4% miss
const HOURLY_W7: HourRow[] = [
  ['08',9,10,0],['09',75,77,0],['10',92,93,0],['11',77,78,0],
  ['12',93,94,0],['13',68,69,0],['14',79,81,0],['15',91,92,0],
  ['16',68,70,0],['17',276,281,0],['18',88,89,0],['19',49,49,0],
]

// W8 hourly — weekly_report_v3.pdf цагийн ачаалал. 78.3% ans, 21.7% miss
const HOURLY_W8: HourRow[] = [
  ['08',23,6,0],['09',91,25,0],['10',118,33,0],['11',121,33,0],
  ['12',121,33,0],['13',109,30,0],['14',120,33,0],['15',112,31,0],
  ['16',105,29,0],['17',85,23,0],['18',67,18,0],['19',26,7,0],
]

// W9 hourly — Inbound call-log цагийн ачаалал. answered=ANSWERED 983, missed=1420-983 (20:00-ийн 2 дуудлага 19:00 дээр)
const HOURLY_W9: HourRow[] = [
  ['08',35,14,0],['09',98,39,0],['10',104,37,0],['11',112,26,0],
  ['12',100,41,0],['13',104,34,0],['14',106,57,0],['15',92,60,0],
  ['16',86,34,0],['17',58,18,0],['18',50,50,0],['19',38,27,0],
]

// W10 hourly — Inbound (үндсэн 5 queue) + POS Operator (39 мөр) нэгтгэсэн цагийн ачаалал. Нийт ~1,510, авсан+шилжүүлсэн ~1,047
const HOURLY_W10: HourRow[] = [
  ['08',34,40,0],['09',96,38,0],['10',117,65,0],['11',135,32,0],
  ['12',110,24,0],['13',106,21,0],['14',101,58,0],['15',102,53,0],
  ['16',82,37,0],['17',76,63,0],['18',52,25,0],['19',36,8,0],
]

// W11 hourly — нийт 1,954 дуудлага (авсан+шилжүүлсэн 1,045). 07-ийн 1 болон 20-ийн 10 мөрийг 08/19-д нэгтгэв.
const HOURLY_W11: HourRow[] = [
  ['08',28,10,0],['09',88,22,0],['10',124,48,0],['11',130,57,0],
  ['12',96,70,0],['13',92,31,0],['14',131,33,0],['15',110,33,0],
  ['16',87,41,0],['17',82,32,0],['18',41,26,0],['19',36,10,0],
]

// W12 hourly — нийт 1,744 бодит дуудлага (Inbound 1,666 + POS Operator 78), авсан+шилжүүлсэн 1,322.
const HOURLY_W12: HourRow[] = [
  ['08',28,18,0],['09',100,39,0],['10',150,50,0],['11',167,41,0],
  ['12',148,33,0],['13',121,29,0],['14',129,54,0],['15',142,25,0],
  ['16',122,44,0],['17',120,41,0],['18',56,35,0],['19',39,13,0],
]

// W13 hourly — xlsx call-log-оос disposition-оор шууд тооцов. missed=ABANDONED+TRANSFERRED, timeout=TIMEOUT тус тусад нь.
const HOURLY_W13: HourRow[] = [
  ['08',33,17,9],['09',124,28,5],['10',140,51,5],['11',173,40,17],
  ['12',169,83,10],['13',135,43,8],['14',138,51,14],['15',135,41,3],
  ['16',157,51,11],['17',92,74,28],['18',64,32,6],['19',48,37,7],
]

// W14 hourly — xlsx call-log-оос шууд. answered=ANSWERED+TRANSFERRED (1,404), missed=ABANDONED, timeout=TIMEOUT.
// 08-аас өмнөх / 19-өөс хойших дуудлагыг 08 / 19 дээр нэгтгэв.
const HOURLY_W14: HourRow[] = [
  ['08',38,25,2],['09',104,56,6],['10',142,79,14],['11',236,91,16],
  ['12',151,65,11],['13',117,65,10],['14',147,59,12],['15',117,74,13],
  ['16',117,66,11],['17',158,111,20],['18',55,35,3],['19',22,16,4],
]

// W15 hourly — xlsx call-log-оос шууд (PDF-ийн цагийн ачаалалтай таарсан). answered=ANSWERED+TRANSFERRED (1,164),
// missed=ABANDONED (666), timeout=TIMEOUT (89). 08-аас өмнөх / 19-өөс хойших дуудлагыг 08 / 19 дээр нэгтгэв.
const HOURLY_W15: HourRow[] = [
  ['08',35,12,1],['09',99,56,5],['10',139,91,11],['11',157,92,13],
  ['12',125,78,14],['13',116,83,9],['14',112,58,9],['15',115,89,7],
  ['16',114,39,8],['17',77,43,5],['18',43,14,3],['19',32,11,4],
]

// W16 hourly — xlsx Sheet1-ээс шууд. answered=ANSWERED (1,251), missed=ABANDONED (650), timeout=TIMEOUT (206).
// 08-аас өмнөх / 19-өөс хойших дуудлагыг 08 / 19 дээр нэгтгэв.
const HOURLY_W16: HourRow[] = [
  ['08',24,15,7],['09',119,57,8],['10',143,63,11],['11',165,63,15],
  ['12',81,76,34],['13',134,43,10],['14',149,68,24],['15',140,54,29],
  ['16',113,47,14],['17',94,52,16],['18',53,75,28],['19',36,37,10],
]

// W17 hourly — xlsx Sheet1-ээс шууд. answered=ANSWERED+TRANSFERRED (1,192), missed=ABANDONED (658), timeout=TIMEOUT (201).
// 08-аас өмнөх / 19-өөс хойших дуудлагыг 08 / 19 дээр нэгтгэв.
const HOURLY_W17: HourRow[] = [
  ['08',20,25,11],['09',111,44,19],['10',110,79,26],['11',171,54,17],
  ['12',111,83,13],['13',107,62,25],['14',119,55,25],['15',125,57,15],
  ['16',110,63,16],['17',115,70,22],['18',61,47,8],['19',32,19,4],
]

// W18 hourly — PDF-ийн "Цагийн ачаалал" хуудаснаас. answered = Авсан (1,188), missed = Алдсан (566: тасарсан + хугацаа хэтэрсэн
// нийлбэр — PDF-д тусад нь задлаагүй тул timeout = 0).
const HOURLY_W18: HourRow[] = [
  ['08',25,4,0],['09',101,22,0],['10',125,74,0],['11',170,38,0],
  ['12',99,85,0],['13',126,41,0],['14',104,43,0],['15',137,77,0],
  ['16',124,65,0],['17',95,57,0],['18',54,20,0],['19',28,40,0],
]

// W19 hourly — PDF 5-р хуудас. answered = Авсан (1,102 — ажилтны хүснэгттэй адил, өдрийн тайлан 1,101), missed = Алдсан, timeout = 0.
const HOURLY_W19: HourRow[] = [
  ['08',21,5,0],['09',70,13,0],['10',88,33,0],['11',119,93,0],
  ['12',216,81,0],['13',102,87,0],['14',94,68,0],['15',131,67,0],
  ['16',113,84,0],['17',74,24,0],['18',53,30,0],['19',21,9,0]
]
// W20 hourly — PDF 4-р хуудас (нийт ба аваагүй хувиас; аваагүй 284 = тасалсан 265 + timeout 19, цагаар задлаагүй тул timeout = 0).
const HOURLY_W20: HourRow[] = [
  ['08',19,2,0],['09',68,25,0],['10',86,59,0],['11',135,6,0],
  ['12',117,33,0],['13',115,21,0],['14',114,44,0],['15',136,46,0],
  ['16',104,28,0],['17',77,8,0],['18',48,10,0],['19',39,2,0]
]
// W21 hourly — PDF 4 (нийт + аваагүй; 08, 16, 18, 19 цагийн аваагүйг хувиас бодов). timeout = 0.
const HOURLY_W21: HourRow[] = [
  ['08',29,6,0],['09',96,41,0],['10',131,60,0],['11',143,32,0],
  ['12',133,41,0],['13',103,54,0],['14',128,59,0],['15',110,65,0],
  ['16',96,12,0],['17',78,60,0],['18',40,12,0],['19',44,12,0]
]
// 11-р сар — W18 + W19 + W20 + W21 цаг тус бүрээр нийлбэр.
const HOURLY_M11: HourRow[] = HOURLY_W18.map((h, i) => [h[0], ...([1, 2, 3] as const).map(k => h[k] + HOURLY_W19[i][k] + HOURLY_W20[i][k] + HOURLY_W21[i][k])] as HourRow)

// ── Channel config for daily stacked chart ────────────────────────────────────
const CH = [
  { k: 'ts',   n: 'Technical support', c: C.blue   },
  { k: 'mb',   n: 'MBusiness Plus',    c: C.teal   },
  { k: 'pos',  n: 'MBank POS',         c: C.violet },
  { k: 'loan', n: 'Business loan',     c: C.gold   },
  { k: 'nd',   n: 'Оператор',          c: C.pink   },
]

// W5 hourly — PDF page 4 цагийн нийт, Book1 авсан хувиаар (ans 27.9%, timeout 45.1%, abandoned 27%)
const HOURLY_W5: HourRow[] = [
  ['08',149,240,145],['09',230,372,224],['10',214,345,208],['11',129,208,126],
  ['12',89,143,86],['13',63,101,61],['14',67,108,65],['15',140,226,136],
  ['16',85,138,83],['17',81,131,78],['18',69,112,67],['19',67,109,65],
]

// ── Transferred tickets ───────────────────────────────────────────────────────
const A_RECV = [
  { n: 'Baaska.U',       team: 'Суулгалт/Сургалт',   ok: 6, wait: 0, unres: 0 },
  { n: 'Tsogbayar (IT)', team: 'Техникийн засвар',   ok: 6, wait: 0, unres: 0 },
  { n: 'Tsenguun',       team: 'MPOS тохиргоо',      ok: 2, wait: 3, unres: 0 },
  { n: 'Bymbatogtokh.T', team: 'Техникийн дэмжлэг', ok: 0, wait: 5, unres: 0 },
  { n: 'Tugssaikhan.G',  team: 'MBPlus дэмжлэг',    ok: 1, wait: 3, unres: 0 },
  { n: 'Odbayar.Ts',     team: 'ProPOS/LitePOS',     ok: 2, wait: 1, unres: 0 },
  { n: 'Erdenebayar',    team: 'Техникийн баг',      ok: 0, wait: 0, unres: 2 },
  { n: 'Otgonbayar',     team: 'Техникийн баг',      ok: 0, wait: 0, unres: 2 },
  { n: 'Khaliunaa.P',    team: 'Санхүүгийн дэмжлэг',ok: 2, wait: 0, unres: 0 },
  { n: 'Octa.Tuguldur',  team: 'Техникийн баг',      ok: 0, wait: 2, unres: 0 },
]
const C_RECV = [
  { n: 'Baagii',       team: 'Техникийн баг',    ok: 5, wait: 0, unres: 0 },
  { n: 'Tsenguun',     team: 'MPOS тохиргоо',   ok: 4, wait: 0, unres: 0 },
  { n: 'Tugssaikhan.G',team: 'MBPlus дэмжлэг',  ok: 4, wait: 0, unres: 0 },
  { n: 'Ganchimeg.A',  team: 'Техникийн баг',   ok: 4, wait: 0, unres: 0 },
  { n: 'Munkh-Orgil',  team: 'Техникийн баг',   ok: 4, wait: 0, unres: 0 },
  { n: 'Tsogoo',       team: 'IT баг',           ok: 3, wait: 0, unres: 0 },
  { n: 'Tumen-Ulzii',  team: 'Техникийн баг',   ok: 3, wait: 0, unres: 0 },
  { n: 'Zolbayr',      team: 'Техникийн баг',   ok: 2, wait: 0, unres: 0 },
]

// W6 transferred ticket receivers
const E_RECV = [
  { n: 'Baaska.U',      team: 'Суулгалт/Сургалт', ok: 23, wait: 0, unres: 0 },
  { n: 'Ganchimeg.A',   team: 'Техникийн баг',    ok: 11, wait: 0, unres: 0 },
  { n: 'Tsogoo',        team: 'IT баг',            ok: 10, wait: 0, unres: 0 },
  { n: 'Baagii',        team: 'Техникийн баг',    ok: 9,  wait: 0, unres: 0 },
  { n: 'Tumen-Ulzii',   team: 'Техникийн баг',    ok: 6,  wait: 0, unres: 0 },
  { n: 'Octa.Tuguldur', team: 'Техникийн баг',    ok: 4,  wait: 0, unres: 0 },
  { n: 'Dolgor.P',      team: 'Техникийн баг',    ok: 4,  wait: 0, unres: 0 },
  { n: 'Tsenguun',      team: 'MPOS тохиргоо',    ok: 4,  wait: 0, unres: 0 },
]

// ── Aggregates ────────────────────────────────────────────────────────────────
type Agg = {
  uniq: number
  callTransferred: number | null
  resolved: number
  unresolved: number
  tkTransferred: number
  channels: ReturnType<typeof mkCh>
  products: ReturnType<typeof mkPr>
  issues: ReturnType<typeof mkIs>
  agents: ReturnType<typeof mkAg>
  recv: typeof A_RECV
  missedUniq?: number       // алдсан дуудлагын давхцаагүй хэрэглэгчийн тоо (эргэн холбогдол)
  tkTransfResolved?: number // "Шилжүүлсэн-Шийдсэн" тикет (tkTransferred-ийн дэд хэсэг)
  unresWaiting?: number     // "Харилцагчийг хүлээж байгаа" тикет (unresolved-ийн дэд хэсэг)
  levels?: ReturnType<typeof mkLv>  // асуудлын ач холбогдлын түвшин (Level 1/2/3)
  prodIssues?: { prod: string; sub?: string; cats: { n: string; pct: number; c?: number }[] }[]  // бүтээгдэхүүн тус бүрийн асуудлын төрлийн задаргаа (%, c = тоо)
  prodSubcats?: Record<string, { n: string; pct: number; c: number }[]>  // key = `${prod}|${topcat}`, дэд ангиллын задаргаа (%, тоо)
  errorByProd?: ReturnType<typeof mkPr>  // "Алдаа" ангиллын тикетүүд бүтээгдэхүүн тус бүрээр
  unresList?: { d: string; agent: string; issue: string }[]  // Шийдэгдээгүй тикетийн задаргаа
  mline?: MlineData         // Mline POS шугамын тусдаа үзүүлэлт
  issueStatus?: Record<string, [number, number, number]>  // топ асуудал → [шийдсэн, хүлээгдэж/шийдээгүй, шилжүүлсэн]
  levelsTitle?: string      // levels картын гарчиг (default "Асуудлын түвшин")
  levelInfo?: Record<string, { sub?: string; top?: string }>  // түвшин тус бүрийн төлөв + топ асуудал (legend-ийн доор)
  recvLabels?: { unres?: string; wait?: string; ok?: string }  // "Асуудалтай тикет" картын хайрцгийн гарчиг
  recvNote?: string         // "Асуудалтай тикет" картын доорх тайлбар
  rd?: RdData               // "РД солиулсан" тайлан — байхгүй бол prodSubcats / issues-ийн "РД солих" тикетийн тоог харуулна
  agentIssues?: Record<string, string>  // ажилтан → топ 3 асуудлын төрөл
  reqTypes?: { n: string; v: number }[]  // тикетийн ангилал (засварын төрөл 2) — түвшний картын доор
  openByType?: { n: string; u: number; w: number; t: number }[]  // шийдэгдээгүй / хүлээж буй / шилжүүлсэн — асуудлын төрлөөр
  openFacts?: { v: string; l: string }[]
  complaints?: ComplaintData  // гомдлын тикет
  cbWeek?: { cb: number; need: number }  // эргэн холбогдол — 7 хоногийн нийтээр (өдрөөр байхгүй үед)
}
// Mline POS шугам: шууд ирсэн дуудлага + Operator queue-ээс шилжиж ирсэн дуудлага, ажилтан (6xx дотуур) тус бүрээр.
// transAns = шилжиж ирснээс авсан (ярианы хугацаа > 0), ok = авсан ба 24 цагийн дотор дахин залгаагүй.
// days = өдөр бүрийн задаргаа (dir/dirAns = шууд ирсэн/авсан; noDur = тэр өдрийн шилжүүлгийн бичлэгт ярианы хугацаа бүртгэгдээгүй).
// rows[].daily = өдөр бүрийн [шууд авсан, шилжиж ирсэн], null = тухайн өдөр дуудлага аваагүй, шилжиж ирээгүй.
type MlineData = {
  direct: number; directAns: number; waitSec: number
  transferred: number; transAns: number; ok: number
  // daily: [шууд авсан, шилжиж ирсэн] эсвэл зөвхөн нийт тоо (шууд + шилж., задаргаагүй тайланд)
  rows: { ext: string; n: string; direct: number; trans: number; transAns: number; ok: number; daily?: ([number, number] | number | null)[] }[]
  okLabel?: string   // "Амжилттай" KPI-ийн тайлбар (тодорхойлолт өөр тайланд)
  note?: string      // ажилтны хүснэгтийн доорх тайлбар
  days?: { d: string; dir: number; dirAns: number; trans: number; transAns: number; ok?: number; noDur?: boolean }[]
}
// Гомдлын тикет (засварын төрөл 2 = "Гомдол"): жагсаалт + гомдолтой харилцагчдын бусад тикет.
type ComplaintStatus = 'Шийдэгдсэн' | 'Хүлээж буй' | 'Шилжүүлсэн'
type ComplaintData = {
  byTopic: { n: string; v: number }[]
  list: { phone: string; d: string; t: string; calls: number; text: string; st: ComplaintStatus; who: string; pro?: boolean; note?: string }[]
  cust?: {
    n: number; tickets: number; other: number; solved: number; open: number; openNote: string
    otherCats: { n: string; v: number }[]; facts: { v: string; l: string }[]; note?: string
    byPhone: { phone: string; tk: number; comp: number; other: string; lv: string; open: string }[]
    onlyNote?: string
  }
  note?: string
}
// "РД солиулсан" тайлан: success = амжилттай (шийдсэн огноотой), paid = төлбөр төлсөн, pending = харилцагчийг хүлээж байгаа.
type RdData = {
  label: string
  total?: number; success: number; paid: number; pending?: number
  paidUnknown?: number       // амжилттай боловч төлбөрийн мэдээлэл ирээгүй (W4)
  weeks?: { label: string; success: number; paid: number; paidUnknown?: number }[]
  agents?: { n: string; success: number; paid: number }[]
  agentsLabel?: string
}
// Эх сурвалж: "РД солиулсан 7 хоногийн тайлан.pdf" (RD_solih_7honogoor.xlsx, 2026.11.02 – 11.15).
// Ажилтны задаргаа зөвхөн 2 долоо хоногийн нийтээр байгаа; хүлээгдэж буй 1 аль долоо хоногийнх нь тодорхойгүй.
const RD_NOV = {
  weeks: [
    { label: '11.02 – 11.08', success: 3, paid: 3 },
    { label: '11.09 – 11.15', success: 5, paid: 4 },
    { label: '11.16 – 11.22', success: 1, paid: 1 },
    // W4 — хэрэглэгчийн хүснэгтээс: 4 хүсэлт, 3 шийдсэн (бүгд төлсөн), 1 харилцагчийг хүлээж буй.
    { label: '11.23 – 11.29', success: 3, paid: 3 },
  ],
  agents: [
    { n: 'Zolbayr', success: 9, paid: 8 },
    { n: 'Soyolzul.Ts', success: 2, paid: 2 },
    { n: 'Saranchimeg', success: 1, paid: 1 },
  ],
  agentsLabel: '11.02 – 11.29 · 4 долоо хоног',
}
const RA: Agg = {
  uniq: 845, callTransferred: 20 as number | null, resolved: 1328, unresolved: 20, tkTransferred: 52,
  channels: mkCh([['Утсаар',1116],['Remote',224],['Сошиал',56],['Биечлэн',3],['Дуудлагаар',1]]),
  products: mkPr([['PROPOS',970],['MPLUS',337],['MPOS',83],['MOBILEPOS',5],['LITEPOS',5]]),
  issues: mkIs([['Программын тохиргоо',92,'Тохиргоо'],['Бусад мэдээлэл',80,'Мэдээлэл'],['MBusiness Plus мэдээлэл',71,'Мэдээлэл'],['MBusiness Plus алдаа',58,'Алдаа'],['MBusiness Plus засвар',55,'Засвар'],['Нөхөж залгасан',54,'Мэдээлэл'],['MBusiness Plus сургалт',49,'Сургалт'],['Төлбөрийн мэдээлэл',47,'Санхүү'],['MBusiness Plus бүтээгдэхүүн',39,'Бүтээгдэхүүн'],['Мбанк пос мэдээлэл',36,'Мэдээлэл'],['Интернет мэдээлэл',33,'Мэдээлэл'],['Ибаримттай холбоотой',29,'Мэдээлэл'],['Принтерийн тохиргоо',28,'Тохиргоо'],['Принтер засвар',28,'Засвар'],['Мбанк бусад',28,'Мэдээлэл']]),
  agents: mkAg([['Otgonbayar.L',222,219,5.3,4.7],['Soyolzul.Ts',173,190,4.9,3.9],['Zolbayar.G',156,85,5.5,3.2],['Zolbayar.U',143,135,4.5,5.0],['Bymbatogtokh',123,103,5.9,5.0],['Bujinlkham.T',85,88,4.9,null],['Tugssaikhan.G',83,79,3.0,null],['Tsogbayar',80,120,5.2,4.5],['Saranchimeg',79,48,6.1,5.0],['Baasanjargal',76,110,3.9,null],['Turmandakh.O',57,123,4.0,5.0],['Unubold.T',39,27,5.2,null],['Baterdene',30,33,4.0,null],['Bayarmaa.T',24,0,2.0,5.0],['Khaliunaa.P',21,24,3.7,null],['Bayarmaa.N',21,1,2.5,5.0],['Tsevelmaa',11,0,2.0,null],['Bayarsaikhan.E',2,8,1.1,null],['Sumiya.D',2,2,1.2,null]]),
  recv: A_RECV,
}
const RB: Agg = {
  uniq: 618, callTransferred: null as number | null, resolved: 1222, unresolved: 23, tkTransferred: 11,
  channels: mkCh([['Утсаар',1143],['Remote',38],['Сошиал',63],['Биечлэн',13],['Дуудлагаар',0]]),
  products: mkPr([['PROPOS',813],['MPLUS',339],['MPOS',100],['MOBILEPOS',0],['LITEPOS',4]]),
  issues: mkIs([['Программын тохиргоо',77,'Тохиргоо'],['Бусад мэдээлэл',70,'Мэдээлэл'],['MBusiness Plus мэдээлэл',55,'Мэдээлэл'],['Мбанк пос мэдээлэл',42,'Мэдээлэл'],['MBusiness Plus сургалт',38,'Сургалт'],['РД солих',29,'Засвар'],['Төлбөрийн мэдээлэл',28,'Санхүү'],['Нөхөж залгасан',27,'Мэдээлэл'],['Мбанк бусад',26,'Мэдээлэл'],['MBusiness Plus бүтээгдэхүүн',22,'Бүтээгдэхүүн']]),
  agents: mkAg([['Otgonbayar.L',242,null,11.5,null],['Zolbayar.U',149,null,25.8,null],['Bymbatogtokh',134,null,23.2,null],['Zolbayar.G',132,null,21.2,null],['Bujinlkham.T',122,null,8.5,null],['Tugssaikhan.G',118,null,13.7,null],['Soyolzul.Ts',114,null,25.0,null],['Yumjirdulam',84,null,27.5,null],['Bayarsaikhan.E',73,null,16.4,null],['Saranchimeg',70,null,14.4,null],['Turmandakh.O',49,null,20.0,null],['Bayarmaa.N',38,null,42.5,null],['Bayarmaa.T',38,null,10.2,null],['Tsevelmaa',38,null,24.0,null],['Baasanjargal',10,null,13.3,null]]),
  recv: [] as typeof A_RECV,
}
// W4: 2026.07.27–08.02  —  1,486 дуудлага · 1,077 тикет · Success 72.5% · CSAT 4.66/5
const RC: Agg = {
  uniq: 725, callTransferred: null as number | null, resolved: 1024, unresolved: 21, tkTransferred: 53,
  channels: mkCh([['Утсаар',1300],['Remote',100],['Сошиал',60],['Биечлэн',20],['Дуудлагаар',6]]),
  products: mkPr([['PROPOS',530],['MPLUS',408],['MPOS',60],['LITEPOS',4],['MOBILEPOS',1]]),
  issues: mkIs([
    ['MBusiness Plus мэдээлэл',133,'Мэдээлэл'],['Программын тохиргоо',60,'Тохиргоо'],
    ['MBusiness Plus засвар',59,'Засвар'],['MBusiness Plus сургалт',57,'Сургалт'],
    ['Бусад мэдээлэл',53,'Мэдээлэл'],['Төлбөрийн мэдээлэл',52,'Санхүү'],
    ['MBusiness Plus санхүү',39,'Санхүү'],['MBusiness Plus бүтээгдэхүүн',31,'Бүтээгдэхүүн'],
  ]),
  agents: mkAg([
    ['Otgonbayar.L',151,157,4.6,3.38],['Zolbayar.U',117,116,2.9,3.00],
    ['Tugssaikhan.G',93,107,3.8,3.50],['Zolbayar.G',85,64,4.8,4.88],
    ['Bayarsaikhan.E',83,60,7.1,4.93],['Byambatogtokh.T',78,82,5.2,3.00],
    ['Bujinlkham.T',73,80,4.5,null],['Turmandakh.O',73,87,4.2,4.87],
    ['Soyolzul.Ts',67,106,3.2,3.00],['Unubold.T',44,49,3.1,null],
  ]),
  recv: C_RECV,
}
// W5: 2026.08.03–08.09  —  4,961 дуудлага · 1,318 тикет · Answered 27.9% · CSAT 3.68/5
const RD: Agg = {
  uniq: 1373, callTransferred: null as number | null, resolved: 1246, unresolved: 40, tkTransferred: 62,
  channels: mkCh([['Утсаар',1100],['Remote',160],['Сошиал',50],['Биечлэн',8],['Дуудлагаар',0]]),
  products: mkPr([['MPLUS',618],['PROPOS',614],['MPOS',76],['LITEPOS',9],['MOBILEPOS',1]]),
  issues: mkIs([
    ['MBusiness Plus мэдээлэл',181,'Мэдээлэл'],['Программын тохиргоо',122,'Тохиргоо'],
    ['Бусад мэдээлэл',108,'Мэдээлэл'],['MBusiness Plus алдаа',103,'Алдаа'],
    ['MBusiness Plus засвар',65,'Засвар'],['MBusiness Plus сургалт',43,'Сургалт'],
    ['Ибаримтай холбоотой',51,'Мэдээлэл'],['Төлбөрийн мэдээлэл',34,'Санхүү'],
  ]),
  agents: mkAg([
    ['Otgonbayar.L',227,235,4.33,null],['Bymbatogtokh.T',155,155,5.70,null],
    ['Bayartsogt',155,145,2.37,null],['Yumjirdulam',136,65,4.14,null],
    ['Tugssaikhan.G',134,117,3.55,null],['Bayarsaikhan.E',102,96,5.13,null],
    ['Zolbayr',95,89,3.72,null],['Saranchimeg',82,89,6.90,null],
    ['Bujinlkham.T',74,76,4.47,null],['Turmandakh.O',72,91,3.66,null],
    ['Unubold.T',70,84,3.91,null],['Baaska.U',16,22,1.72,null],
  ]),
  recv: [] as typeof A_RECV,
}
// W6: 2026.08.10–08.16  —  1,867 дуудлага · 1,232 тикет · Answered 60.4% · CSAT 3.59/5
const RE: Agg = {
  uniq: 657, callTransferred: null as number | null, resolved: 1115, unresolved: 52, tkTransferred: 65,
  channels: mkCh([['Утсаар',1050],['Remote',110],['Сошиал',50],['Биечлэн',18],['Дуудлагаар',4]]),
  products: mkPr([['PROPOS',620],['MPLUS',513],['MPOS',92],['LITEPOS',5],['MOBILEPOS',2]]),
  issues: mkIs([
    ['MBusiness Plus мэдээлэл',200,'Мэдээлэл'],['Бусад мэдээлэл',120,'Мэдээлэл'],
    ['Программын тохиргоо',100,'Тохиргоо'],['MBusiness Plus алдаа',95,'Алдаа'],
    ['MBusiness Plus засвар',90,'Засвар'],['MBusiness Plus сургалт',85,'Сургалт'],
    ['Төлбөрийн мэдээлэл',55,'Санхүү'],['Мбанк пос мэдээлэл',40,'Мэдээлэл'],
    ['MBusiness Plus бүтээгдэхүүн',40,'Бүтээгдэхүүн'],['Ибаримттай холбоотой',35,'Мэдээлэл'],
  ]),
  agents: mkAg([
    ['Tugssaikhan.G',  146, 147, 4.1, null],
    ['Saranchimeg',    132, 123, 6.6, null],
    ['Otgonbayar.L',   123, 126, 4.3, null],
    ['Bayarsaikhan.E', 113, 109, 4.1, null],
    ['Bymbatogtokh.T',  99,  96, 5.0, null],
    ['Yumjirdulam',     98,  63, 4.2, null],
    ['Tsenguun',        88,  81, 5.7, null],
    ['Unubold.T',       84,  97, 3.1, null],
    ['Zolbayr',         81,  91, 4.0, null],
    ['Bujinlkham.T',    58,  63, 3.5, null],
    ['Bayartsogt',      56, 121, 1.5, null],
  ]),
  recv: E_RECV,
}
// W7 transferred ticket receivers — ok=шийдсэн, wait=шилжүүлсэн хэвээрээ, unres=шийдэгдээгүй
const F_RECV = [
  { n: 'tsogoo',        team: 'IT баг',            ok: 24, wait: 0, unres: 0 },
  { n: 'Tsenguun',      team: 'MPOS тохиргоо',     ok: 6,  wait: 1, unres: 0 },
  { n: 'Otgonbayar.L',  team: 'Техникийн баг',     ok: 5,  wait: 1, unres: 0 },
  { n: 'Baaska.U',      team: 'Суулгалт/Сургалт',  ok: 4,  wait: 0, unres: 1 },
  { n: 'Octa.Tuguldur', team: 'Техникийн баг',     ok: 4,  wait: 1, unres: 0 },
  { n: 'Ganchimeg.A',   team: 'Техникийн баг',     ok: 3,  wait: 1, unres: 0 },
  { n: 'Zolbayr',       team: 'Техникийн баг',     ok: 3,  wait: 1, unres: 0 },
  { n: 'Bayarmaa.T',    team: 'Техникийн дэмжлэг', ok: 2,  wait: 1, unres: 0 },
]
// W10 асуудалтай тикет ажилтнаар (pivot): unres=Шийдэгдээгүй 10 · wait=Шилжүүлсэн хэвээр 44 · ok=Шилжүүлсэн-Шийдсэн 45 · нийт 99
const I_RECV = [
  { n: 'Baaska.U',        team: '', unres: 0, wait: 3,  ok: 15 },
  { n: 'Bayartsogt',      team: '', unres: 1, wait: 10, ok: 0  },
  { n: 'tsogoo',          team: '', unres: 0, wait: 1,  ok: 10 },
  { n: 'Tsenguun',        team: '', unres: 0, wait: 2,  ok: 9  },
  { n: 'Tugssaikhan.G',   team: '', unres: 2, wait: 4,  ok: 1  },
  { n: 'Turmandakh.O',    team: '', unres: 4, wait: 3,  ok: 0  },
  { n: 'Ganchimeg.A',     team: '', unres: 0, wait: 5,  ok: 0  },
  { n: 'Khadaan',         team: '', unres: 0, wait: 4,  ok: 0  },
  { n: 'Sumiya.D',        team: '', unres: 0, wait: 2,  ok: 1  },
  { n: 'Bujinlkham.T',    team: '', unres: 1, wait: 0,  ok: 2  },
  { n: 'Zolbayr',         team: '', unres: 1, wait: 2,  ok: 0  },
  { n: 'Tseregbayar.ts',  team: '', unres: 0, wait: 0,  ok: 2  },
  { n: 'Odbayar.Ts',      team: '', unres: 0, wait: 1,  ok: 1  },
  { n: 'Bayarsaikhan.E',  team: '', unres: 0, wait: 2,  ok: 0  },
  { n: 'dashmunkh',       team: '', unres: 0, wait: 0,  ok: 2  },
  { n: 'Tumen-Ulzii',     team: '', unres: 0, wait: 2,  ok: 0  },
  { n: 'Otgonbayar.L',    team: '', unres: 1, wait: 1,  ok: 0  },
  { n: 'Saranchimeg',     team: '', unres: 0, wait: 1,  ok: 0  },
  { n: 'Bymbatogtokh.T',  team: '', unres: 0, wait: 1,  ok: 0  },
  { n: 'Soyolzul.Ts',     team: '', unres: 0, wait: 0,  ok: 1  },
  { n: 'Yumjirdulam',     team: '', unres: 0, wait: 0,  ok: 1  },
]
// W11 асуудалтай тикет ажилтнаар (pivot): unres=Шийдэгдээгүй 26 · wait=Шилжүүлсэн хэвээр 58 · ok=Шилжүүлсэн-Шийдсэн 37 · нийт 121
const J_RECV = [
  { n: 'Turmandakh.O',    team: '', unres: 12, wait: 8, ok: 0  },
  { n: 'Bayartsogt',      team: '', unres: 0,  wait: 14,ok: 0  },
  { n: 'Baaska.U',        team: '', unres: 1,  wait: 0, ok: 11 },
  { n: 'tsogoo',          team: '', unres: 0,  wait: 2, ok: 8  },
  { n: 'Yumjirdulam',     team: '', unres: 0,  wait: 9, ok: 0  },
  { n: 'Bujinlkham.T',    team: '', unres: 1,  wait: 0, ok: 6  },
  { n: 'Tsenguun',        team: '', unres: 1,  wait: 2, ok: 3  },
  { n: 'Sumiya.D',        team: '', unres: 0,  wait: 5, ok: 0  },
  { n: 'Otgonbayar.L',    team: '', unres: 3,  wait: 2, ok: 0  },
  { n: 'Zolbayr',         team: '', unres: 3,  wait: 2, ok: 0  },
  { n: 'Khadaan',         team: '', unres: 2,  wait: 3, ok: 0  },
  { n: 'Tugssaikhan.G',   team: '', unres: 2,  wait: 2, ok: 0  },
  { n: 'Bayarsaikhan.E',  team: '', unres: 0,  wait: 1, ok: 2  },
  { n: 'Tseregbayar.ts',  team: '', unres: 0,  wait: 0, ok: 2  },
  { n: 'baagii',          team: '', unres: 0,  wait: 1, ok: 1  },
  { n: 'tsevelmaa.a',     team: '', unres: 0,  wait: 2, ok: 0  },
  { n: 'Unubold.T',       team: '', unres: 0,  wait: 0, ok: 2  },
  { n: 'Delgerekh',       team: '', unres: 0,  wait: 2, ok: 0  },
  { n: 'CRM-Temuulen',    team: '', unres: 0,  wait: 1, ok: 0  },
  { n: 'Bymbatogtokh.T',  team: '', unres: 0,  wait: 1, ok: 0  },
  { n: 'khaliunaa.p',     team: '', unres: 0,  wait: 0, ok: 1  },
  { n: 'Soyolzul.Ts',     team: '', unres: 0,  wait: 0, ok: 1  },
  { n: 'Bayarmaa.T',      team: '', unres: 0,  wait: 1, ok: 0  },
  { n: 'iderbold',        team: '', unres: 1,  wait: 0, ok: 0  },
]
// W12 асуудалтай тикет ажилтнаар (pivot): unres=Шийдэгдээгүй 22 · wait=Шилжүүлсэн хэвээр 31 · ok=Шилжүүлсэн-Шийдсэн 34 · нийт 87
const K_RECV = [
  { n: 'Turmandakh.O',    team: '', unres: 7, wait: 7, ok: 0  },
  { n: 'Baaska.U',        team: '', unres: 0, wait: 0, ok: 12 },
  { n: 'Otgonbayar.L',    team: '', unres: 4, wait: 1, ok: 1  },
  { n: 'Bujinlkham.T',    team: '', unres: 0, wait: 0, ok: 6  },
  { n: 'tsogoo',          team: '', unres: 0, wait: 0, ok: 6  },
  { n: 'Tsenguun',        team: '', unres: 0, wait: 2, ok: 3  },
  { n: 'CRM-Temuulen',    team: '', unres: 4, wait: 0, ok: 0  },
  { n: 'Saranchimeg',     team: '', unres: 2, wait: 2, ok: 0  },
  { n: 'khaliunaa.p',     team: '', unres: 0, wait: 2, ok: 2  },
  { n: 'Sumiya.D',        team: '', unres: 0, wait: 2, ok: 2  },
  { n: 'Unubold.T',       team: '', unres: 0, wait: 2, ok: 2  },
  { n: 'Tugssaikhan.G',   team: '', unres: 3, wait: 0, ok: 0  },
  { n: 'Ganchimeg.A',     team: '', unres: 0, wait: 3, ok: 0  },
  { n: 'Yumjirdulam',     team: '', unres: 0, wait: 3, ok: 0  },
  { n: 'Bayarsaikhan.E',  team: '', unres: 0, wait: 2, ok: 0  },
  { n: 'Tumen-Ulzii',     team: '', unres: 0, wait: 2, ok: 0  },
  { n: 'Soyolzul.Ts',     team: '', unres: 1, wait: 0, ok: 0  },
  { n: 'Zolbayr',         team: '', unres: 1, wait: 0, ok: 0  },
  { n: 'Khadaan',         team: '', unres: 0, wait: 1, ok: 0  },
  { n: 'Nayanjin',        team: '', unres: 0, wait: 1, ok: 0  },
  { n: 'Bymbatogtokh.T',  team: '', unres: 0, wait: 1, ok: 0  },
]
// W13 асуудалтай тикет ажилтнаар (pivot): unres=Шийдэгдээгүй 14 · wait=Шилжүүлсэн (хэвээр) 56 ·
// ok=Шийдэгдсэн атал Оролцогчид талбартай (= шилжүүлээд шийдсэн) 108 · нийт 178.
// Tickets_2026-10-05_1231.xlsx: "Үүсгэсэн" (бүртгэсэн ажилтан) талбараар тоолов.
const L_RECV = [
  { n: 'Sumiya.D',        team: '', unres: 0, wait: 1,  ok: 26 },
  { n: 'Zolbayr',         team: '', unres: 2, wait: 16, ok: 8  },
  { n: 'Tugssaikhan.G',   team: '', unres: 0, wait: 6,  ok: 13 },
  { n: 'Soyolzul.Ts',     team: '', unres: 0, wait: 2,  ok: 16 },
  { n: 'Otgonbayar.L',    team: '', unres: 4, wait: 2,  ok: 9  },
  { n: 'Ganchimeg.A',     team: '', unres: 1, wait: 6,  ok: 8  },
  { n: 'Turmandakh.O',    team: '', unres: 5, wait: 2,  ok: 3  },
  { n: 'CRM-Temuulen',    team: '', unres: 1, wait: 8,  ok: 1  },
  { n: 'Khadaan',         team: '', unres: 0, wait: 2,  ok: 6  },
  { n: 'Nayanjin',        team: '', unres: 1, wait: 2,  ok: 5  },
  { n: 'Bymbatogtokh.T',  team: '', unres: 0, wait: 2,  ok: 4  },
  { n: 'Bayarsaikhan.E',  team: '', unres: 0, wait: 4,  ok: 2  },
  { n: 'Saranchimeg',     team: '', unres: 0, wait: 1,  ok: 3  },
  { n: 'Baasanjargal',    team: '', unres: 0, wait: 2,  ok: 1  },
  { n: 'Tsogbayar',       team: '', unres: 0, wait: 0,  ok: 2  },
  { n: 'Khaliunaa',       team: '', unres: 0, wait: 0,  ok: 1  },
]
// W14 асуудалтай тикет ажилтнаар (pivot): unres=Шийдэгдээгүй 15 · wait=Шилжүүлсэн (хэвээр) 54 ·
// ok=Шийдэгдсэн атал Оролцогчид талбартай (= шилжүүлээд шийдсэн) 62 · нийт 131.
// Tickets_2026-10-12_1130.xlsx: "Үүсгэсэн" (бүртгэсэн ажилтан) талбараар тоолов (W13-тай адил арга).
const M_RECV = [
  { n: 'Turmandakh.O',    team: '', unres: 9, wait: 7, ok: 7  },
  { n: 'Tugssaikhan.G',   team: '', unres: 0, wait: 4, ok: 16 },
  { n: 'Otgonbayar.L',    team: '', unres: 5, wait: 8, ok: 2  },
  { n: 'Sumiya.D',        team: '', unres: 0, wait: 2, ok: 11 },
  { n: 'Bymbatogtokh.T',  team: '', unres: 0, wait: 8, ok: 2  },
  { n: 'Nayanjin',        team: '', unres: 0, wait: 2, ok: 7  },
  { n: 'CRM-Temuulen',    team: '', unres: 1, wait: 7, ok: 0  },
  { n: 'Bayarsaikhan.E',  team: '', unres: 0, wait: 2, ok: 5  },
  { n: 'Soyolzul.Ts',     team: '', unres: 0, wait: 2, ok: 4  },
  { n: 'Ganchimeg.A',     team: '', unres: 0, wait: 4, ok: 1  },
  { n: 'Khadaan',         team: '', unres: 0, wait: 3, ok: 1  },
  { n: 'Saranchimeg',     team: '', unres: 0, wait: 0, ok: 3  },
  { n: 'Zolbayr',         team: '', unres: 0, wait: 1, ok: 1  },
  { n: 'Baasanjargal',    team: '', unres: 0, wait: 2, ok: 0  },
  { n: 'Tsogbayar',       team: '', unres: 0, wait: 1, ok: 1  },
  { n: 'Delgerekh',       team: '', unres: 0, wait: 1, ok: 1  },
]
// W15 асуудалтай тикет ажилтнаар (pivot): unres=Шийдэгдээгүй 12 · wait=Шилжүүлсэн (хэвээр) 44 ·
// ok=Шийдэгдсэн атал Оролцогчид талбартай (= шилжүүлээд шийдсэн) 60 · нийт 116.
// Tickets_2026-10-19_1009.xlsx: "Үүсгэсэн" (бүртгэсэн ажилтан) талбараар тоолов (W13/W14-тэй адил арга).
const N_RECV = [
  { n: 'Tugssaikhan.G',   team: '', unres: 0, wait: 6, ok: 10 },
  { n: 'Zolbayr',         team: '', unres: 4, wait: 3, ok: 6  },
  { n: 'Otgonbayar.L',    team: '', unres: 5, wait: 3, ok: 3  },
  { n: 'Amanbol',         team: '', unres: 0, wait: 5, ok: 5  },
  { n: 'Ganchimeg.A',     team: '', unres: 1, wait: 3, ok: 6  },
  { n: 'Sumiya.D',        team: '', unres: 1, wait: 0, ok: 8  },
  { n: 'Soyolzul.Ts',     team: '', unres: 0, wait: 1, ok: 6  },
  { n: 'Nayanjin',        team: '', unres: 0, wait: 1, ok: 5  },
  { n: 'Bayarsaikhan.E',  team: '', unres: 0, wait: 4, ok: 2  },
  { n: 'Khaliunaa',       team: '', unres: 0, wait: 4, ok: 2  },
  { n: 'Khadaan',         team: '', unres: 0, wait: 2, ok: 3  },
  { n: 'Saranchimeg',     team: '', unres: 0, wait: 3, ok: 1  },
  { n: 'Bymbatogtokh.T',  team: '', unres: 0, wait: 3, ok: 0  },
  { n: 'Turmandakh.O',    team: '', unres: 1, wait: 2, ok: 0  },
  { n: 'CRM-Temuulen',    team: '', unres: 0, wait: 1, ok: 1  },
  { n: 'Baasanjargal',    team: '', unres: 0, wait: 2, ok: 0  },
  { n: 'Tsogbayar',       team: '', unres: 0, wait: 0, ok: 1  },
  { n: 'Unubold.T',       team: '', unres: 0, wait: 1, ok: 0  },
  { n: 'Delgerekh',       team: '', unres: 0, wait: 0, ok: 1  },
]
// W16 асуудалтай тикет ажилтнаар (pivot): unres=Шийдэгдээгүй 7 · wait=Шилжүүлсэн (хэвээр) 29 ·
// ok=Шийдэгдсэн атал Оролцогчид талбартай (= шилжүүлээд шийдсэн) 72 · нийт 108.
// Tickets_2026-10-28_1442.xlsx: "Үүсгэсэн" (бүртгэсэн ажилтан) талбараар тоолов (W13–W15-тай адил арга).
const O_RECV = [
  { n: 'Saranchimeg',     team: '', unres: 2, wait: 4, ok: 5  },
  { n: 'Tugssaikhan.G',   team: '', unres: 0, wait: 0, ok: 10 },
  { n: 'Otgonbayar.L',    team: '', unres: 2, wait: 0, ok: 7  },
  { n: 'Sumiya.D',        team: '', unres: 1, wait: 1, ok: 7  },
  { n: 'Soyolzul.Ts',     team: '', unres: 0, wait: 1, ok: 7  },
  { n: 'Amanbol',         team: '', unres: 0, wait: 1, ok: 6  },
  { n: 'Khadaan',         team: '', unres: 1, wait: 3, ok: 3  },
  { n: 'Munkhbolor',      team: '', unres: 0, wait: 5, ok: 2  },
  { n: 'Turmandakh.O',    team: '', unres: 0, wait: 0, ok: 6  },
  { n: 'Zolbayr',         team: '', unres: 0, wait: 1, ok: 5  },
  { n: 'Ganchimeg.A',     team: '', unres: 1, wait: 0, ok: 5  },
  { n: 'Bymbatogtokh.T',  team: '', unres: 0, wait: 4, ok: 2  },
  { n: 'CRM-Temuulen',    team: '', unres: 0, wait: 3, ok: 2  },
  { n: 'Nayanjin',        team: '', unres: 0, wait: 1, ok: 2  },
  { n: 'Baasanjargal',    team: '', unres: 0, wait: 3, ok: 0  },
  { n: 'Tsogbayar',       team: '', unres: 0, wait: 0, ok: 2  },
  { n: 'Bayarsaikhan.E',  team: '', unres: 0, wait: 2, ok: 0  },
  { n: 'Munkh-Orgil.B',   team: '', unres: 0, wait: 0, ok: 1  },
]
// W17 асуудалтай тикет ажилтнаар (pivot): unres=Шийдэгдээгүй 7 · wait=Шилжүүлсэн (хэвээр) 39 ·
// ok=Шийдэгдсэн атал Оролцогчид талбартай (= шилжүүлээд шийдсэн) 53 · нийт 99.
// Tickets_2026-11-03_1100.xlsx: "Үүсгэсэн" (бүртгэсэн ажилтан) талбараар тоолов (W13–W16-тай адил арга).
const P_RECV = [
  { n: 'Sumiya.D',        team: '', unres: 1, wait: 1, ok: 10 },
  { n: 'Ganchimeg.A',     team: '', unres: 0, wait: 2, ok: 9  },
  { n: 'Otgonbayar.L',    team: '', unres: 1, wait: 2, ok: 7  },
  { n: 'Munkhbolor',      team: '', unres: 0, wait: 9, ok: 1  },
  { n: 'Tugssaikhan.G',   team: '', unres: 0, wait: 3, ok: 5  },
  { n: 'Soyolzul.Ts',     team: '', unres: 0, wait: 5, ok: 3  },
  { n: 'Khadaan',         team: '', unres: 0, wait: 3, ok: 4  },
  { n: 'CRM-Temuulen',    team: '', unres: 1, wait: 4, ok: 1  },
  { n: 'Amanbol',         team: '', unres: 0, wait: 2, ok: 3  },
  { n: 'Zolbayr',         team: '', unres: 0, wait: 2, ok: 3  },
  { n: 'Turmandakh.O',    team: '', unres: 4, wait: 0, ok: 0  },
  { n: 'Munkh-Orgil.B',   team: '', unres: 0, wait: 0, ok: 3  },
  { n: 'Saranchimeg',     team: '', unres: 0, wait: 1, ok: 1  },
  { n: 'Bymbatogtokh.T',  team: '', unres: 0, wait: 1, ok: 1  },
  { n: 'Tsogbayar',       team: '', unres: 0, wait: 1, ok: 1  },
  { n: 'Bayarsaikhan.E',  team: '', unres: 0, wait: 2, ok: 0  },
  { n: 'Khaliunaa',       team: '', unres: 0, wait: 0, ok: 1  },
  { n: 'Nayanjin',        team: '', unres: 0, wait: 1, ok: 0  },
]
// W18 асуудалтай тикет ажилтнаар:
//   unres = Шийдэгдээгүй 8 (хэрэглэгчээс: Turmandakh.O 3, Sumiya.D / Tugssaikhan.G / Bayarsaikhan.E / Khadaan / Otgonbayar.L тус бүр 1).
//   wait  = Шилжүүлсэн 24 тикет "Оролцогчид" талбараар (PDF 14/16-р хуудас; талбар хоосон 6-г бүртгэсэн ажилтан дээр:
//           Zolbayar.G 3, Turmandakh.O / Tugssaikhan.G / Khadaan тус бүр 1). Нэг тикет хэд хэдэн хүнд очдог тул нийлбэр 40.
//   ok    = мэдээлэлгүй (0). "Харилцагчийг хүлээж байгаа" 21 тикет энд ороогүй (W17-тэй адил).
const Q_RECV = [
  { n: 'Zolbayr',           team: '', unres: 0, wait: 4, ok: 0 },
  { n: 'Delgerekh.G',       team: '', unres: 0, wait: 4, ok: 0 },
  { n: 'Turmandakh.O',      team: '', unres: 3, wait: 1, ok: 0 },
  { n: 'Otgonbayar.L',      team: '', unres: 1, wait: 2, ok: 0 },
  { n: 'Yumjirdulam',       team: '', unres: 0, wait: 3, ok: 0 },
  { n: 'Dolgor.P',          team: '', unres: 0, wait: 3, ok: 0 },
  { n: 'Tsogbayar',         team: '', unres: 0, wait: 3, ok: 0 },
  { n: 'Uugankhuu.P',       team: '', unres: 0, wait: 3, ok: 0 },
  { n: 'Zolbayar.G',        team: '', unres: 0, wait: 3, ok: 0 },
  { n: 'Tsenguun',          team: '', unres: 0, wait: 2, ok: 0 },
  { n: 'Tugssaikhan.G',     team: '', unres: 1, wait: 1, ok: 0 },
  { n: 'Khadaan',           team: '', unres: 1, wait: 1, ok: 0 },
  { n: 'Bayarsaikhan.E',    team: '', unres: 1, wait: 1, ok: 0 },
  { n: 'Sumiya.D',          team: '', unres: 1, wait: 0, ok: 0 },
  { n: 'Munkh-Orgil.B',     team: '', unres: 0, wait: 1, ok: 0 },
  { n: 'Baasanjargal',      team: '', unres: 0, wait: 1, ok: 0 },
  { n: 'Baterdene',         team: '', unres: 0, wait: 1, ok: 0 },
  { n: 'Bujinlkham.T',      team: '', unres: 0, wait: 1, ok: 0 },
  { n: 'Otgonbayar.Ts',     team: '', unres: 0, wait: 1, ok: 0 },
  { n: 'Zorigtbaatar.Ts',   team: '', unres: 0, wait: 1, ok: 0 },
  { n: 'Tsetsegmaa.M',      team: '', unres: 0, wait: 1, ok: 0 },
  { n: 'Byambatsogt.B',     team: '', unres: 0, wait: 1, ok: 0 },
  { n: 'Iderbold.Ch',       team: '', unres: 0, wait: 1, ok: 0 },
]
// W19 асуудалтай тикет ажилтнаар:
//   unres = Шийдэгдээгүй — хэрэглэгчээс: Otgonbayar.L 5, Sumiya.D 3, Ariuntuul.G 3, Tugssaikhan.G 3, Khadaan 2, Zolbayr 1 = 17.
//   wait  = Шилжүүлсэн 26 тикет "Оролцогчид" талбараар (PDF 18-р хуудас, 15 хүн, 35) + талбар хоосон 4-г бүртгэсэн ажилтан дээр
//           (Ariuntuul.G 2, CRM-Temuulen 1, Tugssaikhan.G 1) = 39. Нэг тикет хэд хэдэн хүнд очдог.
//   ok    = мэдээлэлгүй (0). "Харилцагчийг хүлээж байгаа" 12 тикет энд ороогүй (W18-тай адил).
const R_RECV = [
  { n: 'Otgonbayar.L',      team: '', unres: 5, wait: 0, ok: 0 },
  { n: 'Sumiya.D',          team: '', unres: 3, wait: 0, ok: 0 },
  { n: 'Ariuntuul.G',       team: '', unres: 3, wait: 2, ok: 0 },
  { n: 'Tugssaikhan.G',     team: '', unres: 3, wait: 1, ok: 0 },
  { n: 'Khadaan',           team: '', unres: 2, wait: 2, ok: 0 },
  { n: 'Zolbayr',           team: '', unres: 1, wait: 1, ok: 0 },
  { n: 'Baterdene',         team: '', unres: 0, wait: 6, ok: 0 },
  { n: 'Bujinlkham.T',      team: '', unres: 0, wait: 6, ok: 0 },
  { n: 'Baasanjargal',      team: '', unres: 0, wait: 4, ok: 0 },
  { n: 'Bayarsaikhan.E',    team: '', unres: 0, wait: 4, ok: 0 },
  { n: 'Tsogbayar',         team: '', unres: 0, wait: 2, ok: 0 },
  { n: 'Yumjirdulam',       team: '', unres: 0, wait: 2, ok: 0 },
  { n: 'Tsenguun',          team: '', unres: 0, wait: 2, ok: 0 },
  { n: 'CRM-Temuulen',      team: '', unres: 0, wait: 1, ok: 0 },
  { n: 'Dashmunkh',         team: '', unres: 0, wait: 1, ok: 0 },
  { n: 'Octa.Tuguldur',     team: '', unres: 0, wait: 1, ok: 0 },
  { n: 'Mandakhbayar.B',    team: '', unres: 0, wait: 1, ok: 0 },
  { n: 'Ariunbayar.Ts',     team: '', unres: 0, wait: 1, ok: 0 },
  { n: 'Khaliunaa',         team: '', unres: 0, wait: 1, ok: 0 },
  { n: 'Bymbatogtokh.T',    team: '', unres: 0, wait: 1, ok: 0 },
]
// W20 асуудалтай тикет — тикет БҮРТГЭСЭН ажилтнаар (PDF 5–6: бүртгэсэн тикет × (1 − шийдвэрлэлт%) = шийдэгдээгүй + хүлээж буй + шилжүүлсэн).
//   unres = шийдэгдээгүй 7 + харилцагчийг хүлээж буй 20 = 27 (хүнээр хоёуланг нь салгах боломжгүй).
//   wait  = өөрөө шилжүүлсэн 29 ("Шилжүүлсэн" багана). Нийлбэр PDF-тэй яг таарна (27 / 29 / 56).
//   Хүлээн авагчаар (PDF 14): Bayarsaikhan.E 8, Uugankhuu.P 4, Yumjirdulam 4, Delgerekh.G 3, бусад 1–2 — recvNote-д.
const S_RECV = [
  { n: 'Tugssaikhan.G',     team: '', unres: 12, wait: 3, ok: 0 },
  { n: 'Bayarsaikhan.E',    team: '', unres: 1, wait: 6, ok: 0 },
  { n: 'Otgonbayar.L',      team: '', unres: 5, wait: 0, ok: 0 },
  { n: 'Amanbol',           team: '', unres: 2, wait: 2, ok: 0 },
  { n: 'Bayarmaa.T',        team: '', unres: 1, wait: 3, ok: 0 },
  { n: 'Ariuntuul.G',       team: '', unres: 0, wait: 4, ok: 0 },
  { n: 'Bayarmaa.N',        team: '', unres: 0, wait: 3, ok: 0 },
  { n: 'Munkhbolor',        team: '', unres: 0, wait: 3, ok: 0 },
  { n: 'Zolbayar.G',        team: '', unres: 2, wait: 0, ok: 0 },
  { n: 'Ganchimeg.A',       team: '', unres: 1, wait: 1, ok: 0 },
  { n: 'Zolbayr',           team: '', unres: 1, wait: 1, ok: 0 },
  { n: 'Khaliunaa',         team: '', unres: 0, wait: 2, ok: 0 },
  { n: 'Sumiya.D',          team: '', unres: 1, wait: 0, ok: 0 },
  { n: 'Bymbatogtokh.T',    team: '', unres: 1, wait: 0, ok: 0 },
  { n: 'Khadaan',           team: '', unres: 0, wait: 1, ok: 0 },
]
// W21 асуудалтай тикет — тикет БҮРТГЭСЭН ажилтнаар (PDF 5–6, W20-тэй адил аргаар):
//   unres = бүртгэсэн × (1 − шийдвэрлэлт%) − шилжүүлсэн = шийдэгдээгүй 21 + хүлээж буй 28 = 49; wait = өөрөө шилжүүлсэн 81.
const U_RECV = [
  { n: 'Tugssaikhan.G',     team: '', unres: 17, wait: 14, ok: 0 },
  { n: 'Otgonbayar.L',      team: '', unres: 10, wait: 7, ok: 0 },
  { n: 'Ariuntuul.G',       team: '', unres: 2, wait: 9, ok: 0 },
  { n: 'Bayarmaa.T',        team: '', unres: 4, wait: 5, ok: 0 },
  { n: 'Zolbayar.G',        team: '', unres: 0, wait: 8, ok: 0 },
  { n: 'Khadaan',           team: '', unres: 7, wait: 0, ok: 0 },
  { n: 'CRM-Temuulen',      team: '', unres: 1, wait: 6, ok: 0 },
  { n: 'Munkhbolor',        team: '', unres: 0, wait: 7, ok: 0 },
  { n: 'Zolbayr',           team: '', unres: 3, wait: 3, ok: 0 },
  { n: 'Ganchimeg.A',       team: '', unres: 1, wait: 3, ok: 0 },
  { n: 'Bayarsaikhan.E',    team: '', unres: 1, wait: 3, ok: 0 },
  { n: 'Soyolzul.Ts',       team: '', unres: 0, wait: 4, ok: 0 },
  { n: 'Saranchimeg',       team: '', unres: 1, wait: 2, ok: 0 },
  { n: 'Baasanjargal',      team: '', unres: 1, wait: 2, ok: 0 },
  { n: 'Bymbatogtokh.T',    team: '', unres: 0, wait: 3, ok: 0 },
  { n: 'Amanbol',           team: '', unres: 0, wait: 3, ok: 0 },
  { n: 'Sumiya.D',          team: '', unres: 0, wait: 2, ok: 0 },
  { n: 'Khaliunaa',         team: '', unres: 1, wait: 0, ok: 0 },
]
// W9 асуудалтай тикет ажилтнаар (pivot): unres=Шийдэгдээгүй 24 · wait=Шилжүүлсэн хэвээр 25 · ok=Шилжүүлсэн-Шийдсэн 31 · нийт 80
const H_RECV = [
  { n: 'Unubold.T',      team: '', unres: 9, wait: 0, ok: 0 },
  { n: 'tsogoo',         team: '', unres: 1, wait: 2, ok: 6 },
  { n: 'dashmunkh',      team: '', unres: 0, wait: 2, ok: 6 },
  { n: 'Octa.Tuguldur',  team: '', unres: 0, wait: 6, ok: 2 },
  { n: 'Baaska.U',       team: '', unres: 0, wait: 1, ok: 6 },
  { n: 'Tugssaikhan.G',  team: '', unres: 5, wait: 2, ok: 0 },
  { n: 'Tsenguun',       team: '', unres: 0, wait: 3, ok: 3 },
  { n: 'Khaliunaa.P',    team: '', unres: 0, wait: 0, ok: 6 },
  { n: 'Turmandakh.O',   team: '', unres: 5, wait: 0, ok: 0 },
  { n: 'Zolbayr',        team: '', unres: 3, wait: 0, ok: 0 },
  { n: 'Bymbatogtokh.T', team: '', unres: 0, wait: 2, ok: 0 },
  { n: 'Tumen-Ulzii',    team: '', unres: 0, wait: 2, ok: 0 },
  { n: 'Bayarsaikhan.E', team: '', unres: 0, wait: 0, ok: 1 },
  { n: 'Dolgor.P',       team: '', unres: 0, wait: 1, ok: 0 },
  { n: 'Otgonbayar.L',   team: '', unres: 1, wait: 0, ok: 0 },
  { n: 'Soyolzul.Ts',    team: '', unres: 0, wait: 1, ok: 0 },
  { n: 'Sumiya.D',       team: '', unres: 0, wait: 0, ok: 1 },
  { n: 'Uugankhuu',      team: '', unres: 0, wait: 1, ok: 0 },
  { n: 'Yumjirdulam',    team: '', unres: 0, wait: 1, ok: 0 },
]

// W7: 2026.08.17–08.23  —  2,148 дуудлага · 1,134 тикет · Answered 49.6% · CSAT 3.79/5
const RF: Agg = {
  uniq: 917, callTransferred: null as number | null, resolved: 1067, unresolved: 28, tkTransferred: 84,
  channels: mkCh([['Утсаар',900],['Remote',187],['Сошиал',30],['Биечлэн',12],['Дуудлагаар',5]]),
  products: mkPr([['PROPOS',657],['MPLUS',354],['MPOS',110],['LITEPOS',10],['MOBILEPOS',3]]),
  issues: mkIs([
    ['MBusiness Plus мэдээлэл',100,'Мэдээлэл'],['Бусад мэдээлэл',86,'Мэдээлэл'],
    ['Программын тохиргоо',79,'Тохиргоо'],['MBusiness Plus бүтээгдэхүүн',47,'Бүтээгдэхүүн'],
    ['Мэдээлэл - И-баримт',44,'Мэдээлэл'],['Алдаа - И-баримт',33,'Алдаа'],
    ['MBusiness Plus сургалт',33,'Сургалт'],['MBusiness Plus засвар',31,'Засвар'],
  ]),
  agents: mkAg([
    ['Otgonbayar.L',  207, 214, 4.67, 3.79],
    ['Yumjirdulam',   131, 77,  2.82, 3.79],
    ['Saranchimeg',   104, 114, 4.83, 3.79],
    ['Bayartsogt',    96,  104, 3.05, 3.79],
    ['Zolbayr',       96,  113, 4.14, 3.79],
    ['Tugssaikhan.G', 84,  88,  3.33, 3.79],
    ['Bayarsaikhan.E',76,  87,  4.60, 3.79],
    ['Bujinlkham.T',  74,  85,  5.66, 3.79],
    ['Unubold.T',     59,  92,  2.68, null],
    ['Turmandakh.O',  53,  83,  6.06, null],
    ['Tsevelmaa',     38,  null,1.67, null],
    ['Bayarmaa.Nyam', 24,  3,   5.42, null],
    ['Bayarmaa.T',    15,  null,1.84, null],
    ['Tsenguun',      8,   5,   3.50, null],
  ]),
  recv: F_RECV,
}

// W8: 2026.08.24–08.30  —  1,399 дуудлага · ~1,190 тикет · Answered 78.3% · Transferred 14 · Нөхөж 35
const RG: Agg = {
  uniq: 711, callTransferred: 14 as number | null, resolved: 1162, unresolved: 14, tkTransferred: 14,
  channels: mkCh([['Утсаар',1100],['Remote',70],['Сошиал',15],['Биечлэн',5],['Дуудлагаар',0]]),
  products: mkPr([['PROPOS',748],['MPLUS',368],['MPOS',188],['LITEPOS',9],['MOBILEPOS',3]]),
  issues: mkIs([
    ['MBusiness Plus мэдээлэл',110,'Мэдээлэл'],['Бусад мэдээлэл',95,'Мэдээлэл'],
    ['Программын тохиргоо',88,'Тохиргоо'],['MBusiness Plus засвар',60,'Засвар'],
    ['MBusiness Plus сургалт',55,'Сургалт'],['MBusiness Plus алдаа',45,'Алдаа'],
    ['Төлбөрийн мэдээлэл',40,'Санхүү'],['MBusiness Plus бүтээгдэхүүн',35,'Бүтээгдэхүүн'],
  ]),
  agents: mkAg([
    ['Otgonbayar.L',   153, 157, 5.3, null],
    ['Yumjirdulam',    135, 115, 3.6, null],
    ['Bayartsogt',     94,  131, 4.3, null],
    ['Zolbayar.U',     94,  99,  3.4, null],
    ['Bayarsaikhan.E', 89,  91,  6.3, null],
    ['Bujinlkham.T',   81,  82,  4.3, null],
    ['Tugssaikhan.G',  79,  83,  6.0, null],
    ['Byambatogtokh.T',77,  80,  3.9, null],
    ['Saranchimeg',    76,  92,  5.0, null],
    ['Soyolzul.Ts',    51,  90,  3.7, null],
    ['Turmandakh.O',   49,  88,  4.0, null],
    ['Unubold.T',      46,  74,  2.8, null],
    ['Tsevelmaa',      29,  null,1.6, null],
    ['Bayarmaa.N',     27,  null,2.9, null],
    ['Bayarmaa.T',     10,  null,1.1, null],
    ['Tsenguun',       5,   8,   3.7, null],
  ]),
  recv: [] as typeof A_RECV,
}

// W9: 2026.08.31–09.06  —  Inbound 1,420 · Авсан 983 (69.2%) · Unique 664 · 1,149 тикет · CSAT 4.70/5 (105 SMS)
// Scope = "Inbound" call-log (хэрэглэгчийн тайлангийн хүснэгттэй тааруулав). POS Operator/Operator дараалал ороогүй.
// Per-agent: c = авсан inbound дуудлага (ANSWERED), tk = бүртгэсэн тикет, t = дуудлагын дундаж (мин),
//   r = SMS дуудлагын үнэлгээний дундаж (SmsRateExport PDF, судалгаа ≥5 хариулттай үед)
const RH: Agg = {
  // Тикетийн статус: Шийдэгдсэн 1069 + Шийдэгдээгүй 24 + Шилжүүлсэн 25 + Шилжүүлсэн-Шийдсэн 31 = 1,149
  // Харилцсан суваг: Утасаар 1081 + Сошиал 63 + Дуудлагаар 4 + Биечлэн 1 = 1,149.
  // Remote 197 = AnyDesk хандалт — сувгийн задаргаанд ОРОХГҮЙ, доор нь тусад нь харуулна.
  uniq: 664, callTransferred: 24 as number | null, resolved: 1069, unresolved: 24, tkTransferred: 56, tkTransfResolved: 31, missedUniq: 249,
  channels: mkCh([['Утсаар',1081],['Remote',197],['Сошиал',63],['Биечлэн',1],['Дуудлагаар',4]]),
  products: mkPr([['PROPOS',649],['MPLUS',416],['MPOS',77],['LITEPOS',4],['MOBILEPOS',3]]),
  issues: mkIs([
    ['MBusiness Plus мэдээлэл',124,'Мэдээлэл'],['Бусад мэдээлэл',94,'Мэдээлэл'],
    ['Программын тохиргоо',67,'Тохиргоо'],['Төлбөрийн мэдээлэл',65,'Санхүү'],
    ['MBusiness Plus засвар',53,'Засвар'],['MBusiness Plus сургалт',44,'Сургалт'],
    ['Нөхөж залгасан',42,'Мэдээлэл'],['Мбанк пос мэдээлэл',39,'Мэдээлэл'],
    ['MBusiness Plus бүтээгдэхүүн',38,'Бүтээгдэхүүн'],['РД солих',32,'Засвар'],
  ]),
  agents: mkAg([
    ['Otgonbayar.L',   165, 169, 4.1, 4.69],
    ['Bayarsaikhan.E', 103, 111, 6.3, 4.93],
    ['Zolbayar.U',     87,  103, 4.6, 5.00],
    ['Bujinlkham.T',   83,  84,  4.0, 5.00],
    ['Tugssaikhan.G',  76,  88,  4.8, 4.20],
    ['Byambatogtokh.T',67,  72,  4.7, 4.43],
    ['Soyolzul.Ts',    45,  90,  2.1, 5.00],
    ['Unubold.T',      44,  57,  2.6, 4.86],
    ['Zolbayar.G',     40,  32,  5.5, null],
    ['Yumjirdulam',    39,  43,  3.1, 4.17],
    ['Saranchimeg',    36,  49,  4.3, 4.20],
    ['Bayartsogt',     36,  47,  4.4, 4.83],
    ['Sumiya.D',       33,  29,  4.5, null],
    ['Turmandakh.O',   32,  66,  4.7, null],
    ['Tsenguun',       30,  40,  4.2, 4.40],
    ['Bayarmaa.N',     16,  null,5.4, null],
    ['Bayarmaa.T',     14,  1,   2.5, null],
    ['Tsevelmaa',      10,  null,1.3, null],
    ['Nayanjin',       8,   4,   5.8, null],
    ['Khaliunaa.P',    8,   14,  3.0, null],
    ['Ganchimeg.A',    5,   5,   2.0, null],
    ['Khadaan',        6,   3,   1.6, null],
  ]),
  recv: H_RECV,
  // Шийдэгдээгүй 24 тикет — бүртгэсэн ажилтан + асуудлын төрөл
  unresList: [
    { d: '09/06', agent: 'Turmandakh.O',  issue: 'Тохиргоо - Мбанк пос ECR' },
    { d: '09/06', agent: 'Turmandakh.O',  issue: 'Мэдээлэл - Мбанк бусад' },
    { d: '09/04', agent: 'Zolbayr',       issue: 'Мэдээлэл - Мбанк цаас захиалга' },
    { d: '09/04', agent: 'Unubold.T',     issue: 'Мэдээлэл - Мбанк пос нэвтрэх нэр, нууц үг' },
    { d: '09/04', agent: 'Unubold.T',     issue: 'Тохиргоо - Мбанк пос алдаа' },
    { d: '09/04', agent: 'Unubold.T',     issue: 'Бүтээгдэхүүн - MBusiness Plus' },
    { d: '09/04', agent: 'Otgonbayar.L',  issue: 'Сервер - 540 суулгалт' },
    { d: '09/03', agent: 'Unubold.T',     issue: 'Мэдээлэл - Мбанк цаас захиалга' },
    { d: '09/03', agent: 'tsogoo',        issue: 'Интеграци - Голомт банк' },
    { d: '09/03', agent: 'Tugssaikhan.G', issue: 'Засвар - РД солих' },
    { d: '09/03', agent: 'Zolbayr',       issue: 'Засвар - Гэрээний мэдээлэл шинэчлэх' },
    { d: '09/03', agent: 'Unubold.T',     issue: 'Засвар - Мбанк пос гэмтэл' },
    { d: '09/03', agent: 'Tugssaikhan.G', issue: 'Сервер - 540 суулгалт' },
    { d: '09/03', agent: 'Unubold.T',     issue: 'Алдаа - MBusiness Plus' },
    { d: '09/03', agent: 'Tugssaikhan.G', issue: 'Санхүү - MBusiness Plus' },
    { d: '09/02', agent: 'Tugssaikhan.G', issue: 'Санхүү - MBusiness Plus' },
    { d: '09/02', agent: 'Unubold.T',     issue: 'Бүтээгдэхүүн - МБанкPos' },
    { d: '09/02', agent: 'Turmandakh.O',  issue: 'Мэдээлэл - Мбанк цаас захиалга' },
    { d: '09/02', agent: 'Unubold.T',     issue: 'Бүтээгдэхүүн - МБанкPos' },
    { d: '09/01', agent: 'Unubold.T',     issue: 'Бүтээгдэхүүн - MBusiness Plus' },
    { d: '08/31', agent: 'Turmandakh.O',  issue: 'Мэдээлэл - Мбанк цаас захиалга' },
    { d: '08/31', agent: 'Tugssaikhan.G', issue: 'Засвар - MBusiness Plus' },
    { d: '08/31', agent: 'Zolbayr',       issue: 'Мэдээлэл - Нөхөж залгасан' },
    { d: '08/31', agent: 'Turmandakh.O',  issue: 'Мэдээлэл - Мбанк пос мэдээлэл' },
  ],
}

// W10: 2026.09.07–09.13 — эх сурвалж xlsx (Call log 1,471 мөр + Repairs 1,186 мөр, бүх багана нэг мөрөнд аль хэдийн нийлсэн)
// Тикетийн статус: Шийдэгдсэн 1087 + Шийдэгдээгүй 10 + Шилжүүлсэн 44 + Шилжүүлсэн-Шийдсэн 45 = 1,186
// Харилцсан суваг: Утасаар 1054 + Сошиал 116 + Дуудлагаар 15 + Биечлэн 1 = 1,186
// callTransferred = дуудлагын TRANSFERRED disposition, MBank pos guide хэсэг (13) + POS Operator (13) = 26 —
//   эдгээр нь DAILY_I.a дотор "Авсан"-д орсон (хэрэглэгчийн хүснэгттэй нийцүүлэв)
// uniq = үндсэн 627 + POS Operator-ийн долоо хоногийн давхцаагүй дугаар (29, main лог-той давхцлыг тооцоогүй)
// SMS үнэлгээ (SmsRateExport) ирсэн: 101 хариулт (1186 илгээснээс), дундаж 4.85★ — DAILY_I.sat-д тусгав.
// Ажилтан тус бүрийн CSAT (r) хараахан extension→агент харгалзуулаагүй тул null хэвээр.
const RI: Agg = {
  uniq: 656, callTransferred: 26 as number | null, resolved: 1087, unresolved: 10, tkTransferred: 89, tkTransfResolved: 45,
  channels: mkCh([['Утсаар',1054],['Remote',0],['Сошиал',116],['Биечлэн',1],['Дуудлагаар',15]]),
  products: mkPr([['PROPOS',753],['MPLUS',362],['MPOS',64],['MOBILEPOS',5],['LITEPOS',2]]),
  issues: mkIs([
    ['MBusiness Plus мэдээлэл',116,'Мэдээлэл'],['Бусад мэдээлэл',78,'Мэдээлэл'],
    ['Төлбөрийн мэдээлэл',69,'Санхүү'],['MBusiness Plus бүтээгдэхүүн',54,'Бүтээгдэхүүн'],
    ['Нөхөж залгасан',52,'Мэдээлэл'],['Тооллогын сургалт',44,'Сургалт'],
    ['MBusiness Plus сургалт',42,'Сургалт'],['Мбанк пос мэдээлэл',37,'Мэдээлэл'],
    ['Мбанк цаас захиалга',34,'Мэдээлэл'],['Программын тохиргоо',29,'Тохиргоо'],
  ]),
  agents: mkAg([
    ['Otgonbayar.L',   146, 159, 5.8,  null],
    ['Zolbayar.U',     136, 146, 3.6,  null],
    ['Tugssaikhan.G',  132, 136, 4.1,  null],
    ['Sumiya.D',       118, 94,  6.1,  null],
    ['Ganchimeg.A',    105, 108, 5.3,  null],
    ['Saranchimeg',    69,  71,  4.5,  null],
    ['Turmandakh.O',   64,  88,  3.5,  null],
    ['Soyolzul.Ts',    47,  91,  2.8,  null],
    ['Bayartsogt',     38,  58,  5.2,  null],
    ['Byambatogtokh.T',38,  41,  6.1,  null],
    ['Bayarmaa.N',     36,  null,2.5,  null],
    ['Tsevelmaa',      28,  null,2.2,  null],
    ['tsogoo',         9,   26,  7.3,  null],
    ['Bayarmaa.T',     9,   2,   4.0,  null],
    ['Yumjirdulam',    6,   5,   2.9,  null],
    ['Baaska.U',       5,   26,  7.0,  null],
    ['Bayarsaikhan.E', 4,   5,   8.0,  null],
    ['Khadaan',        4,   4,   3.8,  null],
    ['Nayanjin',       3,   58,  14.3, null],
    ['Bujinlkham.T',   3,   8,   11.6, null],
    ['Khaliunaa.P',    2,   15,  3.0,  null],
  ]),
  recv: I_RECV,
  // Шийдэгдээгүй 10 тикет — бүртгэсэн ажилтан + асуудлын төрөл
  unresList: [
    { d: '09/13', agent: 'Bayartsogt',     issue: 'Мэдээлэл - Мбанк гүйлгээ мэдээлэл' },
    { d: '09/12', agent: 'Tugssaikhan.G',  issue: 'Санхүү - MBusiness Plus' },
    { d: '09/11', agent: 'Bujinlkham.T',   issue: 'Засвар - MBusiness Plus' },
    { d: '09/11', agent: 'Otgonbayar.L',   issue: 'Мэдээлэл - MBusiness Plus' },
    { d: '09/10', agent: 'Turmandakh.O',   issue: 'Мэдээлэл - MBusiness Plus' },
    { d: '09/09', agent: 'Zolbayr',        issue: 'Алдаа - MBusiness Plus' },
    { d: '09/09', agent: 'Tugssaikhan.G',  issue: 'Бүтээгдэхүүн - MBusiness Plus' },
    { d: '09/07', agent: 'Turmandakh.O',   issue: 'Бүтээгдэхүүн - МБанкPos' },
    { d: '09/07', agent: 'Turmandakh.O',   issue: 'Мэдээлэл - Мбанк пос нэвтрэх нэр, нууц үг' },
    { d: '09/07', agent: 'Turmandakh.O',   issue: 'Мэдээлэл - Мбанк пос нэвтрэх нэр, нууц үг' },
  ],
}

// W11: 2026.09.14–09.20 — callTransferred = TRANSFERRED disposition (21), DAILY_J.a дотор орсон.
const RJ: Agg = {
  uniq: 677, callTransferred: 21 as number | null, resolved: 1066, unresolved: 26, tkTransferred: 95, tkTransfResolved: 37, missedUniq: 241,
  channels: mkCh([['Утсаар',1085],['Remote',221],['Сошиал',86],['Биечлэн',1],['Дуудлагаар',15]]),
  products: mkPr([['PROPOS',616],['MPLUS',453],['MPOS',115],['LITEPOS',2],['MOBILEPOS',1]]),
  issues: mkIs([
    ['MBusiness Plus мэдээлэл',125,'Мэдээлэл'],['Бусад мэдээлэл',90,'Мэдээлэл'],
    ['MBusiness Plus бүтээгдэхүүн',82,'Бүтээгдэхүүн'],['И-баримт алдаа',46,'Алдаа'],
    ['Төлбөрийн мэдээлэл',44,'Санхүү'],['MBusiness Plus сургалт',44,'Сургалт'],
    ['Тооллогын сургалт',41,'Сургалт'],['Мбанк пос мэдээлэл',35,'Мэдээлэл'],
    ['Программын тохиргоо',31,'Тохиргоо'],['Мбанк цаас захиалга',31,'Мэдээлэл'],
    ['Нөхөж залгасан',22,'Мэдээлэл'],
  ]),
  // extension→агент (call log Employee+Name баганаас): 201 Khadaan, 203 Zolbayar.U, 204 Tsogbayar, 206 Khaliunaa,
  // 207 Bayarmaa.T, 208 Bayarmaa.N, 210 Tugssaikhan.G, 211 Tsenguun, 213 Tsevelmaa, 214 Saranchimeg, 215 Soyolzul.Ts,
  // 216 Turmandakh.O, 218 Temuulen, 220 Otgonbayar.L, 222 Sumiya.D, 223 Ganchimeg.A, 224 Yumjirdulam, 226 bayartsogt,
  // 227 Nayanjin, 228 Bymbatogtokh.T — CSAT-ыг үүгээр SmsRateExport-ийн "Дуудлагын оператор" баганатай (жинхэнэ ext,
  // "Оператор" багана бол харилцаа холбооны оператор) харгалзуулав.
  agents: mkAg([
    ['Otgonbayar.L',   164, 178, 4.37, 4.92],
    ['Nayanjin',       118, 81,  3.73, 3.91],
    ['Tugssaikhan.G',  102, 102, 4.82, 4.67],
    ['Sumiya.D',       100, 79,  7.16, 4.56],
    ['Saranchimeg',    85,  103, 4.20, 4.09],
    ['Zolbayar.U',     73,  87,  5.40, 4.86],
    ['Soyolzul.Ts',    61,  137, 2.78, 4.67],
    ['Bayartsogt',     60,  56,  3.17, 5.00],
    ['Ganchimeg.A',    53,  54,  4.23, 4.71],
    ['Bymbatogtokh.T', 47,  52,  4.91, 5.00],
    ['Bayarmaa.N',     30,  2,   2.61, 5.00],
    ['Turmandakh.O',   27,  85,  3.99, null],
    ['Yumjirdulam',    22,  23,  6.71, 5.00],
    ['Tsevelmaa',      21,  null,3.40, 5.00],
    ['Bayarmaa.T',     19,  null,2.24, null],
    ['Temuulen',       18,  14,  5.03, 2.00],
    ['Tsogbayar',      11,  null,9.20, 5.00],
    ['Tsenguun',       6,   11,  6.70, null],
    ['Khaliunaa',      4,   3,   2.17, 4.00],
    ['Khadaan',        3,   4,   3.32, null],
  ]),
  recv: J_RECV,
  // Шийдэгдээгүй 26 тикет — бүртгэсэн ажилтан + асуудлын төрөл
  unresList: [
    { d: '09/20', agent: 'Turmandakh.O', issue: 'Бүтээгдэхүүн - MBusiness Plus' },
    { d: '09/20', agent: 'Turmandakh.O', issue: 'Бүтээгдэхүүн - MBusiness Plus' },
    { d: '09/20', agent: 'Turmandakh.O', issue: 'Бүтээгдэхүүн - MBusiness Plus' },
    { d: '09/20', agent: 'Turmandakh.O', issue: 'Бүтээгдэхүүн - MBusiness Plus' },
    { d: '09/18', agent: 'Zolbayr',       issue: 'Мэдээлэл - Мбанк пос мэдээлэл' },
    { d: '09/18', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - MBusiness Plus' },
    { d: '09/17', agent: 'Turmandakh.O', issue: 'Мэдээлэл - MBusiness Plus' },
    { d: '09/17', agent: 'Turmandakh.O', issue: 'Бүтээгдэхүүн - MBusiness Plus' },
    { d: '09/17', agent: 'Turmandakh.O', issue: 'Бүтээгдэхүүн - MBusiness Plus' },
    { d: '09/17', agent: 'Turmandakh.O', issue: 'Мэдээлэл - MBusiness Plus' },
    { d: '09/17', agent: 'Tugssaikhan.G', issue: 'Сургалт - MBusiness Plus' },
    { d: '09/17', agent: 'Turmandakh.O', issue: 'Бүтээгдэхүүн - MBusiness Plus' },
    { d: '09/17', agent: 'Turmandakh.O', issue: 'Бүтээгдэхүүн - MBusiness Plus' },
    { d: '09/17', agent: 'iderbold',      issue: 'Бүтээгдэхүүн - MBusiness Plus' },
    { d: '09/16', agent: 'Zolbayr',       issue: 'Сургалт - MBusiness Plus' },
    { d: '09/16', agent: 'Baaska.U',      issue: 'Мэдээлэл - Гомдол' },
    { d: '09/16', agent: 'Otgonbayar.L', issue: 'Санхүү - Төлбөрийн мэдээлэл өгсөн' },
    { d: '09/16', agent: 'Otgonbayar.L', issue: 'Тохиргоо - Цахилгаан жин' },
    { d: '09/16', agent: 'Bujinlkham.T', issue: 'Засвар - MBusiness Plus' },
    { d: '09/15', agent: 'Zolbayr',       issue: 'Алдаа - MBusiness Plus' },
    { d: '09/15', agent: 'Turmandakh.O', issue: 'Бүтээгдэхүүн - МБанкPos' },
    { d: '09/15', agent: 'Otgonbayar.L', issue: 'Засвар - Шилжүүлэн суулгалт' },
    { d: '09/14', agent: 'Turmandakh.O', issue: 'Тохиргоо - Мбанк пос ECR' },
    { d: '09/14', agent: 'Khadaan',       issue: 'Алдаа - И-баримт' },
    { d: '09/14', agent: 'Khadaan',       issue: 'Мэдээлэл - Мбанк пос мэдээлэл' },
    { d: '09/14', agent: 'Tsenguun',      issue: 'Бүтээгдэхүүн - МБанкPos' },
  ],
}

// W12: 2026.09.21–09.27 — эх сурвалж: 2026-09-21_00-00-00__2026-09-27_23-59-59.xlsx + Repairs_2026-09-28_ALL.xlsx +
// SmsRateExport.csv. callTransferred = TRANSFERRED disposition (10). Remote = AnyDesk "Тийм" тоолол (190).
// uniq = 1068 — хэрэглэгчийн засварласан утга.
const RK: Agg = {
  uniq: 1068, callTransferred: 10 as number | null, resolved: 1099, unresolved: 22, tkTransferred: 65, tkTransfResolved: 34, missedUniq: 116,
  channels: mkCh([['Утсаар',1107],['Remote',190],['Сошиал',70],['Биечлэн',2],['Дуудлагаар',7]]),
  products: mkPr([['PROPOS',542],['MPLUS',565],['MPOS',78],['MOBILEPOS',1]]),
  issues: mkIs([
    ['MBusiness Plus мэдээлэл',178,'Мэдээлэл'],['Бусад мэдээлэл',78,'Мэдээлэл'],
    ['Төлбөрийн мэдээлэл',67,'Санхүү'],['MBusiness Plus бүтээгдэхүүн',67,'Бүтээгдэхүүн'],
    ['MBusiness Plus сургалт',49,'Сургалт'],['Программын тохиргоо',43,'Тохиргоо'],
    ['Тооллогын сургалт',38,'Сургалт'],['MBusiness Plus алдаа',34,'Алдаа'],
    ['Ибаримттай холбоотой',27,'Мэдээлэл'],['MBusiness Plus засвар',27,'Засвар'],
    ['Принтерийн тохиргоо',26,'Тохиргоо'],['Нөхөж залгасан',18,'Мэдээлэл'],
  ]),
  // extension→агент: 201 Khadaan, 203 Zolbayar.U, 205 Bayarsaikhan.E, 206 Khaliunaa, 207 Bayarmaa.T, 210 Tugssaikhan.G,
  // 213 Tsevelmaa, 214 Saranchimeg, 215 Soyolzul.Ts, 216 Turmandakh.O, 218 Temuulen, 220 Otgonbayar.L, 222 Sumiya.D,
  // 223 Ganchimeg.A, 226 bayartsogt, 227 Nayanjin, 228 Bymbatogtokh.T.
  agents: mkAg([
    ['Sumiya.D',       186, 126, 5.96, 4.27],
    ['Otgonbayar.L',   150, 162, 5.06, 4.96],
    ['Nayanjin',       124, 85,  4.62, 3.46],
    ['Tugssaikhan.G',  122, 59,  4.98, 4.42],
    ['Ganchimeg.A',    108, 96,  5.24, 4.88],
    ['Saranchimeg',    92,  100, 3.05, 4.43],
    ['Zolbayar.U',     90,  96,  4.68, 4.91],
    ['Soyolzul.Ts',    72,  119, 3.00, 5.00],
    ['Bymbatogtokh.T', 71,  65,  5.69, 3.67],
    ['Khaliunaa',      53,  10,  2.49, 2.00],
    ['Turmandakh.O',   51,  97,  3.79, 5.00],
    ['Temuulen',       44,  null,6.40, 5.00],
    ['Bayarmaa.T',     34,  null,2.59, null],
    ['Tsevelmaa',      26,  null,2.27, null],
    ['Bayarsaikhan.E', 22,  28,  9.73, 5.00],
    ['Bayartsogt',     19,  27,  2.86, 5.00],
    ['Khadaan',        2,   2,   0.46, 4.50],
  ]),
  recv: K_RECV,
  // Шийдэгдээгүй 22 тикет — бүртгэсэн ажилтан + асуудлын төрөл
  unresList: [
    { d: '09/27', agent: 'CRM-Temuulen', issue: 'Бүтээгдэхүүн - Төхөөрөмж' },
    { d: '09/26', agent: 'CRM-Temuulen', issue: 'Сургалт - Татан авалтын түүх' },
    { d: '09/26', agent: 'CRM-Temuulen', issue: 'Алдаа - И-баримт' },
    { d: '09/26', agent: 'CRM-Temuulen', issue: 'Алдаа - Тооллого' },
    { d: '09/25', agent: 'Zolbayr',       issue: 'Санхүү - Төлбөрийн мэдээлэл өгсөн' },
    { d: '09/25', agent: 'Turmandakh.O', issue: 'Мэдээлэл - MBusiness Plus' },
    { d: '09/25', agent: 'Otgonbayar.L', issue: 'Мэдээлэл - MBusiness Plus' },
    { d: '09/24', agent: 'Saranchimeg',  issue: 'Бүтээгдэхүүн - MBusiness Plus' },
    { d: '09/24', agent: 'Turmandakh.O', issue: 'Тохиргоо - Мбанк пос алдаа' },
    { d: '09/24', agent: 'Saranchimeg',  issue: 'Мэдээлэл - MBusiness Plus' },
    { d: '09/24', agent: 'Otgonbayar.L', issue: 'Тохиргоо - Сервер 100' },
    { d: '09/23', agent: 'Tugssaikhan.G', issue: 'Засвар - MBusiness Plus' },
    { d: '09/23', agent: 'Turmandakh.O', issue: 'Засвар - MBusiness Plus' },
    { d: '09/23', agent: 'Otgonbayar.L', issue: 'Засвар - НХАТ' },
    { d: '09/23', agent: 'Otgonbayar.L', issue: 'Мэдээлэл - MBusiness Plus' },
    { d: '09/23', agent: 'Turmandakh.O', issue: 'Бүтээгдэхүүн - MBusiness Plus' },
    { d: '09/23', agent: 'Turmandakh.O', issue: 'Засвар - Мбанк пос гэмтэл' },
    { d: '09/23', agent: 'Turmandakh.O', issue: 'Тохиргоо - Сервер 100' },
    { d: '09/22', agent: 'Soyolzul.Ts', issue: 'Сургалт - MBusiness Plus' },
    { d: '09/22', agent: 'Turmandakh.O', issue: 'Мэдээлэл - MBusiness Plus' },
    { d: '09/22', agent: 'Tugssaikhan.G', issue: 'Бүтээгдэхүүн - MBusiness Plus' },
    { d: '09/21', agent: 'Tugssaikhan.G', issue: 'Бүтээгдэхүүн - MBusiness Plus' },
  ],
}

// W13: 2026.09.28–10.04 — эх сурвалж: 2026-09-28_00-00-00__2026-10-04_23-59-59.xlsx +
// Tickets_2026-10-05_1231.xlsx (1,430 мөр, шинэчлэгдсэн форматаар — Харилцсан суваг/Ач холбогдол/Оролцогчид
// бүгд орсон тул энэ файлыг ticket-ийн цорын ганц эх сурвалж болгов, Repairs_*.xlsx-ийг орлов) +
// SmsRateExport.csv (752 илгээсэн, 137 хариулсан, дундаж 4.42/5). callTransferred = TRANSFERRED disposition (15).
// Remote энэ долоо хоногт тэмдэглэгдээгүй. uniq = 1,217 — хэрэглэгчийн өгсөн албан ёсны хүснэгтийн
// "Unique user" мөрийн 7 хоногийн нийлбэр (192+200+246+197+179+111+92), хэрэглэгчийн засварласан утга.
// r = SMS CSAT, extension-ээр ажилтанд холбосон (n цөөн тул заримдаа n=1 дээр бодогдсон, тоймлох хэрэгтэй).
// Тикетийн статус (ticket-төлөв): Шийдэгдсэн 1,324 + Шийдэгдээгүй 14 + Харилцагчийг хүлээж байгаа 36 +
// Шилжүүлсэн 56 = 1,430. "Харилцагчийг хүлээж байгаа"-г unresolved-д оруулав (14+36=50) — хараахан бодитоор
// шийдэгдээгүй учраас. tkTransfResolved-гүй (энэ долоо хоногт "Шилжүүлсэн-Шийдсэн" тусдаа ангилал бүртгэгдээгүй).
const RL: Agg = {
  uniq: 1217, callTransferred: 15 as number | null, resolved: 1324, unresolved: 50, tkTransferred: 56, unresWaiting: 36, missedUniq: 442,
  levels: mkLv([['Level 1',1311],['Level 2',98],['Level 3',21]]),
  channels: mkCh([['Утсаар',1390],['Сошиал',30],['Дуудлагаар',8],['Биечлэн',2]]),
  products: mkPr([['PROPOS',663],['MPLUS',628],['MPOS',137],['LITEPOS',1],['MOBILEPOS',1]]),
  // Tickets_2026-10-05_1231.xlsx: "Засварын төрөл"-ийг "<Бүтээгдэхүүн> - <Ангилал> - ..." гэж задлаад
  // бүтээгдэхүүн тус бүрийн доторх ангиллын эзлэх хувийг тооцов (Зээл/Lite — 1-ээр тул оруулаагүй).
  prodIssues: [
    { prod: 'PROPOS', cats: [['Мэдээлэл',43.0],['Засвар',23.2],['Сургалт',17.0],['Алдаа',8.7],['Төлбөрт үйлчилгээ',5.4]].map(([n,pct]) => ({ n: n as string, pct: pct as number })) },
    { prod: 'MPLUS', cats: [['Мэдээлэл',58.3],['Сургалт',17.7],['Засвар',11.1],['Алдаа',8.6]].map(([n,pct]) => ({ n: n as string, pct: pct as number })) },
    { prod: 'MPOS', cats: [['Мэдээлэл',46.0],['Засвар',28.5],['Алдаа',11.7],['Сургалт',11.7]].map(([n,pct]) => ({ n: n as string, pct: pct as number })) },
  ],
  // Дэд ангиллын задаргаа — тус бүрийн "Засварын төрөл"-ийн 3 дахь түвшин (топ 6, бусдыг оруулаагүй тул 100%-д дүүрэхгүй байж болно).
  prodSubcats: Object.fromEntries(([
    ['PROPOS|Мэдээлэл', [['Нөхөж залгасан',13,38],['Сунгалт',13,36],['Андуурсан дуудлага',11,31],['Сунгалт - 2жил',10,29],['Бүтээгдэхүүн',8,22],['Сунгалт - 3жил',7,20]]],
    ['PROPOS|Засвар', [['Тохиргоо',19,30],['Принтер',17,26],['Бараа бүртгэл',12,19],['Тооллого',7,11],['Нэвтрэх хэсэг',6,9],['Гэрээний мэдээлэл шинэчилэх',4,6]]],
    ['PROPOS|Сургалт', [['Тооллого',26,29],['Бараа бүртгэл',22,25],['Тайлан',12,13],['Борлуулалт',10,11],['Татан авалт',6,7],['Нэвтрэх хэсэг',5,6]]],
    ['PROPOS|Алдаа', [['Нэвтрэх хэсэг',36,21],['Борлуулалт',19,11],['Принтер',12,7],['Тооллого',7,4],['Бараа бүртгэл',5,3],['Сервер - 540-сервер',3,2]]],
    ['PROPOS|Төлбөрт үйлчилгээ', [['РД солих -200к',44,16],['Шинэ суулгалт',14,5],['Бааз цэвэрлэх',6,2],['Дахин суурилуулалт',6,2],['Шилжүүлэн суулгалт - Local бааз - 50к',3,1],['Дахин суурилуулалт - 540 сервер -- 100к',3,1]]],
    ['MPLUS|Мэдээлэл', [['Нөхөж залгасан',14,50],['Төлбөр',13,49],['Бүтээгдэхүүн - T3 -DUO',5,20],['Посын шимтгэл',4,13],['Бүтээгдэхүүн',3,12],['Cashback',3,11]]],
    ['MPLUS|Сургалт', [['Тооллого',21,23],['Бараа бүртгэл',20,22],['Борлуулалт',15,17],['Татан авалт',8,9],['Менежер web',5,6],['Пос',5,5]]],
    ['MPLUS|Засвар', [['Тохиргоо',19,13],['Бараа бүртгэл',14,10],['Пос',10,7],['Qpay',9,6],['Төхөөрөмж - T3- Duo',6,4],['Төхөөрөмж - P3-Mini',6,4]]],
    ['MPLUS|Алдаа', [['Пос - Гүйлгээний лавлагаа',17,9],['Борлуулалт',13,7],['Qpay',9,5],['Пос - Пос',7,4],['Нэвтрэх хэсэг',7,4],['Түүх - Шошго',6,3]]],
    ['MPOS|Мэдээлэл', [['Бүтээгдэхүүн-',27,17],['Мбизнес апп - Цаас захиалах',8,5],['Мбизнес апп',6,4],['Шугам шилжүүлэх',6,4],['Буцаалт',6,4],['Андуурсан дуудлага',6,4]]],
    ['MPOS|Засвар', [['Цаас бүртгэл',33,13],['Нэвтрэх нэр - Нууц үг',26,10],['Пос гэмтэл',13,5],['Тохиргоо',10,4],['Пос солих',8,3],['ECR холболт',3,1]]],
    ['MPOS|Алдаа', [['Тохиргоо',38,6],['Пос гэмтэл',25,4],['Интернет',13,2],['Нэвтрэх нэр - Нууц үг',13,2],['ECR холболт',6,1]]],
    ['MPOS|Сургалт', [['Посын заавар',56,9],['Гүйлгээ мэдээлэл',44,7]]],
  ] as [string, [string, number, number][]][]).map(([k, v]) => [k, v.map(([n, pct, c]) => ({ n, pct, c }))])),
  // "Засварын төрөл"-ийн "Алдаа" ангилалд орсон тикетүүд, бүтээгдэхүүн тус бүрээр (PROPOS 58, MPLUS 54, MPOS 16 = 128).
  errorByProd: mkPr([['PROPOS',58],['MPLUS',54],['MPOS',16]]),
  issues: mkIs([
    ['ProPOS мэдээлэл - Сунгалт',102,'Мэдээлэл'],['MBusiness Plus мэдээлэл',82,'Мэдээлэл'],
    ['MBusiness Plus мэдээлэл - Нөхөж залгасан',50,'Мэдээлэл'],['MBusiness Plus мэдээлэл - Төлбөр',49,'Мэдээлэл'],
    ['MBusiness Plus мэдээлэл - Бүтээгдэхүүн',39,'Мэдээлэл'],['ProPOS мэдээлэл - Нөхөж залгасан',38,'Мэдээлэл'],
    ['MBusiness Plus мэдээлэл - Мбизнес апп',37,'Мэдээлэл'],['ProPOS мэдээлэл - Андуурсан дуудлага',31,'Мэдээлэл'],
    ['ProPOS засвар - Тохиргоо',30,'Засвар'],['ProPOS сургалт - Тооллого',29,'Сургалт'],
    ['ProPOS засвар - Принтер',26,'Засвар'],['ProPOS сургалт - Бараа бүртгэл',25,'Сургалт'],
    ['ProPOS засвар - Бараа бүртгэл',24,'Засвар'],['MBusiness Plus сургалт - Тооллого',23,'Сургалт'],
  ]),
  // extension→агент: 201 Khadaan, 203 Zolbayar.U(=Zolbayr), 204 Tsogbayar(IT), 206 Khaliunaa, 207 Bayarmaa.T,
  // 208 Bayarmaa.N, 210 Tugssaikhan.G, 212 Baasanjargal, 214 Saranchimeg, 215 Soyolzul.Ts, 216 Turmandakh.O,
  // 218 Temuulen(=CRM-Temuulen), 220 Otgonbayar.L, 222 Sumiya.D, 223 Ganchimeg.A, 227 Nayanjin, 228 Bymbatogtokh.T.
  // tk (ticket тоо) = Tickets_2026-10-05_1231.xlsx-ийн "Үүсгэсэн" багана, нэрээр ажилтантай тааруулав.
  // "Галтсайхан Төгссайхан" бол шинэ ажилтан биш — овог нь Галтсайхан, нэр нь Төгссайхан буюу яг Tugssaikhan.G
  // мөн тул tk-г тэр мөрөнд нэгтгэв. Bayarsaikhan.E нь дуудлагын логд байхгүй (зөвхөн ticket бүртгэдэг) тул c=0, r=null.
  agents: mkAg([
    ['Otgonbayar.L',   199, 219, 4.62, 4.65],
    ['Sumiya.D',       197, 213, 6.22, 4.32],
    ['Nayanjin',       171, 125, 4.02, 3.89],
    ['Ganchimeg.A',    115, 111, 4.43, 5.00],
    ['Tugssaikhan.G',  106, 118, 4.62, 5.00],
    ['Zolbayr',        102, 113, 4.43, 4.63],
    ['Soyolzul.Ts',    100, 173, 3.06, 4.20],
    ['Saranchimeg',    91,  104, 4.11, 4.50],
    ['Turmandakh.O',   81,  95,  2.51, 3.91],
    ['CRM-Temuulen',   78,  52,  8.31, 4.00],
    ['Bymbatogtokh.T', 75,  57,  7.43, 5.00],
    ['Bayarmaa.T',     47,  0,   2.51, null],
    ['Bayarmaa.N',     30,  0,   3.56, null],
    ['Baasanjargal',   8,   18,  5.54, 5.00],
    ['Khaliunaa',      4,   1,   2.82, null],
    ['Tsogbayar',      3,   9,   9.78, 5.00],
    ['Khadaan',        1,   8,   8.75, null],
    ['Bayarsaikhan.E', 0,   8,   0,    null],
  ]),
  recv: L_RECV,
  unresList: [
    { d: '09/28', agent: 'Tugssaikhan.G', issue: 'Засвар - Төхөөрөмж - Сим - MBusiness Plus' },
    { d: '09/28', agent: 'Sumiya.D', issue: 'Засвар - Qpay - MBusiness Plus' },
    { d: '09/28', agent: 'Ganchimeg.A', issue: 'Санал хүсэлт - MBusiness Plus' },
    { d: '09/28', agent: 'Soyolzul.Ts', issue: 'Алдаа - Борлуулалт - MBusiness Plus' },
    { d: '09/28', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Бүтээгдэхүүн - MBusiness Plus' },
    { d: '09/28', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Андуурсан дуудлага - ProPOS' },
    { d: '09/29', agent: 'Nayanjin', issue: 'Засвар - Бараа бүртгэл - ProPOS' },
    { d: '09/29', agent: 'Nayanjin', issue: 'Засвар - Тайлан - Үлдэгдэлийн тайлан - MBusiness Plus' },
    { d: '09/29', agent: 'Zolbayr', issue: 'Засвар - Тооллого - ProPOS' },
    { d: '09/29', agent: 'Tsogbayar', issue: 'Сургалт - Интеграци - Цахилгаан жин - ProPOS' },
    { d: '09/29', agent: 'Otgonbayar.L', issue: 'Засвар - Принтер - ProPOS' },
    { d: '09/29', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Сунгалт - ProPOS' },
    { d: '09/29', agent: 'Turmandakh.O', issue: 'Мэдээлэл - MBusiness Plus' },
    { d: '09/30', agent: 'Zolbayr', issue: 'Засвар - Интеграци - Голомт банк - ProPOS' },
    { d: '09/30', agent: 'Turmandakh.O', issue: 'Мэдээлэл - Мбанк пос' },
    { d: '09/30', agent: 'Zolbayr', issue: 'Алдаа - Нэвтрэх хэсэг - ProPOS' },
    { d: '09/30', agent: 'Zolbayr', issue: 'Мэдээлэл - Төлбөр - MBusiness Plus' },
    { d: '09/30', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - РД солих - MBusiness Plus' },
    { d: '09/30', agent: 'Nayanjin', issue: 'Алдаа - Тооллого - MBusiness Plus' },
    { d: '09/30', agent: 'Nayanjin', issue: 'Төлбөрт үйлчилгээ - Дахин суурилуулалт - ProPOS' },
    { d: '09/30', agent: 'Turmandakh.O', issue: 'Мэдээлэл - Бүтээгдэхүүн - Мбанк пос' },
    { d: '09/30', agent: 'Nayanjin', issue: 'Засвар - Тохиргоо - MBusiness Plus' },
    { d: '09/30', agent: 'Zolbayr', issue: 'Төлбөрт үйлчилгээ - Бааз цэвэрлэх - ProPOS' },
    { d: '09/30', agent: 'Дашням Түмэн-Өлзий', issue: 'Мэдээлэл - Бүтээгдэхүүн - ProPOS' },
    { d: '09/30', agent: 'Zolbayr', issue: 'Төлбөрт үйлчилгээ - Дахин суурилуулалт - 540 сервер - ProPOS' },
    { d: '09/30', agent: 'Nayanjin', issue: 'Гомдол - MBusiness Plus' },
    { d: '09/30', agent: 'Tugssaikhan.G', issue: 'Алдаа - Принтер - ProPOS' },
    { d: '09/30', agent: 'Nayanjin', issue: 'Мэдээлэл - Төлбөр - MBusiness Plus' },
    { d: '09/30', agent: 'Turmandakh.O', issue: 'Алдаа - Тохиргоо - Мбанк пос' },
    { d: '10/01', agent: 'Tugssaikhan.G', issue: 'Засвар - Принтер - ProPOS' },
    { d: '10/01', agent: 'Otgonbayar.L', issue: 'Засвар - Тохиргоо - MBusiness Plus' },
    { d: '10/01', agent: 'Otgonbayar.L', issue: 'Засвар - Шошго - ProPOS' },
    { d: '10/02', agent: 'Sumiya.D', issue: 'Мэдээлэл - Бүтээгдэхүүн - MBusiness Plus' },
    { d: '10/02', agent: 'Nayanjin', issue: 'Төлбөрт үйлчилгээ - Бааз цэвэрлэх - ProPOS' },
    { d: '10/02', agent: 'Otgonbayar.L', issue: 'Мэдээлэл - Сунгалт - ProPOS' },
    { d: '10/02', agent: 'Otgonbayar.L', issue: 'Мэдээлэл - Сунгалт - ProPOS' },
    { d: '10/02', agent: 'Turmandakh.O', issue: 'Алдаа - Тохиргоо - Мбанк пос' },
    { d: '10/02', agent: 'Bayarsaikhan.E', issue: 'Сургалт - MBusiness Plus' },
    { d: '10/02', agent: 'Nayanjin', issue: 'Засвар - Тохиргоо - ProPOS' },
    { d: '10/02', agent: 'Tugssaikhan.G', issue: 'Алдаа - Пос - Гүйлгээний лавлагаа - MBusiness Plus' },
    { d: '10/02', agent: 'Turmandakh.O', issue: 'Мэдээлэл - MBusiness Plus' },
    { d: '10/02', agent: 'Sumiya.D', issue: 'Мэдээлэл - Нөхөж залгасан - MBusiness Plus' },
    { d: '10/02', agent: 'Tugssaikhan.G', issue: 'Алдаа - Пос - Гүйлгээний лавлагаа - MBusiness Plus' },
    { d: '10/02', agent: 'Baasanjargal', issue: 'Засвар - Сервер - 540-сервер - ProPOS' },
    { d: '10/02', agent: 'Turmandakh.O', issue: 'Мэдээлэл - ProPOS' },
    { d: '10/03', agent: 'CRM-Temuulen', issue: 'Алдаа - Борлуулалт - ProPOS' },
    { d: '10/03', agent: 'CRM-Temuulen', issue: 'Бусад - MBusiness Plus' },
    { d: '10/03', agent: 'Zolbayr', issue: 'Мэдээлэл - Бүтээгдэхүүн - ProPOS' },
    { d: '10/03', agent: 'Zolbayr', issue: 'Засвар - Тохиргоо - MBusiness Plus' },
    { d: '10/04', agent: 'Zolbayr', issue: 'Санал хүсэлт - MBusiness Plus' },
  ],
}

// W14: 2026.10.05–10.11 — 2,269 дуудлага · авсан 1,404 (61.9%) · 1,467 тикет · CSAT 4.53/5 (144 SMS).
// callTransferred = TRANSFERRED disposition (14), DAILY_M.a дотор орсон.
// uniq = өдөр тутмын давхцаагүй дугаарын нийлбэр (W13-тай адил; 7 хоногийн жинхэнэ давхцаагүй нь 1,137).
// Эргэн холбогдол: missedUniq = 554 давхцаагүй алдсан (хэрэглэгчийн албан ёсны тоо), холбогдсон = DAILY_M.cb нийлбэр 97 → 17.5%.
// Тикетийн статус (ticket-төлөв): Шийдэгдсэн 1,368 + Шийдэгдээгүй 15 + Харилцагчийг хүлээж байгаа 30 +
// Шилжүүлсэн 54 = 1,467. "Харилцагчийг хүлээж байгаа"-г unresolved-д оруулав (15+30=45) — W13-тай адил.
// Remote 174 = AnyDesk "Тийм" — сувгийн задаргаанд ОРОХГҮЙ.
const RO: Agg = {
  uniq: 1407, callTransferred: 14 as number | null, resolved: 1368, unresolved: 45, tkTransferred: 54, unresWaiting: 30, missedUniq: 554,
  levels: mkLv([['Level 1',1396],['Level 2',62],['Level 3',9]]),
  channels: mkCh([['Утсаар',1402],['Remote',174],['Сошиал',60],['Дуудлагаар',5]]),
  products: mkPr([['PROPOS',694],['MPLUS',649],['MPOS',124]]),
  // "Засварын төрөл 1/2" — бүтээгдэхүүн тус бүрийн доторх ангиллын эзлэх хувь (5%-иас доош ангиллыг оруулаагүй).
  prodIssues: [
    { prod: 'PROPOS', cats: [['Мэдээлэл',38.6],['Засвар',22.8],['Сургалт',12.8],['Гэнэтийн доголдол',12.7],['Төлбөрт үйлчилгээ',6.9],['Алдаа',5.2]].map(([n,pct]) => ({ n: n as string, pct: pct as number })) },
    { prod: 'MPLUS', cats: [['Мэдээлэл',51.2],['Сургалт',18.8],['Алдаа',11.9],['Засвар',11.6]].map(([n,pct]) => ({ n: n as string, pct: pct as number })) },
    { prod: 'MPOS', cats: [['Мэдээлэл',51.6],['Засвар',29.0],['Алдаа',10.5],['Сургалт',5.6]].map(([n,pct]) => ({ n: n as string, pct: pct as number })) },
  ],
  // Дэд ангиллын задаргаа — "Засварын төрөл 3/4" (топ 5-6, хоосон дэд ангиллыг оруулаагүй тул 100%-д дүүрэхгүй).
  prodSubcats: Object.fromEntries(([
    ['PROPOS|Мэдээлэл', [['Нөхөж залгасан',26,70],['Сунгалт',9,25],['Бүтээгдэхүүн',9,23],['Интернет',8,22],['Андуурсан дуудлага',8,22]]],
    ['PROPOS|Засвар', [['Тохиргоо',24,38],['Принтер',16,25],['Бараа бүртгэл',13,20],['Нэвтрэх хэсэг',6,10],['Борлуулалт',4,7]]],
    ['PROPOS|Сургалт', [['Тооллого',20,18],['Борлуулалт',20,18],['Бараа бүртгэл',19,17],['Тайлан',8,7],['Интеграци - Qpay',6,5]]],
    ['PROPOS|Гэнэтийн доголдол', [['Татвар',28,25],['Сүлжээ',27,24],['Татвар - middle холболт',17,15],['Татвар - Local холболт',3,3]]],
    ['PROPOS|Төлбөрт үйлчилгээ', [['РД солих -200к',44,21],['Шинэ суулгалт',15,7],['Дахин суурилуулалт',8,4],['Шинэ суулгалт - Pro Pos - 920к',6,3],['Дахин суурилуулалт - 540 сервер -- 100к',6,3]]],
    ['PROPOS|Алдаа', [['Борлуулалт',25,9],['Нэвтрэх хэсэг',19,7],['Принтер',11,4],['Тооллого',8,3],['Интернет',6,2]]],
    ['MPLUS|Мэдээлэл', [['Бүтээгдэхүүн - T3 -DUO',8,26],['Нөхөж залгасан',8,25],['Төлбөр',7,23],['Бүтээгдэхүүн',5,15],['Мбизнес апп - Цаас захиалах',4,13]]],
    ['MPLUS|Сургалт', [['Борлуулалт',22,27],['Бараа бүртгэл',16,19],['Тайлан',11,14],['Тооллого',11,14],['Татан авалт',9,11]]],
    ['MPLUS|Алдаа', [['Пос - Гүйлгээний лавлагаа',22,17],['Qpay',12,9],['Мбанк цэс - Гүйлгээ',12,9],['Борлуулалт',10,8],['Пос - Пос',9,7],['Татвар',6,5]]],
    ['MPLUS|Засвар', [['Пос',17,13],['Бараа бүртгэл',12,9],['РД солих',7,5],['Qpay',7,5],['Тохиргоо',7,5]]],
    ['MPOS|Мэдээлэл', [['Бүтээгдэхүүн-',34,22],['Мбизнес апп - Цаас захиалах',16,10],['Андуурсан дуудлага',9,6],['Зээл',5,3],['Мбизнес апп - Ибаримт хүсэлт',3,2]]],
    ['MPOS|Засвар', [['Цаас бүртгэл',67,24],['Пос гэмтэл',11,4],['Нэвтрэх нэр - Нууц үг',11,4],['Идэвхижүүлэлт',6,2],['Тохиргоо',6,2]]],
  ] as [string, [string, number, number][]][]).map(([k, v]) => [k, v.map(([n, pct, c]) => ({ n, pct, c }))])),
  // "Засварын төрөл 2" = "Алдаа" тикетүүд бүтээгдэхүүнээр (MPLUS 77, PROPOS 36, MPOS 13 = 126).
  errorByProd: mkPr([['MPLUS',77],['PROPOS',36],['MPOS',13]]),
  issues: mkIs([
    ['MBusiness Plus мэдээлэл',95,'Мэдээлэл'],['ProPOS мэдээлэл - Нөхөж залгасан',70,'Мэдээлэл'],
    ['ProPOS мэдээлэл - Сунгалт',61,'Мэдээлэл'],['MBusiness Plus мэдээлэл - Бүтээгдэхүүн',51,'Мэдээлэл'],
    ['ProPOS гэнэтийн доголдол - Татвар',43,'Алдаа'],['ProPOS засвар - Тохиргоо',38,'Засвар'],
    ['MBusiness Plus мэдээлэл - Мбизнес апп',33,'Мэдээлэл'],['ProPOS мэдээлэл',33,'Мэдээлэл'],
    ['MBusiness Plus алдаа - Пос',32,'Алдаа'],['MBusiness Plus сургалт - Борлуулалт',27,'Сургалт'],
    ['ProPOS гэнэтийн доголдол - Сүлжээ',26,'Алдаа'],['ProPOS засвар - Принтер',25,'Засвар'],
    ['MBusiness Plus мэдээлэл - Нөхөж залгасан',25,'Мэдээлэл'],['ProPOS засвар - Бараа бүртгэл',25,'Засвар'],
  ]),
  // extension→агент: 203/636 Zolbayr, 206 Khaliunaa, 207 Bayarmaa.T, 208 Bayarmaa.N, 210 Tugssaikhan.G, 212 Baasanjargal,
  // 214/633 Saranchimeg, 215/623 Soyolzul.Ts, 216/628 Turmandakh.O, 218 CRM-Temuulen, 220 Otgonbayar.L, 222 Sumiya.D,
  // 223 Ganchimeg.A, 227 Nayanjin, 228/637 Bymbatogtokh.T, 630 Bat-Erdene, 201 Khadaan. 6xx = "Pos line" ext — үндсэн ажилтанд нэгтгэв.
  // c = ANSWERED, t = дундаж ярисан минут, tk = "Үүсгэсэн" тикет, r = SMS CSAT (Khaliunaa n=1).
  agents: mkAg([
    ['Sumiya.D',       213, 248, 5.91, 4.36],
    ['Turmandakh.O',   187, 214, 2.13, 3.80],
    ['Nayanjin',       180, 148, 5.85, 4.57],
    ['Otgonbayar.L',   162, 176, 4.28, 4.79],
    ['Tugssaikhan.G',  119, 148, 5.53, 4.92],
    ['Saranchimeg',    90,  88,  3.81, 4.89],
    ['Soyolzul.Ts',    89,  137, 3.67, 4.50],
    ['CRM-Temuulen',   84,  64,  6.79, 4.50],
    ['Bymbatogtokh.T', 80,  81,  3.99, 5.00],
    ['Ganchimeg.A',    61,  73,  7.88, 4.22],
    ['Zolbayr',        44,  52,  3.34, 5.00],
    ['Bayarmaa.N',     28,  0,   5.07, null],
    ['Bayarmaa.T',     22,  0,   2.60, null],
    ['Khaliunaa',      10,  0,   6.42, 2.00],
    ['Baasanjargal',   7,   15,  5.85, null],
    ['Bat-Erdene',     5,   0,   3.77, null],
    ['Khadaan',        2,   9,   1.36, null],
    ['Bayarsaikhan.E', 0,   8,   0,    null],
    ['Tsogbayar',      0,   4,   0,    null],
    ['Delgerekh',      0,   2,   0,    null],
  ]),
  recv: M_RECV,
  // Шийдэгдээгүй 15 + Харилцагчийг хүлээж байгаа 30 = 45 тикет — бүртгэсэн ажилтан + асуудлын төрөл
  unresList: [
    { d: '10/05', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Эзэмшигч шилжүүлэх - MBusiness Plus' },
    { d: '10/05', agent: 'Sumiya.D', issue: 'Мэдээлэл - Нөхөж залгасан - ProPOS' },
    { d: '10/05', agent: 'Sumiya.D', issue: 'Мэдээлэл - MBusiness Plus' },
    { d: '10/05', agent: 'Otgonbayar.L', issue: 'Мэдээлэл - Бүтээгдэхүүн - ProPOS' },
    { d: '10/05', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Эвэнт - MBusiness Plus' },
    { d: '10/05', agent: 'Turmandakh.O', issue: 'Засвар - Пос гэмтэл - Мбанк пос' },
    { d: '10/06', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Төхөөрөмж - ProPOS' },
    { d: '10/06', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Нөхөж залгасан - ProPOS' },
    { d: '10/06', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Бүтээгдэхүүн - ProPOS' },
    { d: '10/06', agent: 'Turmandakh.O', issue: 'Алдаа - Тохиргоо - Мбанк пос' },
    { d: '10/06', agent: 'Nayanjin', issue: 'Төлбөрт үйлчилгээ - Шинэ суулгалт - ProPOS' },
    { d: '10/06', agent: 'Tugssaikhan.G', issue: 'Засвар - Төхөөрөмж - ProPOS' },
    { d: '10/06', agent: 'Otgonbayar.L', issue: 'Сургалт - Бараа бүртгэл - MBusiness Plus' },
    { d: '10/06', agent: 'Turmandakh.O', issue: 'Мэдээлэл - Төлбөр - MBusiness Plus' },
    { d: '10/06', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Бүтээгдэхүүн - T3 -DUO - MBusiness Plus' },
    { d: '10/06', agent: 'Tugssaikhan.G', issue: 'Сургалт - Тооллого - MBusiness Plus' },
    { d: '10/06', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Бүтээгдэхүүн - ProPOS' },
    { d: '10/07', agent: 'Turmandakh.O', issue: 'Мбанк пос' },
    { d: '10/07', agent: 'Turmandakh.O', issue: 'Засвар - Нэвтрэх хэсэг - ProPOS' },
    { d: '10/07', agent: 'Turmandakh.O', issue: 'Мэдээлэл - MBusiness Plus' },
    { d: '10/07', agent: 'Turmandakh.O', issue: 'Мэдээлэл - Нөхөж залгасан - MBusiness Plus' },
    { d: '10/07', agent: 'Turmandakh.O', issue: 'Мэдээлэл - Мбизнес апп - Цаас захиалах - Мбанк пос' },
    { d: '10/07', agent: 'Turmandakh.O', issue: 'Алдаа - Тохиргоо - Мбанк пос' },
    { d: '10/07', agent: 'Tugssaikhan.G', issue: 'Алдаа - Борлуулалт - ProPOS' },
    { d: '10/07', agent: 'Otgonbayar.L', issue: 'Мэдээлэл - Мбизнес апп - Ибаримт хүсэлт - Мбанк пос' },
    { d: '10/07', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Хүрд эргүүлэх - MBusiness Plus' },
    { d: '10/07', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Бүтээгдэхүүн - ProPOS' },
    { d: '10/07', agent: 'Turmandakh.O', issue: 'Алдаа - Тохиргоо - Мбанк пос' },
    { d: '10/08', agent: 'Tugssaikhan.G', issue: 'Сургалт - Тооллого - ProPOS' },
    { d: '10/08', agent: 'Bayarsaikhan.E', issue: 'Сургалт - Тооллого - MBusiness Plus' },
    { d: '10/08', agent: 'Turmandakh.O', issue: 'Мэдээлэл - Бүтээгдэхүүн - P3-Mini - MBusiness Plus' },
    { d: '10/08', agent: 'Turmandakh.O', issue: 'Алдаа - Qpay - MBusiness Plus' },
    { d: '10/08', agent: 'Tugssaikhan.G', issue: 'Засвар - Принтер - ProPOS' },
    { d: '10/08', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Интернет - ProPOS' },
    { d: '10/08', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Бүтээгдэхүүн - T3 -DUO - MBusiness Plus' },
    { d: '10/08', agent: 'Zolbayr', issue: 'Мэдээлэл - Сунгалт - ProPOS' },
    { d: '10/08', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Эзэмшигч шилжүүлэх - MBusiness Plus' },
    { d: '10/09', agent: 'Tugssaikhan.G', issue: 'Сургалт - Тооллого - MBusiness Plus' },
    { d: '10/09', agent: 'Turmandakh.O', issue: 'Мэдээлэл - ProPOS' },
    { d: '10/09', agent: 'Tugssaikhan.G', issue: 'Сургалт - Тооллого - ProPOS' },
    { d: '10/09', agent: 'Zolbayr', issue: 'Засвар - Сервер - 200-сервер - ProPOS' },
    { d: '10/09', agent: 'Nayanjin', issue: 'Мэдээлэл - Эзэмшигч шилжүүлэх - MBusiness Plus' },
    { d: '10/09', agent: 'CRM-Temuulen', issue: 'Мэдээлэл - ProPOS' },
    { d: '10/10', agent: 'Otgonbayar.L', issue: 'Алдаа - Интернет - Мбанк пос' },
    { d: '10/10', agent: 'Otgonbayar.L', issue: 'Мэдээлэл - Эзэмшигч шилжүүлэх - MBusiness Plus' },
  ],
}

// W15: 2026.10.12–10.18 — 1,919 дуудлага · авсан 1,164 (60.7%) · 1,350 тикет · CSAT 4.57/5 (127 SMS).
// callTransferred = TRANSFERRED disposition (13), DAILY_N.a дотор орсон.
// uniq = 960 — тайлангийн албан ёсны 7 хоногийн давхцаагүй дугаар (+976 нэгтгэсэн; 744 нь холбогдсон).
//   DAILY_N.uniq нь өдөр тутмын давхцаагүй (нийлбэр 1,182).
// Эргэн холбогдол: missedUniq = 457 (алдсан/timeout дуудлагатай давхцаагүй дугаар, W14-тэй адил тодорхойлолт),
//   холбогдсон = DAILY_N.cb нийлбэр 89 ("Нөхөж залгасан") → 19.5%.
// Тикетийн статус: Шийдэгдсэн 1,277 + Шийдэгдээгүй 12 + Харилцагчийг хүлээж байгаа 17 + Шилжүүлсэн 44 = 1,350.
// Remote 108 = AnyDesk "Тийм" — сувгийн задаргаанд ОРОХГҮЙ.
const RN: Agg = {
  uniq: 960, callTransferred: 13 as number | null, resolved: 1277, unresolved: 29, tkTransferred: 44, unresWaiting: 17, missedUniq: 457,
  levels: mkLv([['Level 1',1202],['Level 2',128],['Level 3',20]]),
  channels: mkCh([['Утсаар',1290],['Remote',108],['Сошиал',53],['Дуудлагаар',7]]),
  products: mkPr([['PROPOS',672],['MPLUS',561],['MPOS',116],['Гэрэгэ',1]]),
  // "Засварын төрөл 1/2" — бүтээгдэхүүн тус бүрийн доторх ангиллын эзлэх хувь (5%-иас доош ангиллыг оруулаагүй).
  prodIssues: [
    { prod: 'PROPOS', cats: [['Мэдээлэл',40.3],['Засвар',24.0],['Сургалт',12.8],['Алдаа',8.9],['Гэнэтийн доголдол',7.1],['Төлбөрт үйлчилгээ',5.2]].map(([n,pct]) => ({ n: n as string, pct: pct as number })) },
    { prod: 'MPLUS', cats: [['Мэдээлэл',45.6],['Сургалт',24.2],['Засвар',13.9],['Алдаа',12.5]].map(([n,pct]) => ({ n: n as string, pct: pct as number })) },
    { prod: 'MPOS', cats: [['Мэдээлэл',49.1],['Засвар',30.2],['Алдаа',12.9],['Сургалт',6.0]].map(([n,pct]) => ({ n: n as string, pct: pct as number })) },
  ],
  // Дэд ангиллын задаргаа — "Засварын төрөл 3/4" (топ 5-6, хоосон дэд ангиллыг оруулаагүй тул 100%-д дүүрэхгүй).
  prodSubcats: Object.fromEntries(([
    ['PROPOS|Мэдээлэл', [['Нөхөж залгасан',23,62],['Сунгалт - 3жил',10,28],['Интернет',10,28],['Андуурсан дуудлага',9,24],['Сунгалт',8,23],['Бүтээгдэхүүн',7,18]]],
    ['PROPOS|Засвар', [['Тохиргоо',25,40],['Принтер',13,21],['Нэвтрэх хэсэг',12,19],['Бараа бүртгэл',8,13],['Борлуулалт',4,7]]],
    ['PROPOS|Сургалт', [['Тооллого',21,18],['Бараа бүртгэл',17,15],['Тайлан',15,13],['Борлуулалт',13,11],['Татан авалт',7,6]]],
    ['PROPOS|Алдаа', [['Борлуулалт',28,17],['Нэвтрэх хэсэг',20,12],['Интернет',13,8],['Интеграци - Qpay',8,5],['Тайлан',7,4]]],
    ['PROPOS|Гэнэтийн доголдол', [['Татвар',73,35],['Сүлжээ',6,3],['Шинэчлэл-3222 - middle холболт',6,3],['Шинэчлэл-3222',4,2]]],
    ['PROPOS|Төлбөрт үйлчилгээ', [['РД солих -200к',43,15],['Дахин суурилуулалт',20,7],['Шинэ суулгалт',20,7],['Шинэ суулгалт - Pro Pos - 920к',6,2]]],
    ['MPLUS|Мэдээлэл', [['Нөхөж залгасан',10,26],['Төлбөр',8,20],['Бүтээгдэхүүн - T3 -DUO',7,19],['Бүтээгдэхүүн',7,17],['Буцаалт',6,16],['Мбизнес апп - Цаас захиалах',5,13]]],
    ['MPLUS|Сургалт', [['Борлуулалт',18,25],['Бараа бүртгэл',14,19],['Тайлан',13,18],['Тооллого',13,18],['Татан авалт',12,16],['Пос',9,12]]],
    ['MPLUS|Засвар', [['Пос',17,13],['Тохиргоо',13,10],['Бараа бүртгэл',9,7],['Qpay',6,5],['Төхөөрөмж - T3- Duo',6,5],['Борлуулалт',6,5]]],
    ['MPLUS|Алдаа', [['Пос - Нэгтгэл',17,12],['Пос - Гүйлгээний лавлагаа',17,12],['Мбанк цэс - Гүйлгээ',10,7],['Пос',7,5],['Qpay',7,5]]],
    ['MPOS|Мэдээлэл', [['Бүтээгдэхүүн',12,7],['Мбизнес апп - Пос захиалах',12,7],['Буцаалт',9,5],['Мбизнес апп - Цаас захиалах',9,5],['Зээл',5,3]]],
    ['MPOS|Засвар', [['Цаас бүртгэл',37,13],['Нэвтрэх нэр - Нууц үг',17,6],['Пос гэмтэл',11,4],['Пос солих',11,4],['Тохиргоо',9,3],['ECR холболт',9,3]]],
  ] as [string, [string, number, number][]][]).map(([k, v]) => [k, v.map(([n, pct, c]) => ({ n, pct, c }))])),
  // "Засварын төрөл 2" = "Алдаа" тикетүүд бүтээгдэхүүнээр (MPLUS 70, PROPOS 60, MPOS 15 = 145).
  errorByProd: mkPr([['MPLUS',70],['PROPOS',60],['MPOS',15]]),
  issues: mkIs([
    ['ProPOS мэдээлэл - Нөхөж залгасан',62,'Мэдээлэл'],['ProPOS мэдээлэл - Сунгалт',61,'Мэдээлэл'],
    ['MBusiness Plus мэдээлэл',59,'Мэдээлэл'],['MBusiness Plus мэдээлэл - Бүтээгдэхүүн',43,'Мэдээлэл'],
    ['ProPOS засвар - Тохиргоо',40,'Засвар'],['ProPOS гэнэтийн доголдол - Татвар',35,'Алдаа'],
    ['MBusiness Plus алдаа - Пос',30,'Алдаа'],['ProPOS мэдээлэл',29,'Мэдээлэл'],
    ['ProPOS мэдээлэл - Интернет',28,'Мэдээлэл'],['MBusiness Plus мэдээлэл - Мбизнес апп',27,'Мэдээлэл'],
    ['MBusiness Plus мэдээлэл - Нөхөж залгасан',26,'Мэдээлэл'],['MBusiness Plus сургалт - Борлуулалт',25,'Сургалт'],
    ['ProPOS мэдээлэл - Андуурсан дуудлага',24,'Мэдээлэл'],['Мбанк пос мэдээлэл',23,'Мэдээлэл'],
    ['ProPOS засвар - Принтер',21,'Засвар'],
  ]),
  // Ажилтны хүснэгт = хэрэглэгчийн тайлангийн 5–6-р слайд. c = авсан дуудлага (ANSWERED+TRANSFERRED),
  // tk = "Үүсгэсэн" тикет, t = дундаж ярианы минут, r = SMS үнэлгээний дундаж оноо. 226 = Amanbol (шинэ ажилтан).
  // Дуудлага аваагүй 5 ажилтны 10 тикет (Baasanjargal 3, Bujinlkham.T 3, Delgerekh 2, Tsogbayar 1, Unubold.T 1) нийт 1,350-д орсон.
  agents: mkAg([
    ['Sumiya.D',       221, 237, 6.2,  4.38],
    ['Otgonbayar.L',   187, 245, 4.8,  4.79],
    ['Nayanjin',       166, 150, 5.9,  4.00],
    ['CRM-Temuulen',   111, 99,  5.9,  4.71],
    ['Zolbayr',        95,  110, 4.8,  5.00],
    ['Ganchimeg.A',    85,  101, 8.1,  4.90],
    ['Saranchimeg',    76,  81,  4.4,  4.88],
    ['Soyolzul.Ts',    55,  133, 3.7,  5.00],
    ['Tugssaikhan.G',  47,  82,  8.0,  4.60],
    ['Bayarmaa.N',     31,  0,   3.9,  null],
    ['Bayarmaa.T',     22,  0,   2.5,  null],
    ['Bymbatogtokh.T', 19,  31,  2.8,  5.00],
    ['Turmandakh.O',   14,  10,  0.8,  2.00],
    ['Khaliunaa',      13,  6,   3.9,  3.67],
    ['Amanbol',        12,  40,  4.3,  5.00],
    ['Bayarsaikhan.E', 6,   6,   10.3, null],
    ['Khadaan',        4,   9,   1.8,  null],
    ['Baasanjargal',   0,   3,   0,    null],
    ['Bujinlkham.T',   0,   3,   0,    null],
    ['Delgerekh',      0,   2,   0,    null],
    ['Tsogbayar',      0,   1,   0,    null],
    ['Unubold.T',      0,   1,   0,    null],
  ]),
  recv: N_RECV,
  // Шийдэгдээгүй 12 + Харилцагчийг хүлээж байгаа 17 = 29 тикет — бүртгэсэн ажилтан + асуудлын төрөл
  unresList: [
    { d: '10/12', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Мбанк пос' },
    { d: '10/12', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Бүтээгдэхүүн - MBusiness Plus' },
    { d: '10/12', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Бүтээгдэхүүн - P3-Mini - MBusiness Plus' },
    { d: '10/12', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Бүтээгдэхүүн - T3 -DUO - MBusiness Plus' },
    { d: '10/12', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Бүтээгдэхүүн - Мбанк пос' },
    { d: '10/12', agent: 'Otgonbayar.L', issue: 'Мэдээлэл - Сунгалт - ProPOS' },
    { d: '10/12', agent: 'Turmandakh.O', issue: 'Алдаа - Тохиргоо - Мбанк пос' },
    { d: '10/12', agent: 'Zolbayr', issue: 'Мэдээлэл - Бүтээгдэхүүн - ProPOS' },
    { d: '10/12', agent: 'Zolbayr', issue: 'Мэдээлэл - Эзэмшигч шилжүүлэх - MBusiness Plus' },
    { d: '10/13', agent: 'Tugssaikhan.G', issue: 'Алдаа - Нэвтрэх хэсэг - ProPOS' },
    { d: '10/14', agent: 'Tugssaikhan.G', issue: 'Алдаа - Тайлан - MBusiness Plus' },
    { d: '10/14', agent: 'Tugssaikhan.G', issue: 'Засвар - Төхөөрөмж - C-Pad - MBusiness Plus' },
    { d: '10/14', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Нөхөж залгасан - MBusiness Plus' },
    { d: '10/14', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Нөхөж залгасан - ProPOS' },
    { d: '10/14', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Нөхөж залгасан - ProPOS' },
    { d: '10/14', agent: 'Tugssaikhan.G', issue: 'Сургалт - Татан авалт - ProPOS' },
    { d: '10/14', agent: 'Baasanjargal', issue: 'Санал хүсэлт - MBusiness Plus' },
    { d: '10/14', agent: 'Zolbayr', issue: 'Засвар - PosApi - ProPOS' },
    { d: '10/14', agent: 'Zolbayr', issue: 'Алдаа - Төхөөрөмж - C-Pad - MBusiness Plus' },
    { d: '10/14', agent: 'Zolbayr', issue: 'Мэдээлэл - РД солих - MBusiness Plus' },
    { d: '10/15', agent: 'Tugssaikhan.G', issue: 'Гэнэтийн доголдол - Сүлжээ - ProPOS' },
    { d: '10/15', agent: 'Tugssaikhan.G', issue: 'Засвар - MBusiness Plus' },
    { d: '10/15', agent: 'Otgonbayar.L', issue: 'Мэдээлэл - Буцаалт - MBusiness Plus' },
    { d: '10/15', agent: 'Otgonbayar.L', issue: 'Мэдээлэл - Төлбөр - MBusiness Plus' },
    { d: '10/15', agent: 'Zolbayr', issue: 'Гомдол - ProPOS' },
    { d: '10/16', agent: 'Ganchimeg.A', issue: 'Сургалт - MBusiness Plus' },
    { d: '10/16', agent: 'Sumiya.D', issue: 'Мэдээлэл - Зээл - MBusiness Plus' },
    { d: '10/16', agent: 'Otgonbayar.L', issue: 'Алдаа - Тохиргоо - Мбанк пос' },
    { d: '10/16', agent: 'Otgonbayar.L', issue: 'Мэдээлэл - Бүтээгдэхүүн - Мбанк пос' },
  ],
}

// W16: 2026.10.19–10.25 — 2,107 дуудлага · авсан 1,251 (59.4%) · 1,408 тикет · CSAT 4.55/5 (108 SMS).
// callTransferred = null — хэрэглэгчийн бэлдсэн call-log-д TRANSFERRED disposition байхгүй.
// uniq = 991 — 7 хоногийн давхцаагүй дугаар (+976 нэгтгэсэн; 760 нь холбогдсон). DAILY_O.uniq нийлбэр 1,268.
// Эргэн холбогдол: missedUniq = 480 (алдсан/timeout дуудлагатай давхцаагүй дугаар, W14/W15-тай адил),
//   холбогдсон = DAILY_O.cb нийлбэр 97 ("Нөхөж залгасан") → 20.2%.
// Тикетийн статус: Шийдэгдсэн 1,351 + Шийдэгдээгүй 7 + Харилцагчийг хүлээж байгаа 21 + Шилжүүлсэн 29 = 1,408.
// Remote 162 = AnyDesk "Тийм" — сувгийн задаргаанд ОРОХГҮЙ. Ач холбогдол хоосон 35 тикетийг "Тодорхойгүй" гэж харуулав.
const RP: Agg = {
  uniq: 991, callTransferred: null as number | null, resolved: 1351, unresolved: 28, tkTransferred: 29, unresWaiting: 21, missedUniq: 480,
  levels: mkLv([['Level 1',1138],['Level 2',215],['Level 3',20],['Тодорхойгүй',35]]),
  channels: mkCh([['Утсаар',1337],['Remote',162],['Сошиал',61],['Дуудлагаар',9],['Биечлэн',1]]),
  products: mkPr([['MPLUS',713],['PROPOS',561],['MPOS',133],['Гэрэгэ',1]]),
  // "Засварын төрөл 1/2" — бүтээгдэхүүн тус бүрийн доторх ангиллын эзлэх хувь (5%-иас доош ангиллыг оруулаагүй).
  prodIssues: [
    { prod: 'MPLUS', cats: [['Мэдээлэл',49.4],['Сургалт',18.0],['Засвар',15.0],['Алдаа',12.9]].map(([n,pct]) => ({ n: n as string, pct: pct as number })) },
    { prod: 'PROPOS', cats: [['Мэдээлэл',39.9],['Засвар',26.2],['Сургалт',16.8],['Алдаа',5.3],['Төлбөрт үйлчилгээ',5.3]].map(([n,pct]) => ({ n: n as string, pct: pct as number })) },
    { prod: 'MPOS', cats: [['Мэдээлэл',60.9],['Засвар',22.6],['Алдаа',11.3]].map(([n,pct]) => ({ n: n as string, pct: pct as number })) },
  ],
  // Дэд ангиллын задаргаа — "Засварын төрөл 3/4" (топ 5-6, хоосон дэд ангиллыг оруулаагүй тул 100%-д дүүрэхгүй).
  prodSubcats: Object.fromEntries(([
    ['PROPOS|Мэдээлэл', [['Нөхөж залгасан',28,62],['Бүтээгдэхүүн',11,25],['Интернет',10,22],['Андуурсан дуудлага',8,19],['Сунгалт - 3жил',8,17],['Сунгалт',7,15]]],
    ['PROPOS|Засвар', [['Тохиргоо',22,33],['Принтер',13,19],['Нэвтрэх хэсэг',12,17],['Борлуулалт',9,13],['Бараа бүртгэл',8,12],['Төхөөрөмж',4,6]]],
    ['PROPOS|Сургалт', [['Бараа бүртгэл',20,19],['Тооллого',20,19],['Борлуулалт',16,15],['Тайлан',9,8],['Татан авалт',7,7],['Интеграци - Qpay',5,5]]],
    ['PROPOS|Алдаа', [['Борлуулалт',40,12],['Нэвтрэх хэсэг',27,8],['Принтер',13,4]]],
    ['PROPOS|Төлбөрт үйлчилгээ', [['РД солих -200к',67,20],['Дахин суурилуулалт',10,3],['Шинэ суулгалт',7,2]]],
    ['PROPOS|Гэнэтийн доголдол', [['Татвар',84,21],['Шинэчлэл-3222',12,3]]],
    ['MPLUS|Мэдээлэл', [['Төлбөр',18,63],['Нөхөж залгасан',8,28],['Бүтээгдэхүүн - P3-Mini',8,27],['Бүтээгдэхүүн',6,22],['Андуурсан дуудлага',5,18],['Бүтээгдэхүүн - T3 -DUO',5,18]]],
    ['MPLUS|Сургалт', [['Борлуулалт',28,36],['Тайлан',18,23],['Бараа бүртгэл',14,18],['Тооллого',8,10],['Менежер web',5,7],['Пос',5,6]]],
    ['MPLUS|Засвар', [['Тохиргоо',21,22],['Пос',16,17],['Бараа бүртгэл',10,11],['Qpay',9,10],['Борлуулалт',7,8],['Төхөөрөмж - T3- Duo',6,6]]],
    ['MPLUS|Алдаа', [['Пос - Нэгтгэл',14,13],['Мбанк цэс - Гүйлгээ',12,11],['Пос - Гүйлгээний лавлагаа',11,10],['Борлуулалт',8,7],['Принтер',5,5],['Пос',5,5]]],
    ['MPOS|Мэдээлэл', [['Бүтээгдэхүүн',41,33],['Буцаалт',12,10],['Нөхөж залгасан',9,7],['Зээл',5,4],['Пос шимтгэл',5,4],['Мбизнес апп - Пос захиалах',4,3]]],
    ['MPOS|Засвар', [['ECR холболт',17,5],['Тохиргоо',17,5],['Пос гэмтэл',13,4],['Нэвтрэх нэр - Нууц үг',10,3],['Цаас бүртгэл',10,3],['Интернет',7,2]]],
    ['MPOS|Алдаа', [['Тохиргоо',53,8],['Нэвтрэх нэр - Нууц үг',13,2]]],
  ] as [string, [string, number, number][]][]).map(([k, v]) => [k, v.map(([n, pct, c]) => ({ n, pct, c }))])),
  // "Засварын төрөл 2" = "Алдаа" тикетүүд бүтээгдэхүүнээр (MPLUS 92, PROPOS 30, MPOS 15 = 137).
  errorByProd: mkPr([['MPLUS',92],['PROPOS',30],['MPOS',15]]),
  issues: mkIs([
    ['MBusiness Plus мэдээлэл',69,'Мэдээлэл'],['MBusiness Plus мэдээлэл - Бүтээгдэхүүн',67,'Мэдээлэл'],
    ['MBusiness Plus мэдээлэл - Төлбөр',63,'Мэдээлэл'],['ProPOS мэдээлэл - Нөхөж залгасан',62,'Мэдээлэл'],
    ['MBusiness Plus сургалт - Борлуулалт',36,'Сургалт'],['ProPOS мэдээлэл - Сунгалт',35,'Мэдээлэл'],
    ['ProPOS засвар - Тохиргоо',33,'Засвар'],['Мбанк пос мэдээлэл - Бүтээгдэхүүн',33,'Мэдээлэл'],
    ['MBusiness Plus алдаа - Пос',30,'Алдаа'],['ProPOS мэдээлэл',29,'Мэдээлэл'],
    ['MBusiness Plus мэдээлэл - Нөхөж залгасан',28,'Мэдээлэл'],['ProPOS мэдээлэл - Бүтээгдэхүүн',25,'Мэдээлэл'],
    ['MBusiness Plus сургалт - Тайлан',23,'Сургалт'],['ProPOS мэдээлэл - Интернет',22,'Мэдээлэл'],
    ['MBusiness Plus мэдээлэл - Мбизнес апп',22,'Мэдээлэл'],
  ]),
  // Ажилтны хүснэгт: c = авсан дуудлага (ANSWERED), tk = "Үүсгэсэн" тикет, t = дундаж ярианы минут,
  // r = SMS үнэлгээний дундаж оноо. 6xx Pos line өргөтгөлийг тухайн ажилтанд нэгтгэв
  // (628→Turmandakh.O, 633→Saranchimeg, 623→Soyolzul.Ts, 636/203→Zolbayr, 637/228→Bymbatogtokh.T, 624→Tugssaikhan.G, 630/201→Khadaan).
  agents: mkAg([
    ['Otgonbayar.L',   189, 224, 4.3,  4.68],
    ['Turmandakh.O',   160, 174, 1.7,  3.13],
    ['Tugssaikhan.G',  119, 129, 6.5,  4.73],
    ['Saranchimeg',    108, 115, 3.9,  4.78],
    ['CRM-Temuulen',   102, 104, 6.3,  4.86],
    ['Sumiya.D',       99,  106, 4.9,  4.57],
    ['Ganchimeg.A',    97,  125, 6.3,  4.69],
    ['Bymbatogtokh.T', 81,  88,  4.8,  4.10],
    ['Soyolzul.Ts',    78,  134, 3.7,  5.00],
    ['Nayanjin',       60,  68,  5.8,  4.56],
    ['Zolbayr',        52,  59,  5.0,  5.00],
    ['Amanbol',        39,  44,  5.3,  5.00],
    ['Bayarmaa.N',     33,  0,   4.3,  null],
    ['Bayarmaa.T',     22,  0,   1.8,  null],
    ['Baasanjargal',   4,   6,   2.5,  null],
    ['Khadaan',        3,   11,  2.4,  null],
    ['Bayarsaikhan.E', 2,   6,   12.6, null],
    ['Tsogbayar',      2,   5,   2.6,  null],
    ['Munkh-Orgil.B',  1,   1,   8.1,  null],
    ['Munkhbolor',     0,   7,   0,    null],
    ['Bujinlkham.T',   0,   2,   0,    null],
  ]),
  recv: O_RECV,
  // Шийдэгдээгүй 7 + Харилцагчийг хүлээж байгаа 21 = 28 тикет — бүртгэсэн ажилтан + асуудлын төрөл
  unresList: [
    { d: '10/19', agent: 'Otgonbayar.L', issue: 'Мэдээлэл - Пос шимтгэл - Мбанк пос' },
    { d: '10/19', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - ProPOS' },
    { d: '10/19', agent: 'Ganchimeg.A', issue: 'Гомдол - ProPOS' },
    { d: '10/19', agent: 'Otgonbayar.L', issue: 'Засвар - Сервер - 540-сервер - ProPOS' },
    { d: '10/19', agent: 'Turmandakh.O', issue: 'Мэдээлэл - Бүтээгдэхүүн - P3-Mini - MBusiness Plus' },
    { d: '10/19', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Буцаалт - ProPOS' },
    { d: '10/19', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Бүтээгдэхүүн - MBusiness Plus' },
    { d: '10/19', agent: 'Tugssaikhan.G', issue: 'Алдаа - MBusiness Plus' },
    { d: '10/20', agent: 'Ganchimeg.A', issue: 'Засвар - Бараа бүртгэл - MBusiness Plus' },
    { d: '10/20', agent: 'Tugssaikhan.G', issue: 'Засвар - Интеграци - Qpay - ProPOS' },
    { d: '10/20', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Эзэмшигч шилжүүлэх - MBusiness Plus' },
    { d: '10/20', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Бүтээгдэхүүн - T3 -DUO - MBusiness Plus' },
    { d: '10/20', agent: 'Otgonbayar.L', issue: 'Засвар - Сервер - 540-сервер - ProPOS' },
    { d: '10/21', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Бүтээгдэхүүн - T3 -DUO - MBusiness Plus' },
    { d: '10/21', agent: 'Tugssaikhan.G', issue: 'Алдаа - Төхөөрөмж - P3-Mini - MBusiness Plus' },
    { d: '10/21', agent: 'Sumiya.D', issue: 'Мэдээлэл - Төлбөр - MBusiness Plus' },
    { d: '10/22', agent: 'Turmandakh.O', issue: 'Мэдээлэл - ProPOS' },
    { d: '10/22', agent: 'Tsogbayar', issue: 'Мэдээлэл - Бүтээгдэхүүн - P3-Mini - MBusiness Plus' },
    { d: '10/22', agent: 'Amanbol', issue: 'Мэдээлэл - Бүтээгдэхүүн - P3-Mini - MBusiness Plus' },
    { d: '10/22', agent: 'Tugssaikhan.G', issue: 'Засвар - Тооллого - MBusiness Plus' },
    { d: '10/23', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - РД солих - MBusiness Plus' },
    { d: '10/23', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Бүтээгдэхүүн - T3 -DUO - MBusiness Plus' },
    { d: '10/23', agent: 'Otgonbayar.L', issue: 'Мэдээлэл - Төлбөр - MBusiness Plus' },
    { d: '10/23', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Сунгалт - 3жил - ProPOS' },
    { d: '10/23', agent: 'Khadaan', issue: 'Мэдээлэл - Мбизнес апп - Цаас захиалах - Мбанк пос' },
    { d: '10/23', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Нөхөж залгасан - ProPOS' },
    { d: '10/24', agent: 'Saranchimeg', issue: 'Алдаа - Мбанк пос' },
    { d: '10/25', agent: 'Saranchimeg', issue: 'Алдаа - Тохиргоо - Мбанк пос' },
  ],
}

// W17: 2026.10.26–11.01 — 2,051 дуудлага · авсан 1,192 (58.1%) · 1,343 тикет · CSAT 4.77/5 (116 SMS).
// callTransferred = TRANSFERRED disposition (7), DAILY_P.a дотор орсон.
// uniq = 991 — 7 хоногийн давхцаагүй дугаар (748 нь холбогдсон). DAILY_P.uniq нийлбэр 1,252.
// Эргэн холбогдол: missedUniq = 491 (алдсан/timeout дуудлагатай давхцаагүй дугаар, W14–W16-тай адил),
//   холбогдсон = DAILY_P.cb нийлбэр 87 → 17.7%.
// Тикетийн статус: Шийдэгдсэн 1,283 + Шийдэгдээгүй 7 + Харилцагчийг хүлээж байгаа 14 + Шилжүүлсэн 39 = 1,343.
// Remote 125 = AnyDesk "Тийм" — сувгийн задаргаанд ОРОХГҮЙ.
const RQ: Agg = {
  uniq: 991, callTransferred: 7 as number | null, resolved: 1283, unresolved: 21, tkTransferred: 39, unresWaiting: 14, missedUniq: 491,
  levels: mkLv([['Level 1',1027],['Level 2',298],['Level 3',18]]),
  channels: mkCh([['Утсаар',1294],['Remote',125],['Сошиал',45],['Дуудлагаар',2],['Биечлэн',1],['Care',1]]),
  products: mkPr([['MPLUS',706],['PROPOS',491],['MPOS',144],['Гэрэгэ',2]]),
  // "Засварын төрөл 1/2" — бүтээгдэхүүн тус бүрийн доторх ангиллын эзлэх хувь (5%-иас доош ангиллыг оруулаагүй).
  prodIssues: [
    { prod: 'MPLUS', cats: [['Мэдээлэл',49.9],['Сургалт',19.3],['Алдаа',13.2],['Засвар',12.2]].map(([n,pct]) => ({ n: n as string, pct: pct as number })) },
    { prod: 'PROPOS', cats: [['Мэдээлэл',39.5],['Засвар',27.1],['Сургалт',18.1],['Алдаа',6.7]].map(([n,pct]) => ({ n: n as string, pct: pct as number })) },
    { prod: 'MPOS', cats: [['Мэдээлэл',43.8],['Засвар',26.4],['Алдаа',14.6],['Сургалт',6.3]].map(([n,pct]) => ({ n: n as string, pct: pct as number })) },
  ],
  // Дэд ангиллын задаргаа — "Засварын төрөл 3/4" (топ 5-6, хоосон дэд ангиллыг оруулаагүй тул 100%-д дүүрэхгүй).
  prodSubcats: Object.fromEntries(([
    ['PROPOS|Мэдээлэл', [['Нөхөж залгасан',14,28],['Сунгалт - 3жил',14,28],['Интернет',11,22],['Бүтээгдэхүүн',10,20],['Андуурсан дуудлага',8,16],['Сунгалт',7,14]]],
    ['PROPOS|Засвар', [['Принтер',17,23],['Тохиргоо',17,23],['Нэвтрэх хэсэг',11,15],['Борлуулалт',11,15],['Бараа бүртгэл',6,8],['Төхөөрөмж',5,6]]],
    ['PROPOS|Сургалт', [['Тооллого',26,23],['Бараа бүртгэл',18,16],['Тайлан',11,10],['Борлуулалт',10,9],['Интеграци - Цахилгаан жин',7,6],['Татан авалт',6,5]]],
    ['PROPOS|Алдаа', [['Нэвтрэх хэсэг',27,9],['Борлуулалт',18,6],['Бараа бүртгэл',6,2],['Интернет',6,2],['Тооллого',6,2],['Тохиргоо',6,2]]],
    ['PROPOS|Төлбөрт үйлчилгээ', [['РД солих -200к',45,10],['Шинэ суулгалт',18,4]]],
    ['PROPOS|Гэнэтийн доголдол', [['Татвар',50,8],['Шинэчлэл-3222 - middle холболт',31,5],['Татвар - Local холболт',13,2]]],
    ['MPLUS|Мэдээлэл', [['Төлбөр',20,72],['Бүтээгдэхүүн - T3 -DUO',7,24],['Нөхөж залгасан',7,24],['Бүтээгдэхүүн - P3-Mini',6,21],['Бүтээгдэхүүн',6,20],['Мбизнес апп - Цаас захиалах',5,18]]],
    ['MPLUS|Сургалт', [['Тооллого',25,34],['Борлуулалт',21,28],['Тайлан',15,20],['Татан авалт',7,10],['Бараа бүртгэл',7,10],['Менежер web',7,10]]],
    ['MPLUS|Засвар', [['Тохиргоо',19,16],['Пос',14,12],['Борлуулалт',14,12],['Бараа бүртгэл',13,11],['Тооллого',5,4],['Qpay',3,3]]],
    ['MPLUS|Алдаа', [['Пос - Нэгтгэл',25,23],['Борлуулалт',18,17],['Пос - Гүйлгээний лавлагаа',11,10],['Пос - Пос',10,9],['Пос',4,4],['Мбанк цэс - Гүйлгээ',4,4]]],
    ['MPOS|Мэдээлэл', [['Бүтээгдэхүүн',38,24],['Буцаалт',13,8],['Нөхөж залгасан',8,5],['Мбизнес апп - Пос захиалах',8,5],['Шугам шилжүүлэх',3,2],['Мбизнес апп - Цаас захиалах',3,2]]],
    ['MPOS|Засвар', [['Цаас бүртгэл',24,9],['Нэвтрэх нэр - Нууц үг',21,8],['Пос гэмтэл',21,8],['ECR холболт',8,3],['Интернет',8,3],['Сим',8,3]]],
    ['MPOS|Алдаа', [['Пос гэмтэл',57,12],['Тохиргоо',19,4],['Нэвтрэх нэр - Нууц үг',10,2]]],
  ] as [string, [string, number, number][]][]).map(([k, v]) => [k, v.map(([n, pct, c]) => ({ n, pct, c }))])),
  // "Засварын төрөл 2" = "Алдаа" тикетүүд бүтээгдэхүүнээр (MPLUS 93, PROPOS 33, MPOS 21 = 147).
  errorByProd: mkPr([['MPLUS',93],['PROPOS',33],['MPOS',21]]),
  issues: mkIs([
    ['MBusiness Plus мэдээлэл - Төлбөр',72,'Мэдээлэл'],['MBusiness Plus мэдээлэл - Бүтээгдэхүүн',65,'Мэдээлэл'],
    ['MBusiness Plus мэдээлэл',60,'Мэдээлэл'],['ProPOS мэдээлэл - Сунгалт',46,'Мэдээлэл'],
    ['MBusiness Plus алдаа - Пос',46,'Алдаа'],['MBusiness Plus сургалт - Тооллого',34,'Сургалт'],
    ['MBusiness Plus сургалт - Борлуулалт',28,'Сургалт'],['ProPOS мэдээлэл - Нөхөж залгасан',28,'Мэдээлэл'],
    ['MBusiness Plus мэдээлэл - Мбизнес апп',26,'Мэдээлэл'],['MBusiness Plus мэдээлэл - Нөхөж залгасан',24,'Мэдээлэл'],
    ['Мбанк пос мэдээлэл - Бүтээгдэхүүн',24,'Мэдээлэл'],['ProPOS засвар - Принтер',23,'Засвар'],
    ['ProPOS засвар - Тохиргоо',23,'Засвар'],['ProPOS сургалт - Тооллого',23,'Сургалт'],
    ['ProPOS мэдээлэл - Интернет',22,'Мэдээлэл'],
  ]),
  // Ажилтны хүснэгт: c = авсан дуудлага (ANSWERED+TRANSFERRED), tk = "Үүсгэсэн" тикет, t = дундаж ярианы минут,
  // r = SMS үнэлгээний дундаж оноо. 6xx Pos line өргөтгөлийг тухайн ажилтанд нэгтгэв
  // (628→Turmandakh.O, 633→Saranchimeg, 623→Soyolzul.Ts, 636/203→Zolbayr, 637/228→Bymbatogtokh.T, 630→Khadaan).
  // 624 энэ долоо хоногт call-log-д "Temuulen" нэрээр гарсан тул CRM-Temuulen-д нэгтгэв (өмнө Tugssaikhan.G байсан).
  agents: mkAg([
    ['Sumiya.D',       168, 169, 5.7,  4.74],
    ['Otgonbayar.L',   160, 173, 4.4,  4.95],
    ['Saranchimeg',    136, 138, 3.8,  4.56],
    ['CRM-Temuulen',   119, 108, 5.1,  5.00],
    ['Soyolzul.Ts',    102, 169, 4.3,  5.00],
    ['Tugssaikhan.G',  97,  124, 6.3,  4.58],
    ['Ganchimeg.A',    97,  120, 7.8,  5.00],
    ['Munkh-Orgil.B',  60,  44,  6.7,  4.00],
    ['Bymbatogtokh.T', 56,  60,  4.2,  5.00],
    ['Turmandakh.O',   52,  93,  3.6,  5.00],
    ['Zolbayr',        48,  50,  5.4,  4.00],
    ['Amanbol',        43,  56,  8.4,  5.00],
    ['Bayarmaa.N',     29,  0,   3.4,  null],
    ['Bayarmaa.T',     16,  0,   2.5,  null],
    ['Khadaan',        6,   17,  2.8,  null],
    ['Tsogbayar',      2,   3,   8.2,  4.00],
    ['Bayarsaikhan.E', 1,   4,   7.8,  null],
    ['Munkhbolor',     0,   10,  0,    null],
    ['Nayanjin',       0,   4,   0,    null],
    ['Khaliunaa',      0,   1,   0,    null],
  ]),
  recv: P_RECV,
  // Шийдэгдээгүй 7 + Харилцагчийг хүлээж байгаа 14 = 21 тикет — бүртгэсэн ажилтан + асуудлын төрөл
  unresList: [
    { d: '10/26', agent: 'Turmandakh.O', issue: 'Засвар - Нэвтрэх нэр - Нууц үг - Мбанк пос' },
    { d: '10/26', agent: 'Otgonbayar.L', issue: 'Мэдээлэл - Хөнгөлөлт , Урамшуулал - MBusiness Plus' },
    { d: '10/26', agent: 'Sumiya.D', issue: 'Мэдээлэл - Төлбөр - MBusiness Plus' },
    { d: '10/26', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Төхөөрөмж - ProPOS' },
    { d: '10/26', agent: 'Turmandakh.O', issue: 'Мэдээлэл - Эзэмшигч шилжүүлэх - Мбанк пос' },
    { d: '10/26', agent: 'Turmandakh.O', issue: 'Алдаа - Тохиргоо - Мбанк пос' },
    { d: '10/26', agent: 'Tugssaikhan.G', issue: 'Гэнэтийн доголдол - Шинэчлэл-3222 - ProPOS' },
    { d: '10/27', agent: 'Tugssaikhan.G', issue: 'Засвар - Борлуулалт - ProPOS' },
    { d: '10/27', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Татвар хүсэлт - MBusiness Plus' },
    { d: '10/27', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Бүтээгдэхүүн - T3 -DUO - MBusiness Plus' },
    { d: '10/28', agent: 'Turmandakh.O', issue: 'Мэдээлэл - Бүтээгдэхүүн - MBusiness Plus' },
    { d: '10/28', agent: 'Turmandakh.O', issue: 'Мэдээлэл - Эзэмшигч шилжүүлэх - MBusiness Plus' },
    { d: '10/28', agent: 'Tugssaikhan.G', issue: 'Төлбөрт үйлчилгээ - Шилжүүлэн суулгалт - 200 сервер - 100к - ProPOS' },
    { d: '10/28', agent: 'Zolbayr', issue: 'Засвар - Нэвтрэх хэсэг - ProPOS' },
    { d: '10/29', agent: 'Ganchimeg.A', issue: 'Алдаа - Борлуулалт - ProPOS' },
    { d: '10/29', agent: 'Tugssaikhan.G', issue: 'Мэдээлэл - Төлбөр - MBusiness Plus' },
    { d: '10/29', agent: 'Munkh-Orgil.B', issue: 'Төлбөрт үйлчилгээ - Шилжүүлэн суулгалт - ProPOS' },
    { d: '10/30', agent: 'Tugssaikhan.G', issue: 'Сургалт - Тооллого - MBusiness Plus' },
    { d: '10/30', agent: 'CRM-Temuulen', issue: 'Алдаа - Пос гэмтэл - Мбанк пос' },
    { d: '10/31', agent: 'Zolbayr', issue: 'Засвар - Нэвтрэх нэр - Нууц үг - Мбанк пос' },
    { d: '11/01', agent: 'CRM-Temuulen', issue: 'Алдаа - Мбанк пос' },
  ],
}

// W18: 2026.11.02–11.08 — 1,754 дуудлага · авсан 1,188 (67.7%) · 1,399 тикет · CSAT 4.68/5 (133 SMS).
// Эх сурвалж: "Дуудлагын төвийн тайлан 11 02–11 08.pdf". 7777-3444: 10 сек-ээс богино тасарсан ба шилжүүлгийн давхар бичлэгийг хассан.
// uniq = 908 давхцаагүй хэрэглэгч. callTransferred / missedUniq / prodSubcats — PDF-д байхгүй.
// Тикетийн статус: Шийдэгдсэн 1,346 + Шилжүүлсэн 24 + Харилцагчийг хүлээж байгаа 21 + Шийдэгдээгүй 8 = 1,399.
// levels — хэрэглэгчээс: Level 1 942 + Level 2 417 + Level 3 39 + P4 (Low) 1 = 1,399.
const RR: Agg = {
  uniq: 908, callTransferred: null as number | null, resolved: 1346, unresolved: 29, tkTransferred: 24, unresWaiting: 21,
  levels: mkLv([['Level 1',942],['Level 2',417],['Level 3',39],['P4 (Low)',1]]),
  // РД W1 — хэрэглэгчээс: 3 РД, 100% төлсөн (Zolbayr 2, Saranchimeg 1).
  rd: { label: '11.02 – 11.08', success: 3, paid: 3, agentsLabel: '11.02 – 11.08',
        agents: [{ n: 'Zolbayr', success: 2, paid: 2 }, { n: 'Saranchimeg', success: 1, paid: 1 }] },
  channels: mkCh([['Утсаар',1352],['Сошиал',45],['Дуудлагаар',2]]),
  products: mkPr([['MPLUS',755],['PROPOS',544],['MPOS',95],['Бусад',5]]),
  // "Засварын төрөл 3"-аар топ 10 (156 тикетэд бүртгээгүй). Ангиллын шошго (t) нь өмнөх долоо хоногуудын дэд ангиллаас таамагласан.
  issues: mkIs([
    ['Бүтээгдэхүүн',130,'Бүтээгдэхүүн'],['Пос',87,'Засвар'],
    ['Бараа бүртгэл',74,'Сургалт'],['Тооллого',71,'Сургалт'],
    ['Борлуулалт',70,'Сургалт'],['Сунгалт',51,'Мэдээлэл'],
    ['Нөхөж залгасан',51,'Мэдээлэл'],['Андуурсан дуудлага',49,'Мэдээлэл'],
    ['Тайлан',46,'Сургалт'],['Тохиргоо',42,'Тохиргоо'],
  ]),
  // PDF хуудас 12 — топ 10 асуудлын төлөв: [шийдсэн, хүлээгдэж/шийдээгүй, шилжүүлсэн]
  issueStatus: {
    'Бүтээгдэхүүн': [123,6,1], 'Пос': [87,0,0], 'Бараа бүртгэл': [69,1,4], 'Тооллого': [71,0,0], 'Борлуулалт': [70,0,0],
    'Сунгалт': [51,0,0], 'Нөхөж залгасан': [51,0,0], 'Андуурсан дуудлага': [48,0,1], 'Тайлан': [45,1,0], 'Тохиргоо': [40,1,1],
  },
  // 7777-3444 шугамын ажилтны хүснэгт (PDF 5–6): c = авсан дуудлага (нийт 1,155; + Mline шууд авсан 33 = 1,188),
  // tk = бүртгэсэн тикет (1,348), t = дундаж ярианы минут, r = SMS үнэлгээний дундаж оноо.
  agents: mkAg([
    ['Otgonbayar.L',   200, 217, 4.2, 4.70],
    ['Sumiya.D',       168, 181, 6.2, 4.93],
    ['Soyolzul.Ts',    131, 188, 4.9, 4.59],
    ['Tugssaikhan.G',  110, 125, 5.8, 4.94],
    ['Ganchimeg.A',    107, 134, 6.4, 4.50],
    ['CRM-Temuulen',   103, 99,  6.2, 4.00],
    ['Munkh-Orgil.B',  65,  93,  8.6, 4.29],
    ['Saranchimeg',    62,  64,  4.0, 5.00],
    ['Amanbol',        57,  54,  5.5, 4.29],
    ['Bymbatogtokh.T', 53,  65,  4.4, 5.00],
    ['Nayanjin',       41,  40,  5.3, 5.00],
    ['Zolbayr',        24,  24,  5.1, 5.00],
    ['Baasanjargal',   14,  18,  3.8, 4.75],
    ['Khaliunaa',      8,   3,   2.3, null],
    ['Khadaan',        6,   29,  4.4, null],
    ['Tsogbayar',      4,   5,   8.3, 5.00],
    ['Bayarsaikhan.E', 2,   9,   9.6, null],
  ]),
  recv: Q_RECV,
  // PDF хуудас 11 — бүтээгдэхүүн бүрийн топ асуудал (засварын төрөл 3), pct = тухайн бүтээгдэхүүний тикетэд эзлэх хувь.
  // Бусад 5 = Гэрэгэ 2, Mobile 2, Loan 1.
  prodIssues: [
    { prod: 'MPLUS', sub: 'шийдсэн 95.1% · нээлттэй 21 · шилжүүлсэн 16', cats: [
      { n: 'Бүтээгдэхүүн', pct: 12.2, c: 92 }, { n: 'Пос', pct: 11.5, c: 87 }, { n: 'Борлуулалт', pct: 5.8, c: 44 },
      { n: 'Буцаалт', pct: 4.5, c: 34 }, { n: 'Бараа бүртгэл', pct: 4.4, c: 33 }, { n: 'Төлбөр', pct: 4.2, c: 32 },
      { n: 'Ангилалгүй', pct: 12.6, c: 95 },
    ] },
    { prod: 'PROPOS', sub: 'шийдсэн 98.0% · нээлттэй 4 · шилжүүлсэн 7', cats: [
      { n: 'Сунгалт', pct: 9.4, c: 51 }, { n: 'Тооллого', pct: 8.1, c: 44 }, { n: 'Бараа бүртгэл', pct: 7.5, c: 41 },
      { n: 'Интеграци', pct: 6.3, c: 34 }, { n: 'Нөхөж залгасан', pct: 5.3, c: 29 }, { n: 'Андуурсан дуудлага', pct: 5.3, c: 29 },
      { n: 'Ангилалгүй', pct: 7.5, c: 41 },
    ] },
    { prod: 'MPOS', sub: 'шийдсэн 94.7% · нээлттэй 4 · шилжүүлсэн 1', cats: [
      { n: 'Бүтээгдэхүүн', pct: 18.9, c: 18 }, { n: 'Посын заавар', pct: 7.4, c: 7 }, { n: 'Тохиргоо', pct: 7.4, c: 7 },
      { n: 'Нэвтрэх нэр, нууц үг', pct: 6.3, c: 6 }, { n: 'Шугам шилжүүлэх', pct: 5.3, c: 5 }, { n: 'Андуурсан дуудлага', pct: 5.3, c: 5 },
      { n: 'Ангилалгүй', pct: 15.8, c: 15 },
    ] },
  ],
  // PDF хуудас 7 (Mline) ба 12 (хүлээлт 31 сек).
  mline: {
    direct: 45, directAns: 33, waitSec: 31, transferred: 126, transAns: 38, ok: 29,
    // PDF хуудас 8 — өдөр бүрээр. noDur: тэр өдрийн шилжүүлгийн бичлэгт ярианы хугацаа бүртгэгдээгүй (0% нь бодит биш байж болно).
    // rows[].daily — PDF хуудас 9 (өдөр бүрийн [шууд авсан, шилжиж ирсэн]); баганын нийлбэр хуудас 8-тай таарна.
    days: [
      { d: '2026-11-02', dir: 10, dirAns: 7, trans: 23, transAns: 0, ok: 0, noDur: true },
      { d: '2026-11-03', dir: 6, dirAns: 5, trans: 18, transAns: 9, ok: 7 },
      { d: '2026-11-04', dir: 9, dirAns: 8, trans: 19, transAns: 2, ok: 2 },
      { d: '2026-11-05', dir: 6, dirAns: 4, trans: 28, transAns: 0, ok: 0, noDur: true },
      { d: '2026-11-06', dir: 5, dirAns: 3, trans: 11, transAns: 0, ok: 0, noDur: true },
      { d: '2026-11-07', dir: 5, dirAns: 4, trans: 16, transAns: 16, ok: 12 },
      { d: '2026-11-08', dir: 4, dirAns: 2, trans: 11, transAns: 11, ok: 8 },
    ],
    rows: [
      { ext: '628', n: 'Turmandakh',     direct: 7, trans: 32, transAns: 4,  ok: 3, daily: [[0,1], [1,8], [3,8], [2,10], [1,5], null, null] },
      // 624/637/630/633/636 — хэрэглэгчийн зааснаар нэрийг засав (PDF-д 624 Золбаяр, 637 Цэнгүүн, 630 Бат-Эрдэнэ, 633/636 нэргүй байсан)
      { ext: '624', n: 'Tugsuu',         direct: 7, trans: 28, transAns: 17, ok: 13, daily: [null, [2,1], [1,3], [0,5], [1,2], [2,9], [1,8]] },
      { ext: '615', n: 'Unubold',        direct: 8, trans: 27, transAns: 5,  ok: 4, daily: [null, [2,9], [3,6], [2,9], [1,3], null, null] },
      { ext: '637', n: 'Togtokhoo',      direct: 4, trans: 13, transAns: 10, ok: 7, daily: [null, null, [1,2], [0,2], [0,1], [2,7], [1,1]] },
      { ext: '630', n: 'Khadaan',        direct: 3, trans: 13, transAns: 0,  ok: 0, daily: [[3,13], null, null, null, null, null, null] },
      { ext: '623', n: 'Soyolzul',       direct: 4, trans: 8,  transAns: 0,  ok: 0, daily: [[4,8], null, null, null, null, null, null] },
      { ext: '633', n: 'Saraa.Sumiya',   direct: 0, trans: 4,  transAns: 2,  ok: 2, daily: [null, null, null, [0,2], null, null, [0,2]] },
      { ext: '636', n: 'Zolbayr.U',      direct: 0, trans: 1,  transAns: 0,  ok: 0, daily: [[0,1], null, null, null, null, null, null] },
    ],
  },
}

// W19: 2026.11.09–11.15 — 1,696 дуудлага · авсан 1,101 (64.9%) · 1,272 тикет · CSAT 4.53/5 (113 хариу).
// Эх сурвалж: "Дуудлагын төвийн тайлан 11 09–11 15.pdf". missedUniq = 390 давтагдаагүй алдсан.
// Тикет: Шийдэгдсэн 1,217 + Шилжүүлсэн 26 + Харилцагчийг хүлээж байгаа 12 + Шийдэгдээгүй 17 = 1,272.
// channels — PDF-д зөвхөн хувь (98.7 / 1.1 / 0.2%) байгаа тул 1,272-оос тоолж гаргав.
const RS: Agg = {
  uniq: 1058, callTransferred: null as number | null, resolved: 1217, unresolved: 29, tkTransferred: 26, unresWaiting: 12, missedUniq: 390,
  // levels — хэрэглэгчээс: Level 1 757 + Level 2 470 + Level 3 44 + P1 (Critical) 1 = 1,272.
  levels: mkLv([['Level 1',757],['Level 2',470],['Level 3',44],['P1 (Critical)',1]]),
  // РД W2 — 2 долоо хоногийн ажилтны нийтээс W1-ийг хасаж гаргав (Zolbayr 5/4 − 2/2 = 3/2, Soyolzul.Ts 2/2, Saranchimeg 1/1 − 1/1 = 0).
  rd: { label: '11.09 – 11.15', success: 5, paid: 4, agentsLabel: '11.09 – 11.15',
        agents: [{ n: 'Zolbayr', success: 3, paid: 2 }, { n: 'Soyolzul.Ts', success: 2, paid: 2 }] },
  channels: mkCh([['Утсаар',1256],['Сошиал',14],['Дуудлагаар',2]]),
  products: mkPr([['MPLUS',647],['PROPOS',548],['MPOS',73],['Бусад',4]]),
  // PDF 14 — "Засварын төрөл 3"-аар топ 10 (107 тикетэд бүртгээгүй). Ангиллын шошго (t) таамаг.
  issues: mkIs([
    ['Бүтээгдэхүүн',104,'Бүтээгдэхүүн'],['Бараа бүртгэл',98,'Сургалт'],
    ['Борлуулалт',97,'Сургалт'],['Татвар',82,'Мэдээлэл'],
    ['Нөхөж залгасан',60,'Мэдээлэл'],['Пос',54,'Засвар'],
    ['Тооллого',44,'Сургалт'],['Тохиргоо',41,'Тохиргоо'],
    ['Андуурсан дуудлага',37,'Мэдээлэл'],['Сунгалт',37,'Мэдээлэл'],
  ]),
  issueStatus: {
    'Бүтээгдэхүүн': [95,6,3], 'Бараа бүртгэл': [96,1,1], 'Борлуулалт': [95,1,1], 'Татвар': [82,0,0], 'Нөхөж залгасан': [58,0,2],
    'Пос': [51,0,3], 'Тооллого': [44,0,0], 'Тохиргоо': [40,1,0], 'Андуурсан дуудлага': [37,0,0], 'Сунгалт': [36,0,1],
  },
  // PDF 7–8 (7777-3444): c = авсан (1,102), tk = бүртгэсэн тикет, t = дундаж яриа (мин), r = дундаж оноо.
  // Дуудлага аваагүй ч тикет бүртгэсэн 4 ажилтныг (PDF 10) c = 0-оор нэмэв → тикет нийт 1,272.
  agents: mkAg([
    ['Otgonbayar.L',   269, 293, 4.1,  4.91],
    ['Sumiya.D',       157, 186, 5.2,  4.60],
    ['Soyolzul.Ts',    113, 136, 5.0,  4.60],
    ['Tugssaikhan.G',  98,  128, 5.8,  5.00],
    ['CRM-Temuulen',   80,  68,  7.7,  4.33],
    ['Bymbatogtokh.T', 78,  85,  5.2,  4.50],
    ['Saranchimeg',    76,  88,  5.2,  5.00],
    ['Ganchimeg.A',    64,  74,  5.4,  3.33],
    ['Munkh-Orgil.B',  61,  73,  5.8,  4.20],
    ['Amanbol',        49,  45,  6.6,  3.50],
    ['Khaliunaa',      22,  0,   0.8,  4.00],
    ['Ariuntuul.G',    14,  35,  12.3, 4.00],
    ['Nayanjin',       13,  12,  5.4,  3.00],
    ['Zolbayr',        8,   10,  4.9,  5.00],
    ['Khadaan',        0,   24,  0,    null],
    ['Baasanjargal',   0,   8,   0,    null],
    ['Zolbayar.G',     0,   6,   0,    null],
    ['Munkhbolor',     0,   1,   0,    null],
  ]),
  // PDF 9–10 — ажилтан бүрийн топ 3 асуудлын төрөл (засварын төрөл 3).
  agentIssues: {
    'Otgonbayar.L': 'Тохиргоо 29 · Бүтээгдэхүүн 28 · Татвар 23',
    'Sumiya.D': 'Бараа бүртгэл 16 · Татвар 16 · Пос 14',
    'Soyolzul.Ts': 'Борлуулалт 31 · Бүтээгдэхүүн 9 · Бараа бүртгэл 8',
    'Tugssaikhan.G': 'Бүтээгдэхүүн 17 · Бараа бүртгэл 12 · Пос 9',
    'Saranchimeg': 'Борлуулалт 22 · Бүтээгдэхүүн 9 · Бараа бүртгэл 8',
    'Bymbatogtokh.T': 'Тооллого 7 · Бараа бүртгэл 7 · Нөхөж залгасан 6',
    'Ganchimeg.A': 'Татвар 21 · Бараа бүртгэл 5 · Бүтээгдэхүүн 4',
    'Munkh-Orgil.B': 'Борлуулалт 9 · Нөхөж залгасан 9 · Нэвтрэх хэсэг 7',
    'CRM-Temuulen': 'Бараа бүртгэл 10 · Бүтээгдэхүүн 10 · Тооллого 6',
    'Amanbol': 'Тооллого 7 · Төхөөрөмж 5 · Андуурсан дуудлага 3',
    'Ariuntuul.G': 'Нөхөж залгасан 15 · Принтер 2 · Буцаалт 2',
    'Khadaan': 'Бүтээгдэхүүн 7 · Нэвтрэх нэр, нууц үг 3 · Сим 1',
    'Nayanjin': 'Татвар 4 · Бараа бүртгэл 2 · Татан авалт 1',
    'Zolbayr': 'РД солих 1 · Бараа шилжүүлэг 1 · Сервер 1',
    'Baasanjargal': 'Бүтээгдэхүүн 3 · Ганцаарчилсан сургалт 1 · Гэрээтэй холбоотой 1',
    'Zolbayar.G': 'Шугам шилжүүлэх 2 · Андуурсан дуудлага 2 · Төлбөр 1',
    'Munkhbolor': 'Пос 1',
  },
  recv: R_RECV,
  // PDF 15 — бүтээгдэхүүн бүрийн топ асуудал. Бусад 4 = Loan 2, Гэрэгэ 2.
  prodIssues: [
    { prod: 'MPLUS', sub: 'шийдсэн 95.2% · нээлттэй 14 · шилжүүлсэн 17', cats: [
      { n: 'Бүтээгдэхүүн', pct: 12.5, c: 81 }, { n: 'Борлуулалт', pct: 8.5, c: 55 }, { n: 'Пос', pct: 8.3, c: 54 },
      { n: 'Бараа бүртгэл', pct: 7.3, c: 47 }, { n: 'Тооллого', pct: 4.5, c: 29 }, { n: 'Мбизнес апп', pct: 4.5, c: 29 },
      { n: 'Ангилалгүй', pct: 7.7, c: 50 },
    ] },
    { prod: 'PROPOS', sub: 'шийдсэн 97.1% · нээлттэй 13 · шилжүүлсэн 3', cats: [
      { n: 'Татвар', pct: 14.2, c: 78 }, { n: 'Бараа бүртгэл', pct: 9.3, c: 51 }, { n: 'Борлуулалт', pct: 7.7, c: 42 },
      { n: 'Сунгалт', pct: 6.8, c: 37 }, { n: 'Нөхөж залгасан', pct: 6.0, c: 33 }, { n: 'Нэвтрэх хэсэг', pct: 4.0, c: 22 },
      { n: 'Ангилалгүй', pct: 7.7, c: 42 },
    ] },
    { prod: 'MPOS', sub: 'шийдсэн 89.0% · нээлттэй 2 · шилжүүлсэн 6', cats: [
      { n: 'Цаас бүртгэл', pct: 11.0, c: 8 }, { n: 'Нэвтрэх нэр, нууц үг', pct: 8.2, c: 6 }, { n: 'Бүтээгдэхүүн', pct: 8.2, c: 6 },
      { n: 'Мбизнес апп', pct: 6.8, c: 5 }, { n: 'Пос гэмтэл', pct: 6.8, c: 5 }, { n: 'Тохиргоо', pct: 6.8, c: 5 },
      { n: 'Ангилалгүй', pct: 15.1, c: 11 },
    ] },
  ],
  // PDF 20–24 (Mline). Өдрийн "амжилттай" задаргаа байхгүй (ok-гүй). noDur — 11/09, 11/11, 11/12 (49 бичлэг).
  mline: {
    direct: 23, directAns: 18, waitSec: 33, transferred: 75, transAns: 26, ok: 21,
    days: [
      { d: '2026-11-09', dir: 3, dirAns: 2, trans: 19, transAns: 1, noDur: true },
      { d: '2026-11-10', dir: 5, dirAns: 3, trans: 0,  transAns: 0 },
      { d: '2026-11-11', dir: 5, dirAns: 4, trans: 28, transAns: 0, noDur: true },
      { d: '2026-11-12', dir: 5, dirAns: 5, trans: 3,  transAns: 0, noDur: true },
      { d: '2026-11-13', dir: 3, dirAns: 2, trans: 7,  transAns: 7 },
      { d: '2026-11-14', dir: 1, dirAns: 1, trans: 7,  transAns: 7 },
      { d: '2026-11-15', dir: 1, dirAns: 1, trans: 11, transAns: 11 },
    ],
    rows: [
      { ext: '637', n: 'Togtokhoo',    direct: 4, trans: 20, transAns: 14, ok: 12, daily: [[0,2], null, [1,3], [1,1], [2,4], [0,4], [0,6]] },
      { ext: '630', n: 'Khadaan',      direct: 5, trans: 19, transAns: 0,  ok: 0,  daily: [[1,8], null, [1,10], [3,1], null, null, null] },
      { ext: '624', n: 'Tugsuu',       direct: 2, trans: 12, transAns: 5,  ok: 5,  daily: [[1,5], null, [0,2], null, null, null, [1,5]] },
      { ext: '636', n: 'Zolbayr.U',    direct: 1, trans: 9,  transAns: 1,  ok: 1,  daily: [[0,1], null, [1,8], null, null, null, null] },
      { ext: '628', n: 'Turmandakh',   direct: 3, trans: 7,  transAns: 0,  ok: 0,  daily: [[0,3], [3,0], [0,4], null, null, null, null] },
      { ext: '633', n: 'Saraa.Sumiya', direct: 3, trans: 5,  transAns: 3,  ok: 1,  daily: [null, null, [1,1], [1,1], null, [1,3], null] },
      { ext: '623', n: 'Soyolzul',     direct: 0, trans: 3,  transAns: 3,  ok: 2,  daily: [null, null, null, null, [0,3], null, null] },
      { ext: '615', n: 'Unubold',      direct: 0, trans: 0,  transAns: 0,  ok: 0,  daily: [null, null, null, null, null, null, null] },
    ],
  },
}


// W20: 2026.11.16–11.22 — 1,342 дуудлага (queue) · авсан 1,058 · 1,222 тикет · CSAT 4.65/5 (111 үнэлгээ).
// Эх сурвалж: "Дуудлагын төв — 7 хоногийн тайлан.pdf". uniq = 707. Хүлээлт: авсан 26 сек, тасалсан 100 сек; яриа 4.9 мин.
// Тикет: Шийдэгдсэн 1,166 + Шийдэгдээгүй 7 + Харилцагчийг хүлээж буй 20 + Шилжүүлсэн 29 = 1,222.
// Хүсэлтийн төрөл (засварын төрөл 2, PDF 8): Мэдээлэл 586 · Сургалт 242 · Засвар 197 · Алдаа 96 · Ангилаагүй 42 ·
//   Төлбөрт үйлчилгээ 21 · Санал хүсэлт 15 · Гомдол 10 (бусад 12).
const RT: Agg = {
  uniq: 707, callTransferred: null as number | null, resolved: 1166, unresolved: 27, tkTransferred: 29, unresWaiting: 20,
  // PDF 9 — ач холбогдлын түвшин (1,222). levelInfo = төлөв (PDF 9) + түвшин тус бүрийн топ асуудал (PDF 10).
  levels: mkLv([['Level 1',819],['Level 2',375],['Level 3',24],['P1 / P2',4]]),
  levelInfo: {
    'Level 1': { sub: 'шийдвэрлэлт 96.9% · ✓794 · ⏳13 · ↗12' },
    'Level 2': { sub: 'шийдвэрлэлт 94.1% · ✓353 · ✗4 · ⏳5 · ↗13' },
    'Level 3': { sub: 'шийдвэрлэлт 62.5% · ✓15 · ✗3 · ⏳2 · ↗4' },
    'P1 / P2': { sub: 'Critical / High · бүгд Гэрэгэ · шийдвэрлэлт 100%' },
  },
  channels: mkCh([['Утсаар',1200],['Сошиал',18],['Дуудлагаар',4]]),
  products: mkPr([['MPLUS',692],['PROPOS',410],['MPOS',113],['Бусад',7]]),  // Бусад = Гэрэгэ 4 + Mobile 3
  // PDF 9 — топ 10 (засварын төрөл 3 · бүтээгдэхүүн), 610 тикет. Ангиллын шошго (t) таамаг.
  issues: mkIs([
    ['Бүтээгдэхүүн · MBPlus',153,'Бүтээгдэхүүн'],['Пос · MBPlus',68,'Засвар'],
    ['Нөхөж залгасан · Pro',60,'Мэдээлэл'],['Бараа бүртгэл · MBPlus',57,'Сургалт'],
    ['Борлуулалт · MBPlus',53,'Сургалт'],['Мэдээлэл · MBPlus',50,'Мэдээлэл'],
    ['Шугам шилжүүлэх · Pro',50,'Мэдээлэл'],['Мбизнес апп · MBPlus',45,'Мэдээлэл'],
    ['Сунгалт · Pro',37,'Мэдээлэл'],['Тохиргоо · Pro',37,'Тохиргоо'],
  ]),
  // [шийдсэн, шийдээгүй + хүлээж буй, шилжүүлсэн]
  issueStatus: {
    'Бүтээгдэхүүн · MBPlus': [146,7,0], 'Пос · MBPlus': [65,1,2], 'Нөхөж залгасан · Pro': [60,0,0], 'Бараа бүртгэл · MBPlus': [54,2,1],
    'Борлуулалт · MBPlus': [51,2,0], 'Мэдээлэл · MBPlus': [47,1,2], 'Шугам шилжүүлэх · Pro': [49,0,1], 'Мбизнес апп · MBPlus': [44,1,0],
    'Сунгалт · Pro': [36,0,1], 'Тохиргоо · Pro': [37,0,0],
  },
  // PDF 11 — бүтээгдэхүүн тус бүрийн топ 8 асуудал (засварын төрөл 3), pct = тухайн бүтээгдэхүүний тикетэд эзлэх хувь.
  // Шилжүүлсэн — PDF 13 (MBPlus 22, MPos 5, Pro 2). Гэрэгэ 4, Mobile 3 = Бусад.
  prodIssues: [
    { prod: 'MPLUS', sub: 'шийдвэрлэлт 94.7% · L1 478 · L2 198 · L3 16 · шилжүүлсэн 22', cats: [
      { n: 'Бүтээгдэхүүн', pct: 16.2, c: 112 }, { n: 'Пос', pct: 9.8, c: 68 }, { n: 'Борлуулалт', pct: 5.1, c: 35 },
      { n: 'Бараа бүртгэл', pct: 4.5, c: 31 }, { n: 'Мэдээлэл', pct: 4.3, c: 30 }, { n: 'Тайлан', pct: 4.0, c: 28 },
      { n: 'Мбизнес апп', pct: 3.9, c: 27 }, { n: 'Нөхөж залгасан', pct: 3.8, c: 26 },
    ] },
    { prod: 'PROPOS', sub: 'шийдвэрлэлт 97.3% · L1 249 · L2 155 · L3 6 · шилжүүлсэн 2', cats: [
      { n: 'Сунгалт', pct: 9.0, c: 37 }, { n: 'Нөхөж залгасан', pct: 7.6, c: 31 }, { n: 'Принтер', pct: 7.6, c: 31 },
      { n: 'Бараа бүртгэл', pct: 6.3, c: 26 }, { n: 'Андуурсан дуудлага', pct: 6.1, c: 25 }, { n: 'Интернет', pct: 5.6, c: 23 },
      { n: 'Шугам шилжүүлэх', pct: 5.6, c: 23 }, { n: 'Дахин суурилуулалт', pct: 4.6, c: 19 },
    ] },
    { prod: 'MPOS', sub: 'шийдвэрлэлт 92.9% · L1 89 · L2 22 · L3 2 · шилжүүлсэн 5', cats: [
      { n: 'Бүтээгдэхүүн', pct: 20.4, c: 23 }, { n: 'Мбизнес апп', pct: 15.9, c: 18 }, { n: 'Мэдээлэл', pct: 8.8, c: 10 },
      { n: 'Нэвтрэх нэр / нууц үг', pct: 8.8, c: 10 }, { n: 'Шугам шилжүүлэх', pct: 6.2, c: 7 }, { n: 'Тохиргоо', pct: 5.3, c: 6 },
      { n: 'Цаас бүртгэл', pct: 5.3, c: 6 }, { n: 'Пос гэмтэл', pct: 3.5, c: 4 },
    ] },
  ],
  // PDF 5–6: c = авсан (нийт 1,096 — Business loan 38 орсон: Bayarmaa.T, Bayarmaa.N), tk = бүртгэсэн (1,222), t = яриа, r = оноо.
  agents: mkAg([
    ['Otgonbayar.L',    165, 196, 4.4,  4.82],
    ['Sumiya.D',        160, 167, 5.5,  4.00],
    ['Tugssaikhan.G',   147, 161, 4.3,  4.75],
    ['Ganchimeg.A',     126, 154, 7.1,  4.91],
    ['Ariuntuul.G',     118, 79,  3.8,  4.33],
    ['Saranchimeg',     96,  95,  3.1,  4.91],
    ['Bymbatogtokh.T',  69,  84,  4.4,  5.00],
    ['CRM-Temuulen',    65,  78,  5.1,  4.00],
    ['Bayarmaa.T',      37,  9,   2.9,  5.00],
    ['Amanbol',         33,  32,  11.0, 4.75],
    ['Bayarmaa.N',      24,  4,   3.1,  null],
    ['Khaliunaa',       17,  6,   2.6,  null],
    ['Baasanjargal',    17,  24,  2.2,  5.00],
    ['Zolbayr',         12,  28,  10.0, 5.00],
    ['Bayarsaikhan.E',  8,   12,  4.5,  5.00],
    ['Munkh-Orgil.B',   2,   0,   0.3,  5.00],
    ['Zolbayar.G',      0,   79,  0.0,  null],
    ['Khadaan',         0,   10,  0.0,  null],
    ['Munkhbolor',      0,   3,   0.0,  null],
    ['Bujinlkham.T',    0,   1,   0.0,  null],
  ]),
  // Ажилтны дэд мөр: шийдвэрлэлт (шийдэгдсэн ÷ бүртгэсэн), тикет ÷ дуудлага, шилжүүлсэн тикет.
  agentIssues: {
    'Otgonbayar.L': 'шийдвэрлэлт 97.4% · тикет/дуудлага 119%',
    'Sumiya.D': 'шийдвэрлэлт 99.4% · тикет/дуудлага 104%',
    'Tugssaikhan.G': 'шийдвэрлэлт 90.7% · тикет/дуудлага 110% · шилжүүлсэн 3',
    'Ganchimeg.A': 'шийдвэрлэлт 98.7% · тикет/дуудлага 122% · шилжүүлсэн 1',
    'Ariuntuul.G': 'шийдвэрлэлт 94.9% · тикет/дуудлага 67% · шилжүүлсэн 4',
    'Saranchimeg': 'шийдвэрлэлт 100% · тикет/дуудлага 99%',
    'Bymbatogtokh.T': 'шийдвэрлэлт 98.8% · тикет/дуудлага 122%',
    'CRM-Temuulen': 'шийдвэрлэлт 100% · тикет/дуудлага 120%',
    'Bayarmaa.T': 'шийдвэрлэлт 55.6% · тикет/дуудлага 24% · шилжүүлсэн 3',
    'Amanbol': 'шийдвэрлэлт 87.5% · тикет/дуудлага 97% · шилжүүлсэн 2',
    'Bayarmaa.N': 'шийдвэрлэлт 25.0% · тикет/дуудлага 17% · шилжүүлсэн 3',
    'Khaliunaa': 'шийдвэрлэлт 66.7% · тикет/дуудлага 35% · шилжүүлсэн 2',
    'Baasanjargal': 'шийдвэрлэлт 100% · тикет/дуудлага 141%',
    'Zolbayr': 'шийдвэрлэлт 92.9% · тикет/дуудлага 233% · шилжүүлсэн 1',
    'Bayarsaikhan.E': 'шийдвэрлэлт 41.7% · тикет/дуудлага 150% · шилжүүлсэн 6',
    'Zolbayar.G': 'шийдвэрлэлт 97.5%',
    'Khadaan': 'шийдвэрлэлт 90.0% · шилжүүлсэн 1',
    'Munkhbolor': 'шийдвэрлэлт 0% · шилжүүлсэн 3',
    'Bujinlkham.T': 'шийдвэрлэлт 100%',
  },
  // PDF 16–19 (M-line). Ажилтны нэрийг хэрэглэгчийн өмнө заасан дотуур дугаараар (PDF: 624 Золбаяр, 636 Золбаяр.О,
  // 630 Бат-Эрдэнэ, 633 Хадаан). ok = шууд авсан + яриа бүртгэгдсэн шилжүүлэг (W18–W19-ийн "24ц дахин залгаагүй"-гээс өөр).
  // rows[].daily — PDF 19, зөвхөн өдрийн нийт (шууд + шилж.). 11/17-ны 23 шилжүүлгийн яриа 0 сек бүртгэгдсэн (noDur).
  mline: {
    direct: 29, directAns: 23, waitSec: 13, transferred: 131, transAns: 108, ok: 131,
    okLabel: 'нийт 160-ийн 81.9% · шууд авсан + яриа бүртгэгдсэн шилжүүлэг',
    note: 'Авсан = ярианы хугацаа > 0 · Амжилттай = шууд авсан + яриа бүртгэгдсэн шилжүүлэг · Шууд 6 аваагүй (тасалсан 3, timeout 3) · дундаж яриа 4.2 мин, нийт 9.1 цаг · 11/17-ны 23 шилжүүлгийн яриа 0 сек бүртгэгдсэн (системийн алдаа байж болзошгүй)',
    days: [
      { d: '2026-11-16', dir: 6, dirAns: 5, trans: 19, transAns: 19, ok: 24 },
      { d: '2026-11-17', dir: 5, dirAns: 5, trans: 23, transAns: 0, ok: 5, noDur: true },
      { d: '2026-11-18', dir: 4, dirAns: 1, trans: 35, transAns: 35, ok: 36 },
      { d: '2026-11-19', dir: 4, dirAns: 4, trans: 23, transAns: 23, ok: 27 },
      { d: '2026-11-20', dir: 7, dirAns: 6, trans: 21, transAns: 21, ok: 27 },
      { d: '2026-11-21', dir: 2, dirAns: 2, trans: 4,  transAns: 4, ok: 6 },
      { d: '2026-11-22', dir: 1, dirAns: 0, trans: 6,  transAns: 6, ok: 6 },
    ],
    rows: [
      { ext: '624', n: 'Tugsuu',       direct: 11, trans: 67, transAns: 55, ok: 66, daily: [9, 14, 9, 16, 23, 3, 4] },
      { ext: '636', n: 'Zolbayr.U',    direct: 1,  trans: 22, transAns: 15, ok: 16, daily: [2, 8, 11, 2, null, null, null] },
      { ext: '637', n: 'Togtokhoo',    direct: 5,  trans: 15, transAns: 15, ok: 20, daily: [6, null, 12, 2, null, null, null] },
      { ext: '630', n: 'Khadaan',      direct: 2,  trans: 11, transAns: 9,  ok: 11, daily: [4, 3, 4, 2, null, null, null] },
      { ext: '628', n: 'Turmandakh',   direct: 2,  trans: 9,  transAns: 7,  ok: 9,  daily: [2, 3, null, 2, 4, null, null] },
      { ext: '633', n: 'Saraa.Sumiya', direct: 2,  trans: 7,  transAns: 7,  ok: 9,  daily: [1, null, null, 3, null, 3, 2] },
    ],
  },
  recv: S_RECV,
  recvLabels: { unres: 'ШИЙДЭГДЭЭГҮЙ + ХҮЛЭЭЖ БУЙ', wait: 'ШИЛЖҮҮЛСЭН' },
  // РД W3 — "RD_solih_(11.16-11.22).pdf" №10: Уран хас, 11/23-нд шийдсэн (тайлангийн хугацааны дараах өдөр), төлсөн.
  rd: { label: '11.16 – 11.22', success: 1, paid: 1, agentsLabel: '11.16 – 11.22',
        agents: [{ n: 'Zolbayr', success: 1, paid: 1 }] },
  recvNote: 'Тикет бүртгэсэн ажилтнаар: ✗ = шийдэгдээгүй 7 + харилцагчийг хүлээж буй 20, ↗ = өөрөө шилжүүлсэн 29. Шилжүүлсэн тикетийг хүлээн авсан: Э.Баярсайхан 8 · П.Ууганхүү 4 · И.Юмжирдулам 4 · Г.Дэлгэрэх 3 · Э.Хадаан, Х.Цэнгүүн, Д.Сумъяа, Т.Өнөболд, Г.Золбаяр, П.Долгор, О.Төрмандах тус бүр 2 · бусад 7 хүн 1.',
}

// W21: 2026.11.23–11.29 — 1,585 дуудлага (queue) · авсан 1,131 · 1,360 тикет · CSAT 4.51/5 (108 үнэлгээ).
// Эх сурвалж: "Дуудлагын төв — 11 23–11 29 тайлан.pdf". uniq = 821. Хүлээлт 30 сек · яриа 4.9 мин · эргэн холбогдол 57 / 172.
// Тикет: Шийдэгдсэн 1,230 + Шийдэгдээгүй 21 + Харилцагчийг хүлээж буй 28 + Шилжүүлсэн 81 = 1,360.
// Эх сурвалж (шинэчилсэн): "Дуудлагын төв — 11 23–11 29 тайлан1.pdf" (20 хуудас: түвшин, бүтээгдэхүүний асуудал, гомдол нэмэгдсэн).
const RU: Agg = {
  uniq: 821, callTransferred: null as number | null, resolved: 1230, unresolved: 49, tkTransferred: 81, unresWaiting: 28,
  // PDF 9 — ач холбогдлын түвшин (1,360). levelInfo = төлөв (✓ шийдсэн · ✗ шийдээгүй · ⏳ хүлээж буй · ↗ шилжүүлсэн).
  levels: mkLv([['Level 1',870],['Level 2',443],['Level 3',43],['P1 / P2 / P4',4]]),
  levelInfo: {
    'Level 1': { sub: 'шийдвэрлэлт 91.0% · ✓792 · ✗12 · ⏳23 · ↗43' },
    'Level 2': { sub: 'шийдвэрлэлт 92.1% · ✓408 · ✗9 · ⏳3 · ↗23' },
    'Level 3': { sub: 'шийдвэрлэлт 65.1% · ✓28 · ⏳2 · ↗13 (30% шилжсэн)' },
    'P1 / P2 / P4': { sub: 'бүгд Гэрэгэ · P1 1 · P2 1 · P4 2 · ✓2 · ↗2' },
  },
  // PDF 8 — тикетийн ангилал (засварын төрөл 2); бусад цөөн ангилал 23 ороогүй.
  reqTypes: [{ n: 'Мэдээлэл', v: 649 }, { n: 'Засвар', v: 243 }, { n: 'Сургалт', v: 234 }, { n: 'Алдаа', v: 125 }, { n: 'Төлбөрт үйлчилгээ', v: 28 }, { n: 'Ангилаагүй', v: 24 }, { n: 'Гомдол', v: 21 }, { n: 'Гэнэтийн доголдол', v: 13 }],
  channels: mkCh([['Утсаар',1304],['Сошиал',46],['Дуудлагаар',8],['Care',2]]),
  products: mkPr([['MPLUS',894],['PROPOS',369],['MPOS',87],['Бусад',10]]),  // Бусад = Гэрэгэ 7 + Loan 2 + Mobile 1
  // PDF 9 — топ 10 (засварын төрөл 3 · бүтээгдэхүүн), 719 тикет. Ангиллын шошго (t) таамаг.
  issues: mkIs([
    ['Бүтээгдэхүүн · MBPlus',170,'Бүтээгдэхүүн'],['Төлбөр · MBPlus',103,'Санхүү'],
    ['Бараа бүртгэл · MBPlus',67,'Сургалт'],['Пос · MBPlus',63,'Засвар'],
    ['Борлуулалт · MBPlus',62,'Сургалт'],['Тооллого · Pro',57,'Сургалт'],
    ['Тохиргоо · MBPlus',55,'Тохиргоо'],['Сунгалт · Pro',49,'Мэдээлэл'],
    ['Мэдээлэл · MBPlus',49,'Мэдээлэл'],['Мбизнес апп · MBPlus',44,'Мэдээлэл'],
  ]),
  // [шийдсэн, шийдээгүй + хүлээж буй, шилжүүлсэн]
  issueStatus: {
    'Бүтээгдэхүүн · MBPlus': [154,10,6], 'Төлбөр · MBPlus': [88,6,9], 'Бараа бүртгэл · MBPlus': [64,1,2], 'Пос · MBPlus': [58,1,4],
    'Борлуулалт · MBPlus': [59,1,2], 'Тооллого · Pro': [56,1,0], 'Тохиргоо · MBPlus': [53,1,1], 'Сунгалт · Pro': [45,2,2],
    'Мэдээлэл · MBPlus': [48,0,1], 'Мбизнес апп · MBPlus': [40,1,3],
  },
  // PDF 5–6: c = авсан (Business loan орсон: Bayarmaa.T, Bayarmaa.N), tk = бүртгэсэн (1,360), t = яриа, r = оноо.
  agents: mkAg([
    ['Otgonbayar.L',    223, 231, 4.0,  4.50],
    ['Tugssaikhan.G',   194, 202, 4.8,  4.16],
    ['Ganchimeg.A',     160, 209, 7.2,  4.93],
    ['CRM-Temuulen',    136, 102, 4.4,  4.69],
    ['Ariuntuul.G',     129, 125, 5.0,  4.71],
    ['Bymbatogtokh.T',  83,  86,  4.4,  5.00],
    ['Saranchimeg',     76,  79,  3.8,  4.40],
    ['Amanbol',         43,  41,  6.8,  4.00],
    ['Baasanjargal',    24,  22,  6.3,  1.00],
    ['Bayarmaa.N',      22,  0,   3.4,  null],
    ['Bayarmaa.T',      20,  14,  1.6,  null],
    ['Soyolzul.Ts',     15,  96,  3.5,  null],
    ['Zolbayr',         13,  13,  6.0,  null],
    ['Khadaan',         12,  14,  1.2,  null],
    ['Bayarsaikhan.E',  9,   8,   6.3,  null],
    ['Khaliunaa',       6,   3,   3.7,  null],
    ['Zolbayar.G',      0,   99,  0.0,  null],
    ['Munkhbolor',      0,   8,   0.0,  null],
    ['Delgerekh.G',     0,   3,   0.0,  null],
    ['Sumiya.D',        0,   2,   0.0,  null],
    ['Tsogbayar',       0,   2,   0.0,  null],
    ['Bujinlkham.T',    0,   1,   0.0,  null],
  ]),
  // Ажилтны дэд мөр: шийдвэрлэлт (шийдэгдсэн ÷ бүртгэсэн), тикет ÷ дуудлага, шилжүүлсэн тикет.
  agentIssues: {
    'Otgonbayar.L': 'шийдвэрлэлт 92.6% · тикет/дуудлага 104% · шилжүүлсэн 7',
    'Tugssaikhan.G': 'шийдвэрлэлт 84.7% · тикет/дуудлага 104% · шилжүүлсэн 14',
    'Ganchimeg.A': 'шийдвэрлэлт 98.1% · тикет/дуудлага 131% · шилжүүлсэн 3',
    'CRM-Temuulen': 'шийдвэрлэлт 93.1% · тикет/дуудлага 75% · шилжүүлсэн 6',
    'Ariuntuul.G': 'шийдвэрлэлт 91.2% · тикет/дуудлага 97% · шилжүүлсэн 9',
    'Bymbatogtokh.T': 'шийдвэрлэлт 96.5% · тикет/дуудлага 104% · шилжүүлсэн 3',
    'Saranchimeg': 'шийдвэрлэлт 96.2% · тикет/дуудлага 104% · шилжүүлсэн 2',
    'Amanbol': 'шийдвэрлэлт 92.7% · тикет/дуудлага 95% · шилжүүлсэн 3',
    'Baasanjargal': 'шийдвэрлэлт 86.4% · тикет/дуудлага 92% · шилжүүлсэн 2',
    'Bayarmaa.N': 'тикет/дуудлага 0% · тикет бүртгээгүй',
    'Bayarmaa.T': 'шийдвэрлэлт 35.7% · тикет/дуудлага 70% · шилжүүлсэн 5',
    'Soyolzul.Ts': 'шийдвэрлэлт 95.8% · тикет/дуудлага 640% · шилжүүлсэн 4',
    'Zolbayr': 'шийдвэрлэлт 53.8% · тикет/дуудлага 100% · шилжүүлсэн 3',
    'Khadaan': 'шийдвэрлэлт 50.0% · тикет/дуудлага 117%',
    'Bayarsaikhan.E': 'шийдвэрлэлт 50.0% · тикет/дуудлага 89% · шилжүүлсэн 3',
    'Khaliunaa': 'шийдвэрлэлт 66.7% · тикет/дуудлага 50%',
    'Zolbayar.G': 'шийдвэрлэлт 91.9% · шилжүүлсэн 8',
    'Munkhbolor': 'шийдвэрлэлт 12.5% · шилжүүлсэн 7',
    'Delgerekh.G': 'шийдвэрлэлт 100%',
    'Sumiya.D': 'шийдвэрлэлт 0% · шилжүүлсэн 2',
    'Tsogbayar': 'шийдвэрлэлт 100%',
    'Bujinlkham.T': 'шийдвэрлэлт 100%',
  },
  // M-line — "M-line дуудлага — 11 23–11 29.pdf". Hold / Call time багана байхгүй тул хүлээлт (waitSec = 0 → "—") ба яриа тооцоогүй;
  // шилжүүлснээс авсан = 113 / 121 (хэрэглэгчээс; аваагүй 8 нь 628 дугаар дээр — 7 нь 11/26, 1-ийн өдөр тодорхойгүй). ok = шууд авсан + шилжүүлснээс авсан (W20-тэй адил).
  // Нэр — хэрэглэгчийн өмнө заасан дотуур дугаараар (PDF: 624 Золбаяр, 633 Хадаан, 630 Бат-Эрдэнэ, 636 Золбаяр.О). daily = [шууд авсан, шилж.].
  mline: {
    direct: 35, directAns: 24, waitSec: 0, transferred: 121, transAns: 113, ok: 137,
    okLabel: 'нийт 156-ийн 87.8% · ажилтанд холбогдсон',
    note: 'Шууд 11 аваагүй (тасалсан 6, timeout 5), аль ч дугаарт хуваарилагдаагүй · шилжүүлсэн 121-ээс 113 авсан (аваагүй 8 — 628 дугаар) · Hold / Call time файлд байхгүй тул хүлээлт, яриа тооцоогүй · 11/23-ны бүртгэл 11:51-ээс',
    days: [
      { d: '2026-11-23', dir: 2,  dirAns: 2, trans: 14, transAns: 14, ok: 16 },
      { d: '2026-11-24', dir: 6,  dirAns: 4, trans: 26, transAns: 26, ok: 30 },
      { d: '2026-11-25', dir: 12, dirAns: 9, trans: 30, transAns: 30, ok: 39 },
      { d: '2026-11-26', dir: 1,  dirAns: 1, trans: 12, transAns: 5,  ok: 6 },   // 628 дээр 7 аваагүй (09:05–13:31)
      { d: '2026-11-27', dir: 4,  dirAns: 4, trans: 21, transAns: 21, ok: 25 },
      { d: '2026-11-28', dir: 6,  dirAns: 2, trans: 8,  transAns: 8,  ok: 10 },
      { d: '2026-11-29', dir: 4,  dirAns: 2, trans: 10, transAns: 10, ok: 12 },
    ],
    rows: [
      { ext: '624', n: 'Tugsuu',       direct: 13, trans: 41, transAns: 41, ok: 54, daily: [[1,9], [2,8], [7,12], null, [3,12], null, null] },
      { ext: '623', n: 'Soyolzul',     direct: 5,  trans: 32, transAns: 32, ok: 37, daily: [[1,5], [2,13], [1,6], [1,0], [0,8], null, null] },
      { ext: '633', n: 'Saraa.Sumiya', direct: 4,  trans: 21, transAns: 21, ok: 25, daily: [null, null, null, [0,5], null, [2,6], [2,10]] },
      { ext: '628', n: 'Turmandakh',   direct: 0,  trans: 12, transAns: 4,  ok: 4,  daily: [null, [0,3], [0,1], [0,7], [0,1], null, null] },
      { ext: '637', n: 'Togtokhoo',    direct: 0,  trans: 8,  transAns: 8,  ok: 8,  daily: [null, [0,1], [0,5], null, null, [0,2], null] },
      { ext: '630', n: 'Khadaan',      direct: 1,  trans: 5,  transAns: 5,  ok: 6,  daily: [null, null, [1,5], null, null, null, null] },
      { ext: '636', n: 'Zolbayr.U',    direct: 1,  trans: 1,  transAns: 1,  ok: 2,  daily: [null, null, [0,1], null, [1,0], null, null] },
      { ext: '627', n: 'Тодорхойгүй',  direct: 0,  trans: 1,  transAns: 1,  ok: 1,  daily: [null, [0,1], null, null, null, null, null] },
    ],
  },
  // PDF 11 — бүтээгдэхүүн тус бүрийн топ 8 асуудал (засварын төрөл 3), pct = тухайн бүтээгдэхүүний тикетэд эзлэх хувь.
  prodIssues: [
    { prod: 'MPLUS', sub: 'шийдвэрлэлт 89.4% · L1 574 · L2 287 · L3 33 · шилжүүлсэн 63', cats: [
      { n: 'Бүтээгдэхүүн', pct: 14.5, c: 130 },
      { n: 'Төлбөр', pct: 11.5, c: 103 },
      { n: 'Пос', pct: 7.0, c: 63 },
      { n: 'Бараа бүртгэл', pct: 5.5, c: 49 },
      { n: 'Борлуулалт', pct: 5.5, c: 49 },
      { n: 'Тохиргоо', pct: 4.5, c: 40 },
      { n: 'Мэдээлэл', pct: 3.9, c: 35 },
      { n: 'Мбизнес апп', pct: 3.5, c: 31 },
    ] },
    { prod: 'PROPOS', sub: 'шийдвэрлэлт 93.2% · L1 225 · L2 134 · L3 10 · шилжүүлсэн 11', cats: [
      { n: 'Сунгалт', pct: 13.3, c: 49 },
      { n: 'Тооллого', pct: 8.9, c: 33 },
      { n: 'Принтер', pct: 6.0, c: 22 },
      { n: 'Бүтээгдэхүүн', pct: 6.0, c: 22 },
      { n: 'Бараа бүртгэл', pct: 4.9, c: 18 },
      { n: 'РД солих -200к', pct: 4.9, c: 18 },
      { n: 'Борлуулалт', pct: 3.5, c: 13 },
      { n: 'Интернет', pct: 3.5, c: 13 },
    ] },
    { prod: 'MPOS', sub: 'шийдвэрлэлт 90.8% · L1 65 · L2 22 · шилжүүлсэн 5', cats: [
      { n: 'Бүтээгдэхүүн', pct: 20.7, c: 18 },
      { n: 'Мбизнес апп', pct: 14.9, c: 13 },
      { n: 'Нэвтрэх нэр / нууц үг', pct: 11.5, c: 10 },
      { n: 'Шугам шилжүүлэх', pct: 11.5, c: 10 },
      { n: 'Цаас бүртгэл', pct: 5.7, c: 5 },
      { n: 'Тохиргоо', pct: 4.6, c: 4 },
      { n: 'Зээл', pct: 3.4, c: 3 },
      { n: 'Пос шимтгэл', pct: 3.4, c: 3 },
    ] },
  ],
  // PDF 13 — шийдэгдээгүй 21 + хүлээж буй 28 + шилжүүлсэн 81 = 130, асуудлын төрлөөр.
  openByType: [
    { n: 'Бүтээгдэхүүн', u: 4, w: 6, t: 6 },
    { n: 'Төлбөр', u: 3, w: 3, t: 9 },
    { n: 'Төхөөрөмж', u: 0, w: 4, t: 7 },
    { n: 'Гомдол', u: 0, w: 3, t: 5 },
    { n: 'Тайлан', u: 4, w: 0, t: 2 },
    { n: 'РД солих', u: 0, w: 2, t: 3 },
    { n: 'Буцаалт', u: 0, w: 0, t: 5 },
    { n: 'Пос', u: 0, w: 1, t: 4 },
    { n: 'Сунгалт', u: 2, w: 0, t: 2 },
    { n: 'Мбизнес апп', u: 1, w: 0, t: 3 },
    { n: 'Бусад 34 төрөл', u: 7, w: 9, t: 35 },
  ],
  openFacts: [
    { v: '63 / 81', l: 'шилжүүлсэн тикетийн 78% нь MBPlus (Pro 11, MPos 5)' },
    { v: '16', l: 'төлбөр, төхөөрөмжийн асуудлаар шилжүүлсэн' },
    { v: '20', l: 'шилжүүлсэн тикетэд хүлээн авагч бүртгэгдээгүй' },
  ],
  cbWeek: { cb: 57, need: 172 },
  // PDF 16–20 — гомдол (засварын төрөл 2 «Гомдол»). Бүтээгдэхүүн: бүгд MBPlus, pro = Pro.
  complaints: {
    byTopic: [{ n: 'Төлбөр, хөнгөлөлт', v: 6 }, { n: 'Посын гүйлгээ, нэгтгэл', v: 5 }, { n: 'Суулгалт, бүртгэл', v: 4 }, { n: 'Төхөөрөмж, сунгалт', v: 2 }, { n: 'Бусад', v: 4 }],
    list: [
      { phone: '91117161', d: '2026-11-23', t: '08:47', calls: 13, text: 'Шинэчлэлийг урьдчилан мэдэгдээгүй', st: 'Шилжүүлсэн', who: 'Э.Бат-Эрдэнэ +3' },
      { phone: '99102788', d: '2026-11-23', t: '11:26', calls: 7, text: 'Ажилтны үйлчилгээ, бараа бүртгэл дутуу', st: 'Шилжүүлсэн', who: 'У.Баасанжаргал, Х.Цэнгүүн' },
      { phone: '88616131', d: '2026-11-23', t: '13:42', calls: 4, text: 'Өмнөх гомдлын үргэлжлэл', st: 'Шийдэгдсэн', who: '', pro: true },
      { phone: '88015568', d: '2026-11-23', t: '16:55', calls: 4, text: 'Пос нэгтгэл, буцаалт хийж чадахгүй', st: 'Хүлээж буй', who: 'Д.Сумъяа' },
      { phone: '86004010', d: '2026-11-24', t: '12:01', calls: 0, text: 'Төхөөрөмжийн сургалт, буцааж магадгүй', st: 'Хүлээж буй', who: 'Э.Баярсайхан, Д.Сумъяа' },
      { phone: '86116677', d: '2026-11-24', t: '14:19', calls: 1, text: 'Сунгалт сараар хийгдэхгүй, буцаалт', st: 'Шийдэгдсэн', who: '', pro: true },
      { phone: '99087569', d: '2026-11-24', t: '15:06', calls: 2, text: 'Duo-оос хойш зээл гарахгүй', st: 'Шийдэгдсэн', who: 'У.Баасанжаргал' },
      { phone: '88883275', d: '2026-11-25', t: '09:38', calls: 6, text: 'Холболтод буруу данс холбосон', st: 'Шийдэгдсэн', who: '' },
      { phone: '89748080', d: '2026-11-25', t: '09:54', calls: 15, text: 'Тасраад дахин холбогдсон', st: 'Шийдэгдсэн', who: '' },
      { phone: '89748080', d: '2026-11-25', t: '09:57', calls: 15, text: 'Хөнгөлөлт — өмнөх сарын төлбөрийн нөхцөл', st: 'Хүлээж буй', who: 'У.Баасанжаргал' },
      { phone: '88034288', d: '2026-11-25', t: '09:59', calls: 1, text: 'POS-ын гүйлгээ орж ирэхгүй', st: 'Шийдэгдсэн', who: '' },
      { phone: '95053310', d: '2026-11-25', t: '10:01', calls: 3, text: 'Төлбөрийн циклийн мэдээлэл өгөөгүй', st: 'Шийдэгдсэн', who: 'У.Баасанжаргал' },
      { phone: '99005586', d: '2026-11-25', t: '10:13', calls: 3, text: 'Посын мөнгө удаж орж байна', st: 'Шийдэгдсэн', who: '' },
      { phone: '95865987', d: '2026-11-25', t: '10:26', calls: 6, text: 'Посын нэгтгэл орж ирэхгүй', st: 'Шийдэгдсэн', who: '' },
      { phone: '91119014', d: '2026-11-27', t: '09:14', calls: 6, text: 'Бараа бүртгэл устгагдсан', st: 'Шийдэгдсэн', who: '' },
      { phone: '91916877', d: '2026-11-27', t: '09:56', calls: 4, text: 'Хөнгөлөлтийн нөхцөлийн мэдээлэл дутуу', st: 'Шийдэгдсэн', who: 'У.Баасанжаргал', note: '11/27-нд 210-д 1 оноо өгсөн' },
      { phone: '88893038', d: '2026-11-27', t: '15:14', calls: 2, text: 'Хүрд эргүүлэхэд бэлэг хожихгүй', st: 'Шийдэгдсэн', who: '' },
      { phone: '98102021', d: '2026-11-28', t: '11:16', calls: 12, text: 'Дансны гүйлгээ, нэгтгэл орохгүй', st: 'Шийдэгдсэн', who: '' },
      { phone: '89748080', d: '2026-11-28', t: '14:44', calls: 15, text: 'Хугацаа хэтэрсэн төлбөр төлж чадаагүй', st: 'Шилжүүлсэн', who: 'У.Баасанжаргал, Г.Дэлгэрэх' },
      { phone: '88098011', d: '2026-11-28', t: '15:51', calls: 1, text: 'Өмнөх сарын төлбөрөө төлж чадаагүй', st: 'Шилжүүлсэн', who: 'У.Баасанжаргал' },
      { phone: '89391171', d: '2026-11-29', t: '10:39', calls: 0, text: 'Бараа хуулж оруулах ажил хойшилсон', st: 'Шилжүүлсэн', who: 'Э.Баярсайхан' },
    ],
    cust: {
      n: 19, tickets: 66, other: 45, solved: 53, open: 13, openNote: 'шилж. 8 · хүлээж 4 · шийдээгүй 1',
      otherCats: [{ n: 'Засвар', v: 16 }, { n: 'Сургалт', v: 11 }, { n: 'Мэдээлэл', v: 10 }, { n: 'Алдаа', v: 4 }, { n: 'Засварын төв', v: 3 }, { n: 'Гэнэтийн доголдол', v: 1 }],
      facts: [{ v: '36 · 20 · 9', l: 'Level 1 · 2 · 3 (+ P1 1)' }, { v: '6', l: 'Бараа бүртгэл' }, { v: '4 · 4 · 4', l: 'Сургалт · пос · тохиргоо' }, { v: '3 · 3', l: 'Төхөөрөмж · засварын төв' }],
      note: 'Level 3-ын 43 тикетийн 9 нь (21%) эдгээр 19 харилцагчийнх.',
      byPhone: [
        { phone: '89748080', tk: 10, comp: 3, other: 'Төхөөрөмж 3, засварын төв 2, тохиргоо, мэдээлэл', lv: 'L1 6 · L2 2 · L3 2', open: 'Хүлээж 1, шилж. 1' },
        { phone: '88883275', tk: 8, comp: 1, other: 'Qpay 2, бараа бүртгэл, буцаалт, пос, хэрэглэгч нэмэх, тохиргоо', lv: 'L1 5 · L2 3', open: 'Шилж. 1, шийдээгүй 1' },
        { phone: '91119014', tk: 7, comp: 1, other: 'Бараа бүртгэл 4, тохиргоо, татвар хүсэлт', lv: 'L1 1 · L2 3 · L3 3', open: '—' },
        { phone: '98102021', tk: 6, comp: 1, other: 'Борлуулалт 2, сургалт, Мбизнес апп, бараа бүртгэл', lv: 'L1 3 · L2 3', open: '—' },
        { phone: '88015568', tk: 5, comp: 1, other: 'Сургалт 2, менежер web, түүх', lv: 'L1 3 · L2 1 · L3 1', open: 'Хүлээж 1' },
        { phone: '99102788', tk: 5, comp: 1, other: 'Тооллого 2, мэдээлэл, сургалт', lv: 'L1 3 · L2 2', open: 'Шилж. 1' },
        { phone: '91117161', tk: 4, comp: 1, other: 'Шинэчлэлт, пос, тохиргоо', lv: 'L2 2 · L3 2', open: 'Шилж. 1' },
        { phone: '95053310', tk: 4, comp: 1, other: 'Буцаалт, шугам шилжүүлэх, төлбөр', lv: 'L1 3 · L3 1', open: 'Хүлээж 1' },
        { phone: '95865987', tk: 4, comp: 1, other: 'Шинэчлэлт 2, пос', lv: 'L1 2 · L2 2', open: '—' },
        { phone: '91916877', tk: 2, comp: 1, other: 'Засварын төв (Гэрэгэ)', lv: 'L1 1 · P1 1', open: 'Шилж. 1' },
        { phone: '99005586', tk: 2, comp: 1, other: 'Шугам шилжүүлэх (MPos)', lv: 'L1 2', open: '—' },
        { phone: '99087569', tk: 2, comp: 1, other: 'Пос', lv: 'L1 2', open: 'Шилж. 1' },
      ],
      onlyNote: 'Зөвхөн гомдлын 1 тикеттэй 7 дугаар: 86004010, 86116677, 88034288, 88098011, 88616131, 88893038, 89391171',
    },
    note: '«7 хоногт залгасан» = тухайн дугаараас ирсэн дуудлага (0 = дуудлага бүртгэгдээгүй). Агуулгын ангиллыг тайлбараас гаргасан.',
  },
  // РД W4 — хэрэглэгчийн хүснэгтээс: 4 хүсэлт, 3 шийдсэн (бүгд төлсөн), 1 харилцагчийг хүлээж буй (Хаан Маркет). Бүгдийг Ө.Золбаяр.
  rd: { label: '11.23 – 11.29', total: 4, success: 3, paid: 3, pending: 1, agentsLabel: '11.23 – 11.29',
    agents: [{ n: 'Zolbayr', success: 3, paid: 3 }] },
  recv: U_RECV,
  recvLabels: { unres: 'ШИЙДЭГДЭЭГҮЙ + ХҮЛЭЭЖ БУЙ', wait: 'ШИЛЖҮҮЛСЭН' },
  recvNote: 'Тикет бүртгэсэн ажилтнаар: ✗ = шийдэгдээгүй 21 + харилцагчийг хүлээж буй 28, ↗ = өөрөө шилжүүлсэн 81. Шилжүүлсэн тикетийг хүлээн авсан: У.Баасанжаргал 18 · Т.Бүжинлхам 15 · Э.Бат-Эрдэнэ 13 · Г.Дэлгэрэх 6 · Э.Баярсайхан 5 · Х.Цэнгүүн 5 · Д.Сумъяа 4 · И.Юмжирдулам 4 · П.Долгор, П.Халиунаа, Т.Өнөболд 3 · 6 хүн 2 · 11 хүн 1 · бүртгээгүй 20.',
}
// Mline-г хэд хэдэн долоо хоногоор нэгтгэх (сарын харагдац): тоог нэмж, өдрүүдийг залгаж, хүлээлтийг авсан тоогоор жигнэнэ.
function mergeMline(...list: MlineData[]): MlineData {
  const nDays = list.map(m => m.days?.length ?? 7)
  const tot = (f: (m: MlineData) => number) => list.reduce((t, m) => t + f(m), 0)
  const exts = [...new Set(list.flatMap(m => m.rows.map(r => r.ext)))]
  const rows = exts.map(ext => {
    const parts = list.map(m => m.rows.find(r => r.ext === ext))
    const first = parts.find(r => r != null)!
    const add = (f: (r: MlineData['rows'][number]) => number) => parts.reduce((t, r) => t + (r ? f(r) : 0), 0)
    return {
      ext, n: first.n,
      direct: add(r => r.direct), trans: add(r => r.trans), transAns: add(r => r.transAns), ok: add(r => r.ok),
      daily: list.flatMap((_, i) => parts[i]?.daily ?? (Array(nDays[i]).fill(null) as null[])),
    }
  }).sort((a, b) => b.direct + b.trans - (a.direct + a.trans))
  const directAns = tot(m => m.directAns)
  return {
    direct: tot(m => m.direct), directAns,
    waitSec: (() => { const w = list.filter(m => m.waitSec > 0), d = w.reduce((t, m) => t + m.directAns, 0); return d ? Math.round(w.reduce((t, m) => t + m.waitSec * m.directAns, 0) / d) : 0 })(),
    transferred: tot(m => m.transferred), transAns: tot(m => m.transAns), ok: tot(m => m.ok),
    rows, days: list.flatMap(m => m.days ?? []),
  }
}
// All 8 weeks combined
const RALL: Agg = {
  uniq: 5858, callTransferred: null as number | null, resolved: 8164, unresolved: 198, tkTransferred: 341,
  channels: mkCh([['Утсаар',7709],['Remote',889],['Сошиал',324],['Биечлэн',79],['Дуудлагаар',16]]),
  products: mkPr([['PROPOS',4952],['MPLUS',2937],['MPOS',709],['MOBILEPOS',15],['LITEPOS',46]]),
  issues: mkIs([
    ['MBusiness Plus мэдээлэл',690,'Мэдээлэл'],['Программын тохиргоо',520,'Тохиргоо'],
    ['Бусад мэдээлэл',497,'Мэдээлэл'],['MBusiness Plus сургалт',305,'Сургалт'],
    ['MBusiness Plus засвар',300,'Засвар'],['MBusiness Plus алдаа',289,'Алдаа'],
    ['Төлбөрийн мэдээлэл',216,'Санхүү'],['MBusiness Plus бүтээгдэхүүн',179,'Бүтээгдэхүүн'],
    ['Ибаримттай холбоотой',159,'Мэдээлэл'],['Нөхөж залгасан',111,'Мэдээлэл'],
    ['Мбанк пос мэдээлэл',118,'Мэдээлэл'],['Мбанк бусад',79,'Мэдээлэл'],
    ['MBusiness Plus санхүү',59,'Санхүү'],['Интернет мэдээлэл',48,'Мэдээлэл'],['РД солих',39,'Засвар'],
  ]),
  agents: mkAg([
    ['Otgonbayar.L',1325,1108,5.2,4.7],['Bymbatogtokh',666,516,8.5,5.0],
    ['Tugssaikhan.G',737,621,5.2,3.50],['Bujinlkham.T',567,474,4.8,null],
    ['Yumjirdulam',584,320,8.5,null],['Bayarsaikhan.E',538,451,7.5,4.93],
    ['Saranchimeg',543,466,7.2,5.0],['Zolbayar.U',503,350,10.0,5.0],
    ['Soyolzul.Ts',405,386,8.5,3.9],['Turmandakh.O',353,472,6.5,5.0],
    ['Unubold.T',342,423,3.8,null],['Bayartsogt',401,501,2.5,null],
    ['Zolbayar.G',373,149,9.0,4.88],['Zolbayr',272,293,3.8,null],
    ['Tsenguun',101,94,5.2,null],['Tsevelmaa',78,0,1.7,null],
    ['Bayarmaa.Nyam',110,4,18.0,5.0],['Bayarmaa.T',87,0,4.5,5.0],
    ['Baasanjargal',86,110,5.0,null],['Tsogbayar',80,120,5.2,4.5],
    ['Khaliunaa.P',21,24,3.7,null],['Baaska.U',16,22,1.72,null],
  ]),
  recv: [...A_RECV, ...C_RECV, ...E_RECV, ...F_RECV],
}

// Roll several weekly aggregates up into one (for the month / all views).
// Sums counts, call-weights the per-agent minutes & rating, re-colours by rank.
function mergeAgg(...list: Agg[]): Agg {
  const mergeNamed = (arrs: { n: string; v: number }[][], cols: string[]) => {
    const m = new Map<string, number>()
    for (const arr of arrs) for (const it of arr) m.set(it.n, (m.get(it.n) ?? 0) + it.v)
    return [...m.entries()].sort((a, b) => b[1] - a[1]).map(([n, v], i) => ({ n, v, c: cols[i % cols.length] }))
  }
  const issues = (() => {
    const m = new Map<string, { v: number; t: string }>()
    for (const arr of list.map(a => a.issues)) for (const it of arr) {
      const e = m.get(it.n)
      if (e) e.v += it.v
      else m.set(it.n, { v: it.v, t: it.t })
    }
    return [...m.entries()].sort((a, b) => b[1].v - a[1].v).slice(0, 15).map(([n, e]) => ({ n, v: e.v, t: e.t }))
  })()
  const agents = (() => {
    const m = new Map<string, { n: string; c: number; tk: number | null; tS: number; tW: number; rS: number; rW: number }>()
    for (const ag of list) for (const a of ag.agents) {
      const e = m.get(a.n) ?? { n: a.n, c: 0, tk: null, tS: 0, tW: 0, rS: 0, rW: 0 }
      e.c += a.c
      if (a.tk != null) e.tk = (e.tk ?? 0) + a.tk
      e.tS += a.t * a.c; e.tW += a.c
      if (a.r != null) { e.rS += a.r * a.c; e.rW += a.c }
      m.set(a.n, e)
    }
    return [...m.values()]
      .map(e => ({ n: e.n, c: e.c, tk: e.tk, t: e.tW ? e.tS / e.tW : 0, r: e.rW ? e.rS / e.rW : null }))
      .sort((a, b) => b.c - a.c)
  })()
  const recv = (() => {
    const m = new Map<string, typeof A_RECV[number]>()
    for (const a of list) for (const r of a.recv) {
      const e = m.get(r.n) as ({ n: string; team: string; ok: number; wait: number; unres: number }) | undefined
      const u = (r as { unres?: number }).unres ?? 0
      if (e) { e.ok += r.ok; e.wait += r.wait; e.unres += u }
      else m.set(r.n, { n: r.n, team: r.team, ok: r.ok, wait: r.wait, unres: u })
    }
    return [...m.values()].sort((a, b) => b.ok + b.wait - (a.ok + a.wait))
  })()
  return {
    uniq: list.reduce((s, a) => s + a.uniq, 0),
    callTransferred: null,
    resolved: list.reduce((s, a) => s + a.resolved, 0),
    unresolved: list.reduce((s, a) => s + a.unresolved, 0),
    tkTransferred: list.reduce((s, a) => s + a.tkTransferred, 0),
    channels: mergeNamed(list.map(a => a.channels), CHCOL),
    products: mergeNamed(list.map(a => a.products), PRCOL),
    issues,
    agents,
    recv,
  }
}
const RM7 = mergeAgg(RA, RB, RC)
const RM8 = mergeAgg(RD, RE, RF, RG)
const RM10 = mergeAgg(RL, RO, RN, RP, RQ)
// 11-р сар = W18 + W19 + W20 + W21. mergeAgg нь levels / issueStatus / prodIssues-г хаядаг (долоо хоног бүр өөр ангилалтай);
// unresWaiting, missedUniq (W18-д байхгүй тул зөвхөн W19) ба Mline-г тусад нь нэгтгэв.
const RM11: Agg = {
  ...mergeAgg(RR, RS, RT, RU),
  unresWaiting: (RR.unresWaiting ?? 0) + (RS.unresWaiting ?? 0) + (RT.unresWaiting ?? 0) + (RU.unresWaiting ?? 0),
  mline: {
    ...mergeMline(RR.mline!, RS.mline!, RT.mline!, RU.mline!),
    okLabel: 'W18–W19: 24ц дахин залгаагүй · W20–W21: шууд + холбогдсон шилжүүлэг (тодорхойлолт өөр)',
    note: 'Авсан = ярианы хугацаа > 0 · Амжилттай: W18–W19 = авсан ба 24ц дахин залгаагүй, W20 = шууд авсан + яриа бүртгэгдсэн шилжүүлэг, W21 = шууд авсан + холбогдсон шилжүүлэг (хугацааны багана байхгүй) · W20-ийн ажилтны өдрийн задаргаа зөвхөн нийт тоогоор · хүлээлт W18–W20-ийн дундаж',
  },
  // РД: "RD_solih_(11.16-11.22).pdf" — 9 бичлэг (хүлээж байсан Уран хас №8-ыг хэрэглэгчийн хүсэлтээр хасав; 11/23-нд шийдсэн №10 үлдсэн).
  // W4 (11.23–11.29): +4 бүртгэл, +3 амжилттай (3 төлсөн), +1 хүлээгдэж буй.
  rd: { label: '11.02 – 11.29', total: 13, success: 12, paid: 11, pending: 1, ...RD_NOV },
}
const JUL_DAYS = DAILY_ALL.filter(r => r.d < '2026-08-01').map(r => r.d)
const AUG_DAYS = DAILY_ALL.filter(r => r.d >= '2026-08-01' && r.d < '2026-09-01').map(r => r.d)
const SEP_DAYS = DAILY_ALL.filter(r => r.d >= '2026-09-01' && r.d <= '2026-09-27').map(r => r.d)
const OCT_DAYS = DAILY_ALL.filter(r => r.d >= '2026-10-01' && r.d <= '2026-11-01').map(r => r.d)
const NOV_DAYS = DAILY_ALL.filter(r => r.d >= '2026-11-02').map(r => r.d)

// ── Reports config ─────────────────────────────────────────────────────────────
type RepKey = 'W1' | 'W2' | 'W3' | 'W4' | 'W5' | 'W6' | 'W7' | 'W8' | 'W9' | 'W10' | 'W11' | 'W12' | 'W13' | 'W14' | 'W15' | 'W16' | 'W17' | 'W18' | 'W19' | 'W20' | 'W21' | 'M7' | 'M8' | 'M9' | 'M10' | 'M11' | 'ALL'
const REPORTS: Record<RepKey, { daily: DayRow[]; agg: Agg; hourly: HourRow[]; label: string; defaultDays: string[] }> = {
  W1: { daily: DAILY_A, agg: RA, hourly: HOURLY, label: '07/06–07/12',
        defaultDays: DAILY_A.filter(r => r.d <= '2026-07-12').map(r => r.d) },
  W2: { daily: DAILY_A, agg: RA, hourly: HOURLY, label: '07/13–07/19',
        defaultDays: DAILY_A.filter(r => r.d >= '2026-07-13' && r.d <= '2026-07-19').map(r => r.d) },
  W3: { daily: DAILY_B, agg: RB, hourly: HOURLY, label: '07/20–07/26',
        defaultDays: DAILY_B.map(r => r.d) },
  W4: { daily: DAILY_C, agg: RC, hourly: HOURLY_W4, label: '07/27–08/02',
        defaultDays: DAILY_C.map(r => r.d) },
  W5: { daily: DAILY_D, agg: RD, hourly: HOURLY_W5, label: '08/03–08/09',
        defaultDays: DAILY_D.map(r => r.d) },
  W6: { daily: DAILY_E, agg: RE, hourly: HOURLY_W6, label: '08/10–08/16',
        defaultDays: DAILY_E.map(r => r.d) },
  W7: { daily: DAILY_F, agg: RF, hourly: HOURLY_W7, label: '08/17–08/23',
        defaultDays: DAILY_F.map(r => r.d) },
  W8: { daily: DAILY_G, agg: RG, hourly: HOURLY_W8, label: '08/24–08/30',
        defaultDays: DAILY_G.map(r => r.d) },
  W9: { daily: DAILY_H, agg: RH, hourly: HOURLY_W9, label: '08/31–09/06',
        defaultDays: DAILY_H.map(r => r.d) },
  W10:{ daily: DAILY_I, agg: RI, hourly: HOURLY_W10, label: '09/07–09/13',
        defaultDays: DAILY_I.map(r => r.d) },
  W11:{ daily: DAILY_J, agg: RJ, hourly: HOURLY_W11, label: '09/14–09/20',
        defaultDays: DAILY_J.map(r => r.d) },
  W12:{ daily: DAILY_K, agg: RK, hourly: HOURLY_W12, label: '09/21–09/27',
        defaultDays: DAILY_K.map(r => r.d) },
  W13:{ daily: DAILY_L, agg: RL, hourly: HOURLY_W13, label: '09/28–10/04',
        defaultDays: DAILY_L.map(r => r.d) },
  W14:{ daily: DAILY_M, agg: RO, hourly: HOURLY_W14, label: '10/05–10/11',
        defaultDays: DAILY_M.map(r => r.d) },
  W15:{ daily: DAILY_N, agg: RN, hourly: HOURLY_W15, label: '10/12–10/18',
        defaultDays: DAILY_N.map(r => r.d) },
  W16:{ daily: DAILY_O, agg: RP, hourly: HOURLY_W16, label: '10/19–10/25',
        defaultDays: DAILY_O.map(r => r.d) },
  W17:{ daily: DAILY_P, agg: RQ, hourly: HOURLY_W17, label: '10/26–11/01',
        defaultDays: DAILY_P.map(r => r.d) },
  W18:{ daily: DAILY_Q, agg: RR, hourly: HOURLY_W18, label: '11/02–11/08',
        defaultDays: DAILY_Q.map(r => r.d) },
  W19:{ daily: DAILY_R, agg: RS, hourly: HOURLY_W19, label: '11/09–11/15',
        defaultDays: DAILY_R.map(r => r.d) },
  W20:{ daily: DAILY_S, agg: RT, hourly: HOURLY_W20, label: '11/16–11/22',
        defaultDays: DAILY_S.map(r => r.d) },
  W21:{ daily: DAILY_T, agg: RU, hourly: HOURLY_W21, label: '11/23–11/29',
        defaultDays: DAILY_T.map(r => r.d) },
  M7: { daily: DAILY_ALL.filter(r => r.d < '2026-08-01'), agg: RM7, hourly: HOURLY, label: '7-р сар',
        defaultDays: JUL_DAYS },
  M8: { daily: DAILY_ALL.filter(r => r.d >= '2026-08-01' && r.d < '2026-09-01'), agg: RM8, hourly: HOURLY, label: '8-р сар',
        defaultDays: AUG_DAYS },
  M9: { daily: DAILY_ALL.filter(r => r.d >= '2026-09-01' && r.d <= '2026-09-27'), agg: mergeAgg(RH, RI, RJ, RK), hourly: HOURLY_W9, label: '9-р сар',
        defaultDays: SEP_DAYS },
  M10: { daily: DAILY_ALL.filter(r => r.d >= '2026-10-01' && r.d <= '2026-11-01'), agg: RM10, hourly: HOURLY, label: '10-р сар',
        defaultDays: OCT_DAYS },
  M11: { daily: DAILY_ALL.filter(r => r.d >= '2026-11-02'), agg: RM11, hourly: HOURLY_M11, label: '11-р сар',
        defaultDays: NOV_DAYS },
  ALL: { daily: DAILY_ALL, agg: RALL, hourly: HOURLY, label: 'Нэгдсэн',
         defaultDays: DAILY_ALL.map(r => r.d) },
}

// Product name → DayRow channel key (сувгийн задаргааны тулгуур)
const PROD_CHAN: Record<string, string> = {
  'PROPOS':              'ts',
  'MPLUS':               'mb',
  'Mbusiness Plus Cass': 'mb',
  'MPOS':                'pos',
  'LITEPOS':             'pos',
  'MOBILEPOS':           'pos',
  'Business loan':       'loan',
  'Sungaltiin tulbur':   'nd',
}

// Per-channel answered success rates (PDF-с авсан тодорхой мэдээлэл)
const CHAN_RATES: Record<RepKey, Record<string, number>> = {
  W1:  { ts: 0.86,  mb: 0.82,  pos: 0.81,  loan: 0.80,  nd: 0.88 },
  W2:  { ts: 0.80,  mb: 0.78,  pos: 0.78,  loan: 0.80,  nd: 0.88 },
  W3:  { ts: 0.75,  mb: 0.72,  pos: 0.70,  loan: 0.80,  nd: 0.80 },
  W4:  { ts: 0.624, mb: 0.728, pos: 0.626, loan: 0.831, nd: 1.0  },
  W5:  { ts: 0.349, mb: 0.194, pos: 0.296, loan: 0.730, nd: 1.0  },
  W6:  { ts: 0.576, mb: 0.672, pos: 0.644, loan: 0.548, nd: 0.50 },
  W7:  { ts: 0.470, mb: 0.446, pos: 0.602, loan: 0.865, nd: 0.50 },
  W8:  { ts: 0.767, mb: 0.829, pos: 0.750, loan: 0.807, nd: 0.80 },
  W9:  { ts: 0.671, mb: 0.705, pos: 0.748, loan: 0.769, nd: 0.50 },
  W10: { ts: 0.701, mb: 0.638, pos: 0.693, loan: 0.892, nd: 0.50 },
  W11: { ts: 0.714, mb: 0.706, pos: 0.748, loan: 0.734, nd: 0.50 },
  W12: { ts: 0.801, mb: 0.731, pos: 0.635, loan: 0.789, nd: 0.50 },
  W13: { ts: 0.655, mb: 0.696, pos: 0.709, loan: 0.681, nd: 0.50 },
  W14: { ts: 0.623, mb: 0.614, pos: 0.588, loan: 0.864, nd: 0.50 },
  W15: { ts: 0.605, mb: 0.618, pos: 0.549, loan: 0.828, nd: 0.50 },
  W16: { ts: 0.623, mb: 0.535, pos: 0.578, loan: 0.917, nd: 0.50 },
  W17: { ts: 0.653, mb: 0.578, pos: 0.480, loan: 0.679, nd: 0.50 },
  W18: { ts: 0.767, mb: 0.700, pos: 0.491, loan: 0.50,  nd: 0.50 },  // pos = (MBank 183 + Mline 33) / (395 + 45)
  W19: { ts: 0.665, mb: 0.566, pos: 0.516, loan: 0.830, nd: 0.50 },  // Voice Queue: TS 912/1371, MB+ 124/219, MBank 64/124, loan 39/47
  W20: { ts: 0.791, mb: 0.806, pos: 0.762, loan: 0.927, nd: 0.50 },  // TS 468/592, MB+ 340/422, MBank 250/328, loan 38/41
  W21: { ts: 0.716, mb: 0.687, pos: 0.743, loan: 0.274, nd: 0.50 },  // TS 472/659, MB+ 353/514, MBank 306/412, loan 34/124
  M7: { ts: 0.76,  mb: 0.71,  pos: 0.71,  loan: 0.81,  nd: 0.90 },
  M8:  { ts: 0.54,  mb: 0.54,  pos: 0.57,  loan: 0.74,  nd: 0.70 },
  M9:  { ts: 0.686, mb: 0.672, pos: 0.717, loan: 0.844, nd: 0.50 },
  M10: { ts: 0.630, mb: 0.610, pos: 0.567, loan: 0.774, nd: 0.50 },  // W13–W17 дуудлагын тоогоор жигнэсэн
  M11: { ts: 0.721, mb: 0.705, pos: 0.641, loan: 0.524, nd: 0.50 },  // W18–W21, дуудлагын тоогоор жигнэсэн
  ALL: { ts: 0.55,  mb: 0.50,  pos: 0.52,  loan: 0.78,  nd: 0.90 },
}

// Keywords to match issues to products for product-filter drill-down
const PROD_KEYS: Record<string, string[]> = {
  'MPLUS':      ['mbusiness plus','mplus','нөхөж','mbusiness'],
  'PROPOS':     ['программын тохиргоо','рд ','ибаримт','propos'],
  'MPOS':       ['мбанк пос','мбанк бусад','mpos','принтер'],
  'LITEPOS':    ['litepos'],
  'MOBILEPOS':  ['mobilepos'],
}
function issueMatchesProd(name: string, prod: string): boolean {
  const n = name.toLowerCase()
  const keys = PROD_KEYS[prod.toUpperCase()] ?? PROD_KEYS[prod] ?? []
  return keys.some(k => n.includes(k))
}

const TAGCOL: Record<string, string> = {
  'Тохиргоо': C.blue, 'Мэдээлэл': C.teal, 'Алдаа': C.coral,
  'Засвар': C.amber, 'Сургалт': C.violet, 'Санхүү': C.gold, 'Бүтээгдэхүүн': C.pink,
}

// ── Helpers ───────────────────────────────────────────────────────────────────
const WD = ['Ня', 'Да', 'Мя', 'Лх', 'Пү', 'Ба', 'Бя']
const dow = (isoDate: string) => new Date(isoDate + 'T00:00:00').getDay()
const weekday = (isoDate: string) => WD[dow(isoDate)]
const isWeekend = (isoDate: string) => { const d = dow(isoDate); return d === 0 || d === 6 }
const dayTot = (r: DayRow) => r.ts + r.mb + r.pos + r.loan + r.nd
// chTot is an alias for dayTot: the "Оператор" (nd) channel is a real queue, so it
// must be counted in call totals and success rates. Excluding it previously inflated
// the success KPI past 100% on operator-heavy weeks (W1/W2), where `a` counts nd
// answers but the denominator did not.
const chTot = dayTot
const fmt = (n: number) => Math.round(n).toLocaleString('en-US')

// Week-tab config: month groups + per-week call volume (for the mini load bars)
const MONTHS: { label: string; rep: RepKey; keys: RepKey[] }[] = [
  { label: '7-р сар', rep: 'M7', keys: ['W1', 'W2', 'W3', 'W4'] },
  { label: '8-р сар', rep: 'M8', keys: ['W5', 'W6', 'W7', 'W8'] },
  { label: '9-р сар', rep: 'M9', keys: ['W9', 'W10', 'W11', 'W12'] },
  { label: '10-р сар', rep: 'M10', keys: ['W13', 'W14', 'W15', 'W16', 'W17'] },
  { label: '11-р сар', rep: 'M11', keys: ['W18', 'W19', 'W20', 'W21'] },
]
const OVERVIEW: { rep: RepKey; label: string; sub: string; ic: string }[] = [
  { rep: 'ALL', label: 'Бүх хугацаа', sub: '11 долоо хоног', ic: '📊' },
  { rep: 'M7', label: '7-р сар', sub: '4 долоо хоног', ic: '📅' },
  { rep: 'M8', label: '8-р сар', sub: '4 долоо хоног', ic: '📅' },
  { rep: 'M9', label: '9-р сар', sub: '2 долоо хоног', ic: '📅' },
  { rep: 'M10', label: '10-р сар', sub: '5 долоо хоног', ic: '📅' },
  { rep: 'M11', label: '11-р сар', sub: '4 долоо хоног', ic: '📅' },
]
const WEEK_VOL: Record<string, number> = Object.fromEntries(
  MONTHS.flatMap(m => m.keys).map(k => {
    const set = new Set(REPORTS[k].defaultDays)
    return [k, REPORTS[k].daily.filter(r => set.has(r.d)).reduce((a, r) => a + dayTot(r), 0)]
  }),
)
const WEEK_VOL_MAX = Math.max(...Object.values(WEEK_VOL), 1)

function sparkPath(vals: number[], w: number, h: number, pad: number) {
  const min = Math.min(...vals), max = Math.max(...vals), rng = (max - min) || 1
  const pts = vals.map((v, i) => [pad + i * (w - 2 * pad) / (vals.length - 1 || 1), h - pad - ((v - min) / rng) * (h - 2 * pad)])
  let d = `M ${pts[0][0]} ${pts[0][1]}`
  for (let i = 0; i < pts.length - 1; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[i + 1], cx = (x0 + x1) / 2
    d += ` C ${cx} ${y0} ${cx} ${y1} ${x1} ${y1}`
  }
  return { d, pts }
}
function mkSparkSvg(id: string, vals: number[], color: string) {
  const w = 220, h = 40, pad = 5
  if (vals.length < 2) return ''
  const { d, pts } = sparkPath(vals, w, h, pad)
  const last = pts[pts.length - 1]
  const hi = pts[vals.indexOf(Math.max(...vals))]
  return `<svg width="100%" height="${h}" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none">
    <defs><linearGradient id="g${id}" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="${color}" stop-opacity=".3"/>
      <stop offset="1" stop-color="${color}" stop-opacity="0"/>
    </linearGradient></defs>
    <path class="spk-fill" d="${d} L ${last[0]} ${h} L ${pts[0][0]} ${h} Z" fill="url(#g${id})"/>
    <path class="spk-line" pathLength="1" d="${d}" fill="none" stroke="${color}" stroke-width="2" stroke-linecap="round" style="filter:drop-shadow(0 0 4px ${color}88)"/>
    <circle class="spk-dot" cx="${hi[0]}" cy="${hi[1]}" r="3" fill="${color}" style="filter:drop-shadow(0 0 5px ${color})"/>
  </svg>`
}

/** rAF flag → false on mount, true next frame, so bars can transition up from 0. */
function useMountFlag() {
  const [lit, setLit] = useState(false)
  useEffect(() => {
    const id = requestAnimationFrame(() => setLit(true))
    return () => cancelAnimationFrame(id)
  }, [])
  return lit
}

function DailyChart({ rows, selDays, selChan, onToggle }: {
  rows: DayRow[]
  selDays: Set<string>
  selChan: string | null
  onToggle: (d: string) => void
}) {
  const w = 540, h = 300, padB = 52, padT = 18, padL = 34, plot = h - padT - padB
  const [hover, setHover] = useState<string | null>(null)
  const lit = useMountFlag()
  const max = Math.max(...rows.map(r => chTot(r)), 1) * 1.12
  const bw = (w - padL - 8) / rows.length
  const barW = Math.min(bw * 0.8, 40)
  const chanVal = (r: DayRow) => selChan ? ((r as unknown) as Record<string, number>)[selChan] as number : chTot(r)
  const barTr = 'height .45s var(--ease-out), y .45s var(--ease-out), opacity .25s ease'
  return (
    <div className="chart-host" onMouseLeave={() => setHover(null)}>
      <svg width="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet">
        {[0, 1, 2, 3, 4].map(g => {
          const y = padT + plot * g / 4
          return (
            <g key={g}>
              <line x1={padL} y1={y} x2={w - 4} y2={y} stroke="var(--c-grid)" strokeWidth={1} />
              <text x={0} y={y + 3} fill="var(--c-axis)" fontSize={10}>{Math.round(max * (1 - g / 4))}</text>
            </g>
          )
        })}
        {rows.map((r, i) => {
          const sel = selDays.has(r.d)
          const hovd = hover === r.d
          const x = padL + i * bw + (bw - barW) / 2
          const cx = padL + i * bw + bw / 2
          let acc = 0
          const segs = CH.map(ch => {
            const val = ((r as unknown) as Record<string, number>)[ch.k] as number
            const bh = lit && val > 0 ? val / max * plot : 0
            const y = h - padB - acc - bh
            acc += bh
            const isHl = !selChan || selChan === ch.k
            let op = sel ? (isHl ? 1 : 0.06) : (isHl ? 0.2 : 0.04)
            if (hovd && !sel && isHl) op = Math.min(1, op + 0.4)
            return { ch, bh, y, op, val }
          })
          const stackTop = h - padB - (lit ? chTot(r) / max * plot : 0)
          return (
            <g key={i}>
              <rect x={padL + i * bw} y={padT} width={bw} height={plot + 20} fill="transparent"
                style={{ cursor: 'pointer' }} onClick={() => onToggle(r.d)} onMouseEnter={() => setHover(r.d)} />
              {segs.map((s, j) => s.val > 0 && (
                <rect key={j} className="cz-bar" x={x} y={s.y} width={barW} height={s.bh} fill={s.ch.c} rx={1.5}
                  opacity={s.op} style={{ pointerEvents: 'none', transition: barTr }} />
              ))}
              <text x={cx} y={stackTop - 5} fill={sel ? 'var(--c-lbl-hi)' : 'var(--c-lbl-dim)'} fontSize={11} textAnchor="middle"
                fontWeight={700} style={{ pointerEvents: 'none', transition: 'y .45s var(--ease-out)' }}>{chanVal(r) || ''}</text>
              <text x={cx} y={h - padB + 15} fill={sel ? 'var(--c-lbl-hi)' : 'var(--c-lbl)'} fontSize={10.5} textAnchor="middle"
                fontWeight={sel ? 700 : 500} style={{ pointerEvents: 'none' }}>{r.lab}</text>
              {r.uniq != null && (
                <text x={cx} y={h - padB + 27} fill={C.violet} fontSize={9.5} textAnchor="middle" opacity={sel ? 0.95 : 0.5}
                  fontWeight={600} style={{ pointerEvents: 'none' }}>👥{r.uniq}</text>
              )}
              {sel && <rect x={x} y={h - padB + 30} width={barW} height={2.5} rx={1.2} fill="var(--sel-1)" style={{ pointerEvents: 'none' }} />}
              {hovd && <line x1={cx} y1={padT} x2={cx} y2={h - padB} stroke="var(--c-cross)" strokeWidth={1} strokeDasharray="3 3" style={{ pointerEvents: 'none' }} />}
            </g>
          )
        })}
      </svg>
      {hover != null && (() => {
        const i = rows.findIndex(r => r.d === hover)
        if (i < 0) return null
        const r = rows[i]
        const leftPct = ((padL + i * bw + bw / 2) / w) * 100
        return (
          <div className="chart-tip" style={{ left: `clamp(64px, ${leftPct}%, calc(100% - 64px))` }}>
            <div className="chart-tip-h">{r.lab}</div>
            {CH.map(ch => {
              const v = ((r as unknown) as Record<string, number>)[ch.k] as number
              return v > 0 ? (
                <div key={ch.k} className="chart-tip-row">
                  <span><i style={{ background: ch.c }} />{ch.n}</span><b>{v}</b>
                </div>
              ) : null
            })}
            <div className="chart-tip-row chart-tip-tot"><span>Нийт</span><b>{chTot(r)}</b></div>
            <div className="chart-tip-row"><span>Авсан</span><b>{r.a}</b></div>
            {r.uniq != null && <div className="chart-tip-row"><span>Давхцаагүй</span><b>{r.uniq}</b></div>}
          </div>
        )
      })()}
    </div>
  )
}

function HourChart({ hourly, fac }: { hourly: HourRow[]; fac: number }) {
  const w = 620, h = 300, padB = 28, padT = 16, padL = 32, plot = h - padT - padB
  const [hover, setHover] = useState<number | null>(null)
  const lit = useMountFlag()
  // HourRow = [hour, answered, abandoned, timeout]
  const merged = hourly.map(r => [r[0], r[1] * fac, r[2] * fac, r[3] * fac] as [string, number, number, number])
  const max = Math.max(...merged.map(r => r[1] + r[2] + r[3]), 1) * 1.1
  const bw = (w - padL - 8) / merged.length
  const barW = Math.min(bw * 0.68, 30)
  const barTr = 'height .5s var(--ease-out), y .5s var(--ease-out), opacity .2s ease'
  return (
    <div className="chart-host" onMouseLeave={() => setHover(null)}>
      <svg width="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet">
        {[0, 1, 2, 3, 4].map(g => {
          const y = padT + plot * g / 4
          return (
            <g key={g}>
              <line x1={padL} y1={y} x2={w - 4} y2={y} stroke="var(--c-grid)" />
              <text x={0} y={y + 3} fill="var(--c-axis)" fontSize={9}>{Math.round(max * (1 - g / 4))}</text>
            </g>
          )
        })}
        {merged.map((r, i) => {
          const x = padL + i * bw + (bw - barW) / 2
          const cx = padL + i * bw + bw / 2
          const tot = r[1] + r[2] + r[3]
          const ansBh = lit ? r[1] / max * plot : 0
          const abBh = lit ? r[2] / max * plot : 0
          const toBh = lit ? r[3] / max * plot : 0
          const toY = h - padB - toBh
          const abY = toY - abBh
          const ansY = abY - ansBh
          const topY = h - padB - (lit ? tot / max * plot : 0)
          const hv = hover === i
          return (
            <g key={i}>
              <rect x={padL + i * bw} y={padT} width={bw} height={plot + 20} fill="transparent"
                onMouseEnter={() => setHover(i)} />
              {toBh > 0 && <rect className="hz-bar" x={x} y={toY} width={barW} height={toBh} fill={C.gold} rx={1.5}
                opacity={hv ? 1 : 0.92} style={{ pointerEvents: 'none', transition: barTr }} />}
              {abBh > 0 && <rect className="hz-bar" x={x} y={abY} width={barW} height={abBh} fill={C.coral} rx={1.5}
                opacity={hv ? 1 : 0.92} style={{ pointerEvents: 'none', transition: barTr }} />}
              {ansBh > 0 && <rect className="hz-bar" x={x} y={ansY} width={barW} height={ansBh} fill={C.teal} rx={1.5}
                opacity={hv ? 1 : 0.92} style={{ pointerEvents: 'none', transition: barTr }} />}
              {tot > 0 && (
                <text x={cx} y={topY - 4} fill="var(--c-lbl-hi)" fontSize={8.5} textAnchor="middle" fontWeight={600}
                  style={{ pointerEvents: 'none', fontFamily: 'Space Grotesk,Inter,sans-serif', transition: 'y .5s var(--ease-out)' }}>{Math.round(tot)}</text>
              )}
              {ansBh >= 13 && (
                <text x={cx} y={ansY + ansBh / 2 + 3} fill="#0d1b2a" fontSize={7.5} textAnchor="middle" fontWeight={800}
                  style={{ pointerEvents: 'none', fontFamily: 'Space Grotesk,Inter,sans-serif' }}>{tot > 0 ? Math.round(r[1] / tot * 100) : 0}%</text>
              )}
              {abBh >= 13 && (
                <text x={cx} y={abY + abBh / 2 + 3} fill="#fff" fontSize={7} textAnchor="middle" fontWeight={700}
                  style={{ pointerEvents: 'none', fontFamily: 'Space Grotesk,Inter,sans-serif' }}>{tot > 0 ? Math.round(r[2] / tot * 100) : 0}%</text>
              )}
              {toBh >= 13 && (
                <text x={cx} y={toY + toBh / 2 + 3} fill="#0d1b2a" fontSize={7} textAnchor="middle" fontWeight={700}
                  style={{ pointerEvents: 'none', fontFamily: 'Space Grotesk,Inter,sans-serif' }}>{tot > 0 ? Math.round(r[3] / tot * 100) : 0}%</text>
              )}
              <text x={cx} y={h - padB + 14} fill="var(--c-lbl)" fontSize={9} textAnchor="middle" style={{ pointerEvents: 'none' }}>{r[0]}</text>
            </g>
          )
        })}
      </svg>
      {hover != null && merged[hover] && (() => {
        const r = merged[hover]
        const tot = r[1] + r[2] + r[3]
        const leftPct = ((padL + hover * bw + bw / 2) / w) * 100
        return (
          <div className="chart-tip" style={{ left: `clamp(64px, ${leftPct}%, calc(100% - 64px))` }}>
            <div className="chart-tip-h">{r[0]}:00</div>
            <div className="chart-tip-row"><span><i style={{ background: C.teal }} />Авсан</span><b>{Math.round(r[1])}</b></div>
            <div className="chart-tip-row"><span><i style={{ background: C.coral }} />Таслагдсан</span><b>{Math.round(r[2])}</b></div>
            <div className="chart-tip-row"><span><i style={{ background: C.gold }} />Timeout</span><b>{Math.round(r[3])}</b></div>
            <div className="chart-tip-row chart-tip-tot"><span>Нийт</span><b>{Math.round(tot)}</b></div>
          </div>
        )
      })()}
    </div>
  )
}

// Mline POS өдөр бүрээр: багана = шууд ирсэн + Operator-оос шилжүүлсэн, Авсан / Алдсан-аар задалсан.
// Hover tooltip-д шууд/шилжүүлсний задаргаа ба ажилтан бүрийн [шууд авсан · шилжиж ирсэн].
// Гомдлын карт: KPI · өдрөөр · агуулгаар · жагсаалт (задардаг) · гомдолтой харилцагчдын бүх тикет (задардаг).
function ComplaintCard({ data, totalTickets }: { data: ComplaintData; totalTickets: number }) {
  const ST_COL: Record<ComplaintStatus, string> = { 'Шийдэгдсэн': C.teal, 'Хүлээж буй': C.gold, 'Шилжүүлсэн': C.violet }
  const list = data.list
  const total = list.length
  const phones = new Map<string, number>()
  list.forEach(c => phones.set(c.phone, (phones.get(c.phone) ?? 0) + 1))
  const repeat = [...phones.entries()].filter(([, v]) => v > 1).sort((a, b) => b[1] - a[1])
  const stCount = (st: ComplaintStatus) => list.filter(c => c.st === st).length
  const days = [...new Set(list.map(c => c.d))]
  const allDays = (() => {
    if (!days.length) return []
    const out: string[] = []
    const d0 = new Date(days[0] + 'T00:00:00'), d1 = new Date(days[days.length - 1] + 'T00:00:00')
    const start = new Date(d0); start.setDate(d0.getDate() - ((d0.getDay() + 6) % 7))
    const end = new Date(start); end.setDate(start.getDate() + 6)
    for (let d = new Date(start); d <= (end > d1 ? end : d1); d.setDate(d.getDate() + 1))
      out.push(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)
    return out
  })()
  const byDay = allDays.map(d => ({ d, v: list.filter(c => c.d === d).length }))
  const dayMax = Math.max(...byDay.map(x => x.v), 1)
  const topicMax = Math.max(...data.byTopic.map(x => x.v), 1)
  const kpi = (label: string, val: number | string, sub: string, col: string) => (
    <div style={{ flex: '1 1 130px', background: `${col}12`, border: `1px solid ${col}30`, borderRadius: 10, padding: '9px 12px' }}>
      <div style={{ fontSize: 10, color: col, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 3 }}>{label}</div>
      <div className="num" style={{ fontSize: 22, fontWeight: 800, color: 'var(--fg)', lineHeight: 1.1 }}>{val}</div>
      <div style={{ fontSize: 10.5, color: 'var(--muted)', marginTop: 2 }}>{sub}</div>
    </div>
  )
  const pct = (v: number) => total ? `${(v / total * 100).toFixed(1)}%` : '0%'
  const cu = data.cust
  // Жагсаалтад зөвхөн анхаарах гомдол: 7 хоногт олон залгасан, шийдэгдээгүй (хүлээж буй / шилжүүлсэн), тэмдэглэлтэй. Залгасан тоогоор буурахаар.
  const CALLS_HI = 10
  const shown = list
    .filter(c => c.calls >= CALLS_HI || c.st !== 'Шийдэгдсэн' || !!c.note)
    .sort((a, b) => b.calls - a.calls || (a.d + a.t).localeCompare(b.d + b.t))
  return (
    <div className="card">
      <div className="card-h">
        <div className="card-title"><span className="tdot" style={{ background: C.coral }} />Гомдол — харилцагчийн гомдлын тикет</div>
        <div style={{ fontSize: 11, color: 'var(--muted)' }}>{total} гомдол · {phones.size} дугаар</div>
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, marginBottom: 14 }}>
        {kpi('ГОМДЛЫН ТИКЕТ', total, `нийт тикетийн ${totalTickets ? (total / totalTickets * 100).toFixed(1) : 0}%`, C.coral)}
        {kpi('ДАВХЦААГҮЙ ДУГААР', phones.size, repeat.length ? repeat.map(([p, v]) => `${p} — ${v} удаа`).join(' · ') : 'давхардалгүй', C.blue)}
        {kpi('ШИЙДЭГДСЭН', stCount('Шийдэгдсэн'), pct(stCount('Шийдэгдсэн')), C.teal)}
        {kpi('ХҮЛЭЭЖ БУЙ', stCount('Хүлээж буй'), pct(stCount('Хүлээж буй')), C.gold)}
        {kpi('ШИЛЖҮҮЛСЭН', stCount('Шилжүүлсэн'), pct(stCount('Шилжүүлсэн')), C.violet)}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18 }}>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-soft)', marginBottom: 8 }}>Өдрөөр</div>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 6, height: 110 }}>
            {byDay.map(x => (
              <div key={x.d} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'flex-end', height: '100%' }}>
                <span className="num" style={{ fontSize: 11, fontWeight: 700, color: x.v ? 'var(--fg)' : 'var(--muted)', marginBottom: 3 }}>{x.v}</span>
                <div style={{ width: '100%', height: `${x.v / dayMax * 80}%`, minHeight: 2, borderRadius: '4px 4px 0 0', background: x.v ? `color-mix(in srgb, ${C.coral} 70%, transparent)` : 'var(--track)' }} />
              </div>
            ))}
          </div>
          <div style={{ display: 'flex', gap: 6, marginTop: 4 }}>
            {byDay.map(x => (
              <div key={x.d} style={{ flex: 1, textAlign: 'center', fontSize: 9.5, color: 'var(--muted)', lineHeight: 1.3 }}>{x.d.slice(5).replace('-', '/')}<br />{weekday(x.d)}</div>
            ))}
          </div>
        </div>
        <div>
          <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-soft)', marginBottom: 8 }}>Агуулгаар</div>
          {data.byTopic.map((x, i) => (
            <div key={i} className="hbar">
              <div className="hbar-top"><span className="n">{x.n}</span><span className="v" style={{ color: C.coral }}>{x.v}</span></div>
              <div className="hbar-track"><div className="hbar-fill" style={{ width: `${x.v / topicMax * 100}%`, background: `color-mix(in srgb, ${C.coral} 65%, transparent)` }} /></div>
            </div>
          ))}
        </div>
      </div>

      <details className="rd-grp" open>
        <summary>
          <span className="rd-grp-l"><b>Анхаарах гомдол</b><i>{shown.length} / {total} · олон залгасан (≥{CALLS_HI}), шийдэгдээгүй, тэмдэглэлтэй</i></span>
          <span className="rd-grp-r">
            <span style={{ color: C.teal }}>✓ {stCount('Шийдэгдсэн')}</span> · <span style={{ color: C.gold }}>⏳ {stCount('Хүлээж буй')}</span> · <span style={{ color: C.violet }}>↗ {stCount('Шилжүүлсэн')}</span>
          </span>
        </summary>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl rd-tbl">
            <thead><tr><th>№</th><th>Утас</th><th>Огноо</th><th style={{ textAlign: 'right' }}>7 хоногт залгасан</th><th>Агуулга</th><th>Төлөв</th><th>Оролцогч</th></tr></thead>
            <tbody>
              {shown.map((c, i) => {
                const col = ST_COL[c.st]
                const rep = (phones.get(c.phone) ?? 0) > 1
                return (
                  <tr key={i}>
                    <td className="num" style={{ color: 'var(--muted)' }}>{i + 1}</td>
                    <td className="num" style={{ fontWeight: rep ? 700 : 500, color: rep ? C.coral : undefined }}>{c.phone}</td>
                    <td className="num">{c.d.slice(5).replace('-', '/')} {c.t}</td>
                    <td className="num" style={{ textAlign: 'right', fontWeight: c.calls >= 10 ? 700 : 400, color: c.calls >= 10 ? C.coral : c.calls === 0 ? 'var(--muted)' : undefined }}>{c.calls}</td>
                    <td style={{ whiteSpace: 'normal', minWidth: 240 }}>{c.text}
                      {c.pro && <span className="tag" style={{ marginLeft: 6, background: `${C.blue}22`, color: C.blue }}>Pro</span>}
                      {c.note && <div style={{ fontSize: 10, color: C.coral }}>{c.note}</div>}
                    </td>
                    <td><span style={{ fontSize: 10.5, fontWeight: 700, padding: '2px 8px', borderRadius: 999, background: `${col}22`, color: col }}>{c.st}</span></td>
                    <td style={{ color: c.who ? 'var(--text-soft)' : 'var(--muted)' }}>{c.who || '—'}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
      </details>

      {cu && (
        <details className="rd-grp">
          <summary>
            <span className="rd-grp-l"><b>Гомдолтой харилцагчдын бүх тикет</b><i>{cu.n} харилцагч · {cu.tickets} тикет</i></span>
            <span className="rd-grp-r">нэг харилцагчид {(cu.tickets / cu.n).toFixed(1)}</span>
          </summary>
          <div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8, margin: '4px 0 12px' }}>
              {kpi('ХАРИЛЦАГЧ', cu.n, 'гомдол гаргасан', C.blue)}
              {kpi('НИЙТ ТИКЕТ', cu.tickets, `нэг харилцагчид ${(cu.tickets / cu.n).toFixed(1)}`, C.coral)}
              {kpi('ГОМДЛООС БУСАД', cu.other, `гомдол ${cu.tickets - cu.other}`, C.blue)}
              {kpi('ШИЙДЭГДСЭН', cu.solved, `${(cu.solved / cu.tickets * 100).toFixed(1)}%`, C.teal)}
              {kpi('НЭЭЛТТЭЙ', cu.open, cu.openNote, C.violet)}
            </div>
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18, marginBottom: 12 }}>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-soft)', marginBottom: 8 }}>Гомдлоос бусад тикет — ангиллаар ({cu.other})</div>
                {cu.otherCats.map((x, i) => (
                  <div key={i} className="hbar">
                    <div className="hbar-top"><span className="n">{x.n}</span><span className="v" style={{ color: C.blue }}>{x.v}</span></div>
                    <div className="hbar-track"><div className="hbar-fill" style={{ width: `${x.v / Math.max(...cu.otherCats.map(y => y.v), 1) * 100}%`, background: `color-mix(in srgb, ${C.blue} 65%, transparent)` }} /></div>
                  </div>
                ))}
              </div>
              <div>
                <div style={{ fontSize: 11, fontWeight: 700, color: 'var(--text-soft)', marginBottom: 8 }}>Түвшин ба асуудлын төрөл</div>
                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 8 }}>
                  {cu.facts.map((f, i) => (
                    <div key={i} style={{ borderLeft: `3px solid ${C.blue}`, padding: '4px 10px' }}>
                      <div className="num" style={{ fontSize: 17, fontWeight: 800, color: 'var(--fg)' }}>{f.v}</div>
                      <div style={{ fontSize: 10.5, color: 'var(--muted)' }}>{f.l}</div>
                    </div>
                  ))}
                </div>
                {cu.note && <div style={{ fontSize: 11, color: C.coral, marginTop: 10 }}>{cu.note}</div>}
              </div>
            </div>
            <div style={{ overflowX: 'auto' }}>
              <table className="tbl rd-tbl">
                <thead><tr><th>Утас</th><th style={{ textAlign: 'right' }}>Тикет</th><th style={{ textAlign: 'right' }}>Гомдол</th><th>Бусад асуудлын төрөл</th><th>Түвшин</th><th>Нээлттэй</th></tr></thead>
                <tbody>
                  {cu.byPhone.map((r, i) => (
                    <tr key={i}>
                      <td className="num">{r.phone}</td>
                      <td className="num" style={{ textAlign: 'right', fontWeight: 700, color: r.tk >= 7 ? C.coral : undefined }}>{r.tk}</td>
                      <td className="num" style={{ textAlign: 'right', color: r.comp > 1 ? C.coral : undefined, fontWeight: r.comp > 1 ? 700 : 400 }}>{r.comp}</td>
                      <td style={{ whiteSpace: 'normal', minWidth: 240 }}>{r.other}</td>
                      <td className="num">{r.lv}</td>
                      <td style={{ color: r.open === '—' ? 'var(--muted)' : C.violet }}>{r.open}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            {cu.onlyNote && <div style={{ fontSize: 10.5, color: 'var(--muted)', marginTop: 8 }}>{cu.onlyNote}</div>}
          </div>
        </details>
      )}
      {data.note && <div style={{ fontSize: 10.5, color: 'var(--muted)', marginTop: 10 }}>{data.note}</div>}
    </div>
  )
}

function MlineDayChart({ m, sel }: { m: MlineData; sel?: Set<number> }) {
  const days = m.days ?? []
  const w = 1000, h = 280, padB = 40, padT = 18, padL = 32, plot = h - padT - padB
  const [hover, setHover] = useState<number | null>(null)
  const lit = useMountFlag()
  const rows = days.map((d, i) => ({
    d, lab: d.d.slice(5).replace('-', '/'),
    ans: d.dirAns + d.transAns,
    miss: d.dir + d.trans - d.dirAns - d.transAns,
    agents: m.rows.flatMap(r => { const c = r.daily?.[i]; return c ? [{ n: r.n, ext: r.ext, c }] : [] }),
  })).filter((_, i) => !sel || sel.has(i))
  const max = Math.max(...rows.map(r => r.ans + r.miss), 1) * 1.12
  const bw = (w - padL - 8) / (rows.length || 1)
  const barW = Math.min(bw * 0.56, 64)
  const barTr = 'height .5s var(--ease-out), y .5s var(--ease-out), opacity .2s ease'
  const lblFont = { pointerEvents: 'none' as const, fontFamily: 'Space Grotesk,Inter,sans-serif' }
  return (
    <div className="chart-host" onMouseLeave={() => setHover(null)}>
      <svg width="100%" viewBox={`0 0 ${w} ${h}`} preserveAspectRatio="xMidYMid meet">
        {[0, 1, 2, 3, 4].map(g => {
          const y = padT + plot * g / 4
          return (
            <g key={g}>
              <line x1={padL} y1={y} x2={w - 4} y2={y} stroke="var(--c-grid)" />
              <text x={0} y={y + 3} fill="var(--c-axis)" fontSize={10}>{Math.round(max * (1 - g / 4))}</text>
            </g>
          )
        })}
        {rows.map((r, i) => {
          const x = padL + i * bw + (bw - barW) / 2
          const cx = padL + i * bw + bw / 2
          const tot = r.ans + r.miss
          const missBh = lit ? r.miss / max * plot : 0
          const ansBh = lit ? r.ans / max * plot : 0
          const missY = h - padB - missBh
          const ansY = missY - ansBh
          const hv = hover === i
          return (
            <g key={i}>
              <rect x={padL + i * bw} y={padT} width={bw} height={plot + padB} fill="transparent" onMouseEnter={() => setHover(i)} />
              {missBh > 0 && <rect className="hz-bar" x={x} y={missY} width={barW} height={missBh} fill={C.coral} rx={2}
                opacity={hv ? 1 : 0.92} style={{ pointerEvents: 'none', transition: barTr }} />}
              {ansBh > 0 && <rect className="hz-bar" x={x} y={ansY} width={barW} height={ansBh} fill={C.teal} rx={2}
                opacity={hv ? 1 : 0.92} style={{ pointerEvents: 'none', transition: barTr }} />}
              {tot > 0 && (
                <text x={cx} y={ansY - 5} fill="var(--c-lbl-hi)" fontSize={11} textAnchor="middle" fontWeight={600}
                  style={{ ...lblFont, transition: 'y .5s var(--ease-out)' }}>{tot}</text>
              )}
              {ansBh >= 15 && (
                <text x={cx} y={ansY + ansBh / 2 + 4} fill="#0d1b2a" fontSize={10} textAnchor="middle" fontWeight={800} style={lblFont}>
                  {Math.round(r.ans / tot * 100)}%</text>
              )}
              {missBh >= 15 && (
                <text x={cx} y={missY + missBh / 2 + 4} fill="#fff" fontSize={10} textAnchor="middle" fontWeight={700} style={lblFont}>
                  {Math.round(r.miss / tot * 100)}%</text>
              )}
              <text x={cx} y={h - padB + 15} fill="var(--c-lbl)" fontSize={11} textAnchor="middle" style={{ pointerEvents: 'none' }}>
                {r.lab}{r.d.noDur ? '*' : ''}</text>
              <text x={cx} y={h - padB + 29} fill="var(--c-axis)" fontSize={10} textAnchor="middle" style={{ pointerEvents: 'none' }}>{weekday(r.d.d)}</text>
            </g>
          )
        })}
      </svg>
      {hover != null && rows[hover] && (() => {
        const r = rows[hover]
        const leftPct = ((padL + hover * bw + bw / 2) / w) * 100
        return (
          <div className="chart-tip" style={{ left: `clamp(90px, ${leftPct}%, calc(100% - 90px))`, minWidth: 190 }}>
            <div className="chart-tip-h">{r.lab} {weekday(r.d.d)}</div>
            <div className="chart-tip-row"><span><i style={{ background: C.teal }} />Авсан</span><b>{r.ans}</b></div>
            <div className="chart-tip-row"><span><i style={{ background: C.coral }} />Алдсан</span><b>{r.miss}</b></div>
            <div className="chart-tip-row chart-tip-tot"><span>Нийт</span><b>{r.ans + r.miss}</b></div>
            <div className="chart-tip-row" style={{ marginTop: 6 }}><span>Шууд ирсэн</span><b>{r.d.dirAns} / {r.d.dir}</b></div>
            <div className="chart-tip-row"><span>Шилжүүлсэн</span><b>{r.d.transAns} / {r.d.trans}{r.d.noDur ? '*' : ''}</b></div>
            {r.d.ok != null && <div className="chart-tip-row"><span>Амжилттай</span><b>{r.d.ok}</b></div>}
            {r.agents.length > 0 && (
              <>
                <div className="chart-tip-h" style={{ marginTop: 8 }}>
                  {r.agents.some(a => typeof a.c === 'number') ? 'Ажилтан · нийт (шууд + шилж.)' : 'Ажилтан · шууд авсан · шилжиж ирсэн'}
                </div>
                {r.agents.map((a, j) => (
                  <div key={j} className="chart-tip-row"><span>{a.n} <span style={{ opacity: .6 }}>{a.ext}</span></span>
                    {typeof a.c === 'number'
                      ? <b>{a.c}</b>
                      : <b><span style={{ color: C.blue }}>{a.c[0]}</span> · <span style={{ color: C.violet }}>{a.c[1]}</span></b>}</div>
                ))}
              </>
            )}
          </div>
        )
      })()}
    </div>
  )
}

function mkDonutSvg(channels: typeof RA.channels) {
  const size = 140, r = 54, cx = 70, cy = 70, sw = 14
  const C2 = 2 * Math.PI * r
  const tot = channels.reduce((a, c) => a + c.v, 0) || 1
  let off = 0, arcs = ''
  channels.forEach(c => {
    const frac = c.v / tot; const len = C2 * frac
    arcs += `<circle class="dn-arc" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${c.c}" stroke-width="${sw}" stroke-dasharray="${len} ${C2 - len}" stroke-dashoffset="${-off}" transform="rotate(-90 ${cx} ${cy})"/>`
    off += len
  })
  return { svg: `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--c-grid)" stroke-width="${sw}"/>${arcs}</svg>`, tot }
}

function mkSatGaugeSvg(dist: number[]) {
  const resp = dist.reduce((a, b) => a + b, 0)
  const score = resp ? dist.reduce((a, c, i) => a + c * (i + 1), 0) / resp : 0
  const size = 132, r = 50, cx = 66, cy = 66, sw = 11
  const C2 = 2 * Math.PI * r; const len = C2 * (score / 5)
  return { svg: `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}">
    <circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="var(--c-grid)" stroke-width="${sw}"/>
    <circle class="gg-arc" cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${C.gold}" stroke-width="${sw}" stroke-dasharray="${len} ${C2 - len}" stroke-linecap="round" transform="rotate(-90 ${cx} ${cy})" style="filter:drop-shadow(0 0 6px ${C.gold}aa)"/>
  </svg>`, score, resp }
}

// ── Care — MBusiness Plus гүйлгээний тайлан ────────────────────────────────────
type CareNavKey = 'acq' | 'inactive' | 'return' | 'retention'
const CARE_NAV: { key: CareNavKey; label: string }[] = [
  { key: 'acq', label: 'ACQ' },
  { key: 'inactive', label: 'INACTIVE' },
  { key: 'return', label: 'RETURN' },
  { key: 'retention', label: 'RETENTION' },
]
// Theme-aware палет — CSS var()-ууд ашигладаг тул [data-theme] солигдоход автоматаар өөрчлөгдөнө
const careCol = {
  ink: 'var(--fg)', muted: 'var(--muted)', line: 'var(--line)', page: 'var(--bg)',
  card: 'var(--panel)', cardAlt: 'var(--panel-hi)', track: 'var(--track)',
  teal: 'var(--teal)', teal2: 'var(--green)', blue: 'var(--blue)', violet: 'var(--violet)', muted2: 'var(--muted2)',
}
const tint = (color: string, pct = 16) => `color-mix(in srgb, ${color} ${pct}%, ${careCol.card})`

// Care — тайлант долоо хоногууд (огнооны цэс)
type CarePeriodKey = 'p2026-11-01' | 'p2026-09-15'
const CARE_PERIODS: { key: CarePeriodKey; label: string }[] = [
  { key: 'p2026-11-01', label: '2026.11' },
  { key: 'p2026-09-15', label: '2026.09.15 – 2026.09.21' },
]

// ACQ дэд бүлгүүд
type AcqSubKey = 'ontime' | 'mbp' | 'mpos'
const ACQ_SUB: { key: AcqSubKey; label: string }[] = [
  { key: 'ontime', label: 'Ontime' },
  { key: 'mbp', label: 'M Business Plus' },
  { key: 'mpos', label: 'Mpos' },
]

type OntimeAcqData = {
  proCount: number
  careAccess: { total: number; reached: number }
  reasons: string[]
  qpayNew: number
  renewal: { total: number; renewed: number; block: number; mbusinessPlus: number; otherProgram: number; stopped: number }
}
type MbpAcqData = {
  products: { n: string; v: number }[]
  devCust: { exact2: number; twoPlus: number }
  threeDevCustomer: { name: string; items: { n: string; q: number }[] }
  care: { total: number; reached: number }
  reasons: { n: string; pct: number; d: string }[]
}

const CARE_ACQ_DATA: Partial<Record<CarePeriodKey, { ontime: OntimeAcqData; mbp: MbpAcqData }>> = {
  'p2026-09-15': {
    ontime: {
      proCount: 18,
      careAccess: { total: 112, reached: 6 },
      reasons: [
        'Тооллого тайлан мэдээлэл өгсөн',
        'Асуух зүйл гарвал өөрөө холбогдоно',
        'Одоогоор асуух зүйл байхгүй байна',
      ],
      qpayNew: 23,
      renewal: { total: 317, renewed: 129, block: 7, mbusinessPlus: 41, otherProgram: 7, stopped: 30 },
    },
    mbp: {
      products: [
        { n: 'MBusiness Plus - P3 Mini', v: 170 },
        { n: 'MBusiness Plus - T3 Duo', v: 159 },
      ],
      devCust: { exact2: 16, twoPlus: 17 },
      threeDevCustomer: { name: 'Дэлгэрхангай плаза', items: [{ n: 'T3 Duo', q: 2 }, { n: 'P3 Mini', q: 1 }] },
      care: { total: 1297, reached: 256 },
      reasons: [
        { n: 'Сургалт, зөвлөгөө хамгийн өндөр давтамжтай байна', pct: 40.5, d: 'Харилцагчдын тайлбарын хамгийн том хэсэг нь сургалтад урих, сургалтын мэдээлэл өгөх, бараа бүртгэл, тайлан, менежер веб, лояалти зэрэг функцийн талаар зөвлөгөө өгөхтэй холбоотой байна.' },
        { n: 'Холбогдох боломжгүй харилцагч', pct: 10.0, d: 'Утсаа авахгүй байх, дугаар холбогдохгүй байх, утсаа таслах зэрэг шалтгаан нэлээд давтагдсан. Энэ нь дараагийн follow-up шаардлагатай.' },
        { n: 'Бараа бүртгэл, үнэ, тооллогын асуудал', pct: 7.9, d: 'Бараа бүртгэл хийх, хуучин/буруу үнэ татагдах, нийлүүлэгч бүртгэх, бараа нэгтгэл, үлдэгдэл харах зэрэг үйлдэл дээр асуулт.' },
        { n: 'Төхөөрөмжийн асуудал', pct: 6.5, d: 'Карт уншилт, цаас, батарей, SIM сүлжээ, barcode reader зэрэг төхөөрөмжийн ажиллагаатай холбоотой асуудлууд бүртгэгдсэн. Зарим тохиолдолд инженер/суурилуулагч руу шилжүүлсэн байна.' },
        { n: 'Ашиглаж эхлээгүй / буцаах эрсдэлтэй', pct: 6.5, d: 'Төхөөрөмжөө хараахан аваагүй, дэлгүүрээ нээгээгүй, бараа бүртгэлээ дуусгаагүй, ашиглаж эхлэх хугацаа тодорхойгүй зэрэг нөхцөлүүд байна. Мөн буцаах магадлалтай харилцагч бүртгэгдсэн.' },
      ],
    },
  },
}

function AcqStat({ label, value, sub }: { label: string; value: string | number; sub?: string }) {
  return (
    <div style={{
      background: careCol.cardAlt, border: `1px solid ${careCol.line}`, borderRadius: 14,
      padding: '14px 16px', flex: '1 1 140px', minWidth: 140,
    }}>
      <div className="clabel">{label}</div>
      <div className="cbig" style={{ fontSize: 24 }}>{value}</div>
      {sub && <div style={{ fontSize: 11, color: careCol.muted, marginTop: 3 }}>{sub}</div>}
    </div>
  )
}

function AcqOntime({ data }: { data: OntimeAcqData }) {
  const { careAccess, reasons } = data

  return (
    <div className="grid" style={{ gap: 15 }}>
      <div className="substrip">
        <AcqStat label="PRO программ" value={data.proCount} />
        <AcqStat label="Care · Хандах тоо" value={careAccess.total} sub={`Хандсан тоо: ${careAccess.reached}`} />
        <AcqStat label="QPAY ШИНЭ ХОЛБОЛТ" value={data.qpayNew} sub="газар холбуулсан" />
      </div>

      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: careCol.teal }} />Хандалтын мэдээлэл</div>
        </div>
        {reasons.map((r, i) => (
          <div key={i} className="tk-row">
            <div className="tk-l"><span className="tk-mk" style={{ background: careCol.teal }} />{r}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

function AcqMbp({ data }: { data: MbpAcqData }) {
  const { products, devCust, care, reasons, threeDevCustomer } = data
  const successRate = Math.round(care.reached / care.total * 100)
  const prodMax = Math.max(...products.map(p => p.v))

  return (
    <div className="grid" style={{ gap: 15 }}>
      <div className="substrip">
        {products.map(p => <AcqStat key={p.n} label={p.n.replace('MBusiness Plus - ', '')} value={p.v} />)}
        <AcqStat label="Care · Нийт хандсан" value={`${care.reached}/${care.total}`} sub={`${successRate}% хандалт`} />
        <AcqStat label="2+ төхөөрөмжтэй харилцагч" value={devCust.twoPlus} sub={`Яг 2 ширхэг: ${devCust.exact2}`} />
      </div>

      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: careCol.blue }} />Бүтээгдэхүүний тоо ширхэг</div>
        </div>
        {products.map(p => (
          <div key={p.n} className="hbar">
            <div className="hbar-top"><span className="n">{p.n}</span><span className="v">{p.v}</span></div>
            <div className="hbar-track"><div className="hbar-fill" style={{ width: `${p.v / prodMax * 100}%`, background: careCol.blue }} /></div>
          </div>
        ))}
        <div style={{ fontSize: 11, color: careCol.muted, marginTop: 8 }}>
          /Pro-с шилжсэн/ гэж тэмдэглэгдсэн T3 Duo, P3 Mini-үүдийг тухайн төхөөрөмжийн тоонд нь оруулж тооцсон.
        </div>
      </div>

      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: careCol.violet }} />2 төхөөрөмжтэй харилцагч</div>
        </div>
        <div className="tk-row">
          <div className="tk-l"><span className="tk-mk" style={{ background: careCol.teal2 }} />Яг 2 төхөөрөмж авсан харилцагч</div>
          <div className="tk-v">{devCust.exact2}</div>
        </div>
        <div className="tk-row">
          <div className="tk-l"><span className="tk-mk" style={{ background: careCol.blue }} />2 ба түүнээс дээш төхөөрөмжтэй харилцагч</div>
          <div className="tk-v">{devCust.twoPlus}</div>
        </div>
        <div style={{ fontSize: 12, color: careCol.muted, marginTop: 8 }}>
          Үүнээс 1 харилцагч 3 төхөөрөмжтэй байна: <b style={{ color: 'var(--text)' }}>{threeDevCustomer.name}</b> — {threeDevCustomer.items.map(it => `${it.n} × ${it.q}`).join(', ')}
        </div>
      </div>

      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: careCol.teal }} />Амжилттай хандалтын шалтгаанууд</div>
        </div>
        {reasons.map((r, i) => (
          <div key={i} className="hbar">
            <div className="hbar-top"><span className="n">{i + 1}. {r.n}</span><span className="v">{r.pct}%</span></div>
            <div className="hbar-track"><div className="hbar-fill" style={{ width: `${r.pct / reasons[0].pct * 100}%`, background: careCol.teal }} /></div>
            <div style={{ fontSize: 11.5, color: careCol.muted, marginTop: 5 }}>{r.d}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── ACQ › M Business Plus — шинэ харилцагчийн холболт (CareCall) ──
// Эх сурвалж: "Шинэ харилцагчийн холболт ба ашиглалтын тайлан.pdf" (CareCall_2026-11-01_2026-11-17.xlsx).
// «Авсан дуудлага» = 1 бол холбогдсонд тооцов. Амжилт = холбогдсон ÷ тухайн бүлгийн нийт харилцагч.
type CareGroup = { n: string; total: number; reached: number; note?: string }
type MbpConnectData = {
  total: number; reached: number
  pending: { n: number; label: string }   // дуудлага хараахан бүртгэгдээгүй харилцагч
  products: CareGroup[]
  contract: CareGroup[]
  cohorts: CareGroup[]
  scheduleNote: string
  questions: { q: string; c: number }[]
  takeaways: string[]
}
const CARE_ACQ_CONNECT: Partial<Record<CarePeriodKey, MbpConnectData>> = {
  'p2026-11-01': {
    total: 257, reached: 185,
    pending: { n: 28, label: '11.15 – 11.17-нд эхэлсэн' },
    products: [
      { n: 'P3 Mini', total: 129, reached: 94 },
      { n: 'T3 Duo', total: 113, reached: 84 },
      { n: 'T3 Duo + P3 Mini', total: 6, reached: 4 },
      // Pro программ (9 / 3) — Ontime хэсэгт харуулна.
    ],
    contract: [
      { n: 'Шинэ гэрээ', total: 200, reached: 142 },
      { n: 'Pro-с MBusiness Plus руу шилжсэн', total: 57, reached: 43 },
    ],
    cohorts: [
      { n: '11.01 – 11.07', total: 143, reached: 133 },
      { n: '11.08 – 11.14', total: 86, reached: 52, note: '11.10, 11.12-ны бүлэгт холбогдоогүй 24' },
      { n: '11.15 – 11.17', total: 28, reached: 0, note: 'Дуудлага хараахан хийгдээгүй' },
    ],
    scheduleNote: 'Дуудлагын хуваарь (1, 7, 14 дэх өдөр) үргэлжилж байгаа тул сүүлийн хоёр бүлгийн хувь цаашид өснө.',
    questions: [
      { q: 'Сарын төлбөр, урамшуулал хэрхэн тооцогдох вэ? (сарын цикл)', c: 101 },
      { q: 'Бараагаа хэрхэн бүртгэх, татах, үнэ өөрчлөх вэ?', c: 34 },
      { q: 'Карт уншихгүй, гацаад байна — яах вэ? (сүлжээ, Wi-Fi)', c: 18 },
      { q: 'Посын шимтгэл, cashback хэд вэ? Бууруулж болох уу?', c: 17 },
      { q: 'Менежер вэбээр хэрэглэгч, эрх нэмэх, тайлан харах', c: 17 },
      { q: 'Сканнер, keyboard болон бусад тохиргоо хийх', c: 15 },
      { q: 'QPay, Toki, E-barimt, данс хэрхэн холбох вэ?', c: 14 },
      { q: 'Баримт хэвлэх: НӨАТ, дотоод баримт, буцаалт, шошго', c: 12 },
      { q: 'Пос нэгтгэл хийх, мөнгө данс руу хэзээ орох вэ?', c: 9 },
      { q: 'Хөнгөлөлт тохируулах, бэлэгтэй хүрд эргүүлэх', c: 8 },
    ],
    takeaways: [
      '257 шинэ харилцагчийн 72% (185)-тай холбогдсон; эхний 7 хоногийн бүлэгт 93% хүрсэн.',
      '11.15-аас хойш эхэлсэн 28, мөн 11.10 ба 11.12-ны 24 харилцагчид дахин залгах.',
      'T3 Duo 74%, P3 Mini 73% амжилттай; Pro программын харилцагчид (33%) анхаарах.',
      'Төлбөр, урамшуулал ба бараа бүртгэлийн асуултад зориулсан товч заавар (FAQ) бэлдэх.',
    ],
  },
}

// ── ACQ › Ontime — Pro программын шинэ харилцагч (CareCall) + Pro сунгалт ──
// Pro программ: мөн PDF-ийн бүтээгдэхүүний задаргаа (9 харилцагч, 3 холбогдсон). Pro сунгалт — хэрэглэгчээс (10-р сар 100%).
type OntimeProData = {
  pro: CareGroup
  // Сунгалт: ok/total өгвөл хувь нь тэндээс тооцогдоно; trial = туршилтын хоног дээр буй газар
  renewal: { month: string; pct?: number; ok?: number; total?: number; trial?: number }
  target?: { goal: number; current: number }   // сунгалтын төлөвлөгөө (₮) — хэрэглэгчээс
}
const CARE_ACQ_ONTIME_PRO: Partial<Record<CarePeriodKey, OntimeProData>> = {
  'p2026-11-01': {
    // «Care хандалт ба гэрээ – 2026.11.pdf» (11.01–11.30): Pro программ 17 гэрээ, 4 хандсан.
    pro: { n: 'Pro программ', total: 17, reached: 4, note: 'ACTIVE 14 · TREATMENT_SUSPEND 3 · огт холбогдоогүй 13' },
    // Хэрэглэгчээс: 11-р сарын 17 Pro гэрээнээс 13 амжилттай сунгагдсан, 1 газар туршилтын хоног дээр.
    renewal: { month: '11-р сар', ok: 13, total: 17, trial: 1 },
  },
}

// ── ACQ — Care хандалт ба гэрээ (сарын нийт) ──
// Эх сурвалж: «Care хандалт ба гэрээ – 2026.11.pdf» (CareCall экспорт 11.01–11.30; Pro 17 мөр, MBusiness Plus 405 мөр).
// Гэрээ бүрт Care1–Care4 гэсэн 4 дуудлага төлөвлөгдөнө. Хандсан гэрээ = «Авсан дуудлага» ≥ 1.
type CareMonthRow = { n: string; contracts: number; planned: number; answered: number; reached: number; warn?: boolean }
type CareMonthData = {
  range: string
  total: CareMonthRow
  products: CareMonthRow[]
  split: { n: string; newC: number; newR: number; migC: number; migR: number }[]
  status: { n: string; active: number; suspend: number; block: number }[]
  takeaways: string[]
}
const CARE_ACQ_MONTH: Partial<Record<CarePeriodKey, CareMonthData>> = {
  'p2026-11-01': {
    range: '2026.11.01 – 11.30',
    total: { n: 'НИЙТ', contracts: 422, planned: 1685, answered: 355, reached: 354 },
    products: [
      { n: 'P3 Mini', contracts: 224, planned: 896, answered: 195, reached: 195 },
      { n: 'T3 Duo', contracts: 170, planned: 680, answered: 146, reached: 145 },
      { n: 'P3 Mini + T3 Duo', contracts: 11, planned: 44, answered: 10, reached: 10 },
      { n: 'Pro программ', contracts: 17, planned: 65, answered: 4, reached: 4, warn: true },
    ],
    split: [
      { n: 'P3 Mini', newC: 184, newR: 156, migC: 40, migR: 39 },
      { n: 'T3 Duo', newC: 123, newR: 107, migC: 47, migR: 38 },
      { n: 'P3 Mini + T3 Duo', newC: 6, newR: 6, migC: 5, migR: 4 },
    ],
    status: [
      { n: 'P3 Mini', active: 12, suspend: 211, block: 1 },
      { n: 'T3 Duo', active: 10, suspend: 159, block: 1 },
      { n: 'P3 Mini + T3 Duo', active: 1, suspend: 10, block: 0 },
      { n: 'Pro программ', active: 14, suspend: 3, block: 0 },
    ],
    takeaways: [
      'Pro программын хандалт 23.5% — 17 гэрээнээс ердөө 4-т нь Care дуудлагаар холбогдсон. MBusiness Plus-ийн бүтээгдэхүүнүүд 85%-иас дээш.',
      '68 гэрээнд огт холбогдоогүй (P3 Mini 29 · T3 Duo 25 · Pro программ 13 · хосолсон 1) — дахин залгах жагсаалт болгох.',
      '405 MBusiness Plus гэрээний 92 нь (23%) Pro программаас шилжсэн; шилжсэн P3 Mini-д хандалт хамгийн өндөр (97.5%).',
      'Нийт гэрээний 90.8% (383) нь TREATMENT_SUSPEND төлөвтэй; ACTIVE 37, BLOCK 2.',
    ],
  },
}

function CareMonthSummary({ data }: { data: CareMonthData }) {
  const t = data.total
  const never = t.contracts - t.reached
  return (
    <div className="card" style={{ marginBottom: 15 }}>
      <div className="card-h">
        <div className="card-title"><span className="tdot" style={{ background: careCol.blue }} />Care хандалт ба гэрээ — сарын нийт</div>
        <div style={{ fontSize: 11, color: careCol.muted }}>{data.range} · Pro программ + MBusiness Plus</div>
      </div>
      <div className="substrip" style={{ marginBottom: 8 }}>
        <AcqStat label="Шинээр үүссэн гэрээ" value={fmt(t.contracts)} />
        <AcqStat label="Төлөвлөсөн Care дуудлага" value={fmt(t.planned)} sub="Care1–Care4 · гэрээ бүрт 4" />
        <AcqStat label="Авсан дуудлага" value={fmt(t.answered)} sub="харилцагч утсаа авсан" />
        <AcqStat label="Хандалт" value={`${pct1(t.reached, t.contracts)}%`} sub={`Хандсан гэрээ: ${t.contracts}-аас ${t.reached}`} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 10, marginBottom: 10 }}>
        {data.products.map(p => {
          const rate = p.reached / p.contracts * 100
          const col = p.warn ? 'var(--coral, #e5484d)' : careCol.blue
          const cell = (l: string, v: number) => (
            <div><div style={{ fontSize: 10, color: careCol.muted, textTransform: 'uppercase', letterSpacing: 0.5 }}>{l}</div><div style={{ fontSize: 15, fontWeight: 700, color: careCol.ink }}>{fmt(v)}</div></div>
          )
          return (
            <div key={p.n} style={{ border: `1px solid ${careCol.line}`, borderRadius: 12, padding: '10px 12px', background: p.warn ? tint('var(--coral, #e5484d)', 8) : careCol.card }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: 6 }}>
                <b style={{ fontSize: 12.5, color: careCol.ink }}>{p.n}</b>
                <b style={{ fontSize: 14, color: col }}>{rate.toFixed(1)}%</b>
              </div>
              <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 6 }}>
                {cell('Гэрээ', p.contracts)}{cell('Төлөвл.', p.planned)}{cell('Авсан', p.answered)}{cell('Хандсан', p.reached)}
              </div>
              <div className="hbar-track" style={{ marginTop: 8, height: 5 }}><div className="hbar-fill" style={{ width: `${rate}%`, background: col }} /></div>
            </div>
          )
        })}
      </div>
      <div style={{ fontSize: 11.5, color: careCol.muted }}>
        Хандалт = «Авсан дуудлага» ≥ 1 бүхий гэрээ. <b style={{ color: 'var(--coral, #e5484d)' }}>{never}</b> гэрээнд Care дуудлагаар нэг ч удаа холбогдоогүй.
      </div>
    </div>
  )
}

function AcqMbpMonth({ data }: { data: CareMonthData }) {
  const CORAL = 'var(--coral, #e5484d)'
  const rowsAll = [...data.products, data.total]
  const never = data.products.map(p => ({ n: p.n, v: p.contracts - p.reached, warn: p.warn })).sort((a, b) => b.v - a.v)
  const neverTot = never.reduce((s, r) => s + r.v, 0)
  const neverMax = Math.max(...never.map(r => r.v), 1)
  const sp = data.split.reduce((a, r) => ({ newC: a.newC + r.newC, newR: a.newR + r.newR, migC: a.migC + r.migC, migR: a.migR + r.migR }), { newC: 0, newR: 0, migC: 0, migR: 0 })
  const st = data.status.reduce((a, r) => ({ active: a.active + r.active, suspend: a.suspend + r.suspend, block: a.block + r.block }), { active: 0, suspend: 0, block: 0 })
  const stTot = st.active + st.suspend + st.block
  const ST_COL = { active: careCol.teal, suspend: careCol.blue, block: CORAL }
  const numTd = { textAlign: 'right' as const }
  const totRow = { background: careCol.cardAlt, fontWeight: 700 }
  return (
    <div className="grid" style={{ gap: 15 }}>
      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: careCol.blue }} />Бүтээгдэхүүнээр — Care хандалт</div>
          <div style={{ fontSize: 11, color: careCol.muted }}>Хандсан гэрээ ÷ нийт гэрээ</div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Бүтээгдэхүүн</th>
                <th style={numTd}>Гэрээ</th><th style={numTd}>Төлөвлөсөн</th><th style={numTd}>Авсан</th><th style={numTd}>Хандсан гэрээ</th>
                <th style={numTd}>Хандалт %</th><th className="barcell" />
              </tr>
            </thead>
            <tbody>
              {rowsAll.map(r => {
                const isTot = r === data.total
                const rate = r.reached / r.contracts * 100
                const col = r.warn ? CORAL : careCol.blue
                return (
                  <tr key={r.n} style={isTot ? totRow : r.warn ? { background: tint(CORAL, 10) } : undefined}>
                    <td className="name">{r.n}{!isTot && r.n !== 'Pro программ' ? <span style={{ color: careCol.muted, fontSize: 11 }}> · MBusiness Plus</span> : null}</td>
                    <td style={numTd}>{fmt(r.contracts)}</td>
                    <td style={numTd}>{fmt(r.planned)}</td>
                    <td style={numTd}>{fmt(r.answered)}</td>
                    <td style={numTd}>{fmt(r.reached)}</td>
                    <td style={{ ...numTd, fontWeight: 700, color: isTot ? undefined : col }}>{rate.toFixed(1)}%</td>
                    <td className="barcell">{!isTot && <div className="tbl-bar"><span style={{ width: `${rate}%`, background: col }} /></div>}</td>
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div style={{ fontSize: 11, color: careCol.muted, marginTop: 8 }}>
          Төлөвлөсөн = «Нийт дуудлага», Авсан = «Авсан дуудлага». Олон бүтээгдэхүүнтэй гэрээг нэг удаа тоолж «P3 Mini + T3 Duo» бүлэгт оруулсан.
          MBusiness Plus-ийн бүтээгдэхүүнүүд 85%-иас дээш; Pro программ дөрөвний нэгд ч хүрэхгүй байна.
        </div>
      </div>

      <div className="two grid" style={{ gap: 15 }}>
        <div className="card">
          <div className="card-h">
            <div className="card-title"><span className="tdot" style={{ background: careCol.teal }} />MBusiness Plus — шинэ болон Pro-с шилжсэн гэрээ</div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="tbl">
              <thead>
                <tr>
                  <th />
                  <th colSpan={3} style={{ textAlign: 'center', color: careCol.blue }}>Шинэ</th>
                  <th colSpan={3} style={{ textAlign: 'center', color: C.gold }}>Pro-с шилжсэн</th>
                </tr>
                <tr>
                  <th style={{ textAlign: 'left' }}>Бүтээгдэхүүн</th>
                  <th style={numTd}>Гэрээ</th><th style={numTd}>Хандсан</th><th style={numTd}>%</th>
                  <th style={numTd}>Гэрээ</th><th style={numTd}>Хандсан</th><th style={numTd}>%</th>
                </tr>
              </thead>
              <tbody>
                {[...data.split, { n: 'Нийт', ...sp }].map(r => (
                  <tr key={r.n} style={r.n === 'Нийт' ? totRow : undefined}>
                    <td className="name">{r.n}</td>
                    <td style={numTd}>{r.newC}</td><td style={numTd}>{r.newR}</td>
                    <td style={{ ...numTd, fontWeight: 700 }}>{pct1(r.newR, r.newC)}%</td>
                    <td style={numTd}>{r.migC}</td><td style={numTd}>{r.migR}</td>
                    <td style={{ ...numTd, fontWeight: 700 }}>{pct1(r.migR, r.migC)}%</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          <div style={{ fontSize: 11, color: careCol.muted, marginTop: 8 }}>
            {sp.newC + sp.migC} MBusiness Plus гэрээний {sp.migC} нь ({Math.round(sp.migC / (sp.newC + sp.migC) * 100)}%) Pro программаас шилжсэн. Шилжсэн P3 Mini-д хандалт хамгийн өндөр (97.5%).
          </div>
        </div>
        <div className="card">
          <div className="card-h">
            <div className="card-title"><span className="tdot" style={{ background: CORAL }} />Огт холбогдоогүй гэрээ — {neverTot}</div>
          </div>
          {never.map(r => (
            <div key={r.n} className="hbar">
              <div className="hbar-top"><span className="n">{r.n}</span><span className="v">{r.v} · {pct1(r.v, neverTot)}%</span></div>
              <div className="hbar-track"><div className="hbar-fill" style={{ width: `${r.v / neverMax * 100}%`, background: r.warn ? CORAL : careCol.muted2 }} /></div>
            </div>
          ))}
          <div style={{ fontSize: 11, color: careCol.muted, marginTop: 8 }}>Care дуудлагаар нэг ч удаа холбогдоогүй гэрээ — дахин залгах жагсаалт болгож болно.</div>
        </div>
      </div>

      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: careCol.violet }} />Гэрээний төлөв — одоогийн</div>
          <div style={{ fontSize: 11, color: careCol.muted }}>{stTot} гэрээ</div>
        </div>
        <div style={{ display: 'flex', height: 22, borderRadius: 8, overflow: 'hidden', background: careCol.track }}>
          {(['active', 'suspend', 'block'] as const).map(k => (
            <div key={k} title={`${k} · ${st[k]}`} style={{ width: `${st[k] / stTot * 100}%`, background: ST_COL[k] }} />
          ))}
        </div>
        <div className="legend" style={{ marginTop: 12 }}>
          {([['active', 'ACTIVE'], ['suspend', 'TREATMENT_SUSPEND'], ['block', 'BLOCK']] as const).map(([k, l]) => (
            <div key={k} className="lg">
              <div className="lg-l"><span className="lg-mk" style={{ background: ST_COL[k] }} />{l}</div>
              <div><span className="lg-v">{st[k]}</span><span className="lg-c">{pct1(st[k], stTot)}%</span></div>
            </div>
          ))}
        </div>
        <div style={{ overflowX: 'auto', marginTop: 10 }}>
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Бүтээгдэхүүн</th>
                <th style={numTd}>ACTIVE</th><th style={numTd}>TREATMENT_SUSPEND</th><th style={numTd}>BLOCK</th><th style={numTd}>Нийт</th>
              </tr>
            </thead>
            <tbody>
              {[...data.status, { n: 'НИЙТ', ...st }].map(r => (
                <tr key={r.n} style={r.n === 'НИЙТ' ? totRow : undefined}>
                  <td className="name">{r.n}</td>
                  <td style={numTd}>{r.active}</td><td style={numTd}>{r.suspend}</td><td style={numTd}>{r.block}</td>
                  <td style={{ ...numTd, fontWeight: 700 }}>{r.active + r.suspend + r.block}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div style={{ fontSize: 11, color: careCol.muted, marginTop: 8 }}>
          Нийт гэрээний {pct1(st.suspend, stTot)}% ({st.suspend}) нь TREATMENT_SUSPEND төлөвтэй. Pro программын 17 гэрээнээс 14 нь ACTIVE.
        </div>
      </div>

      <CareTakeaways items={data.takeaways} />
    </div>
  )
}

const pct1 = (a: number, b: number) => (b ? a / b * 100 : 0).toFixed(1)

function AcqOntimePro({ data }: { data: OntimeProData }) {
  const { pro, renewal, target } = data
  const tPct = target ? target.current / target.goal * 100 : 0
  const rnPct = renewal.ok != null && renewal.total ? renewal.ok / renewal.total * 100 : (renewal.pct ?? 0)
  const rnPctTxt = `${Math.round(rnPct)}`
  return (
    <div className="grid" style={{ gap: 15 }}>
      <div className="substrip">
        <AcqStat label="Pro программ" value={pro.total} sub="шинэ харилцагч" />
        <AcqStat label="Холбогдсон" value={`${pro.reached}/${pro.total}`} sub={`${pct1(pro.reached, pro.total)}% холболтын амжилт`} />
        <AcqStat label={`Pro сунгалт · ${renewal.month}`} value={`${rnPctTxt}%`}
          sub={renewal.ok != null
            ? `${renewal.total}-аас ${renewal.ok} амжилттай сунгагдсан${renewal.trial ? ` · ${renewal.trial} газар туршилтын хоног дээр` : ''}`
            : 'сунгалтын гүйцэтгэл'} />
        {target && (
          <AcqStat label="Сунгалт · Target-ийн гүйцэтгэл" value={`${tPct.toFixed(1)}%`}
            sub={`${fmt(target.current)}₮ / ${fmt(target.goal)}₮`} />
        )}
      </div>
      <div className="two grid" style={{ gap: 15 }}>
        <div className="card">
          <div className="card-h">
            <div className="card-title"><span className="tdot" style={{ background: careCol.blue }} />Pro программ — холболтын амжилт</div>
          </div>
          <CareRateRows rows={[pro]} />
          <div style={{ fontSize: 11, color: careCol.muted, marginTop: 8 }}>
            11-р сарын нийтээр (11.01–11.30) MBusiness Plus-ийн бүтээгдэхүүнүүд 85%-иас дээш байхад Pro программын хандалт 23.5% — дөрөвний нэгд ч хүрэхгүй, анхаарах.
          </div>
        </div>
        <div className="card">
          <div className="card-h">
            <div className="card-title"><span className="tdot" style={{ background: careCol.teal }} />Pro сунгалт — {renewal.month}</div>
          </div>
          <div className="hbar">
            <div className="hbar-top">
              <span className="n">Сунгалтын гүйцэтгэл{renewal.ok != null ? ` · ${renewal.ok}/${renewal.total}` : ''}</span>
              <span className="v" style={{ color: careCol.teal }}>{rnPctTxt}%</span>
            </div>
            <div className="hbar-track"><div className="hbar-fill" style={{ width: `${Math.min(rnPct, 100)}%`, background: careCol.teal }} /></div>
          </div>
          {renewal.ok != null && renewal.total != null && (
            <div style={{ marginTop: 10 }}>
              <div className="tk-row">
                <div className="tk-l"><span className="tk-mk" style={{ background: careCol.teal }} />Амжилттай сунгагдсан</div>
                <div className="tk-v">{renewal.ok}</div>
              </div>
              {!!renewal.trial && (
                <div className="tk-row">
                  <div className="tk-l"><span className="tk-mk" style={{ background: C.gold }} />Туршилтын хоног дээр</div>
                  <div className="tk-v">{renewal.trial}</div>
                </div>
              )}
              <div className="tk-row">
                <div className="tk-l"><span className="tk-mk" style={{ background: careCol.muted2 }} />Нийт Pro гэрээ</div>
                <div className="tk-v">{renewal.total}</div>
              </div>
            </div>
          )}
          {target && (
            <div style={{ marginTop: 14, paddingTop: 12, borderTop: `1px dashed ${careCol.line}` }}>
              <div className="tk-row">
                <div className="tk-l"><span className="tk-mk" style={{ background: careCol.muted2 }} />Сунгалтын Target</div>
                <div className="tk-v">{fmt(target.goal)}₮</div>
              </div>
              <div className="tk-row">
                <div className="tk-l"><span className="tk-mk" style={{ background: careCol.blue }} />Одоогоор</div>
                <div className="tk-v">{fmt(target.current)}₮</div>
              </div>
              <div className="tk-row">
                <div className="tk-l"><span className="tk-mk" style={{ background: C.gold }} />Үлдэгдэл</div>
                <div className="tk-v">{fmt(target.goal - target.current)}₮</div>
              </div>
              <div className="hbar" style={{ marginTop: 6 }}>
                <div className="hbar-top"><span className="n">Target-ийн гүйцэтгэл</span><span className="v" style={{ color: careCol.blue }}>{tPct.toFixed(1)}%</span></div>
                <div className="hbar-track"><div className="hbar-fill" style={{ width: `${Math.min(tPct, 100)}%`, background: careCol.blue }} /></div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  )
}

function CareRateRows({ rows, base, warnBelow = 50 }: { rows: CareGroup[]; base?: number; warnBelow?: number }) {
  return (
    <>
      {rows.map(r => {
        const rate = r.total ? r.reached / r.total * 100 : 0
        const col = rate < warnBelow ? 'var(--coral, #e5484d)' : careCol.blue
        return (
          <div key={r.n} className="hbar">
            <div className="hbar-top">
              <span className="n">{r.n}</span>
              <span className="v" style={{ color: col }}>{rate.toFixed(1)}%</span>
            </div>
            <div className="hbar-track"><div className="hbar-fill" style={{ width: `${rate}%`, background: col }} /></div>
            <div style={{ fontSize: 11, color: careCol.muted, marginTop: 4 }}>
              {r.total} харилцагч{base ? ` (${Math.round(r.total / base * 100)}%)` : ''} · {r.reached} холбогдсон{r.note ? ` · ${r.note}` : ''}
            </div>
          </div>
        )
      })}
    </>
  )
}

function CareTakeaways({ items, start = 1 }: { items: string[]; start?: number }) {
  return (
    <div className="card">
      <div className="card-h">
        <div className="card-title"><span className="tdot" style={{ background: C.gold }} />Дүгнэлт ба дараагийн алхам</div>
      </div>
      {items.map((t, i) => (
        <div key={i} className="tk-row" style={{ alignItems: 'flex-start' }}>
          <div className="tk-l" style={{ alignItems: 'flex-start' }}>
            <b style={{ color: C.gold, minWidth: 18 }}>{start + i}</b><span>{t}</span>
          </div>
        </div>
      ))}
    </div>
  )
}

function AcqMbpConnect({ data }: { data: MbpConnectData }) {
  const notReached = data.total - data.reached
  const exclBase = data.total - data.pending.n
  const qMax = Math.max(...data.questions.map(q => q.c), 1)
  return (
    <div className="grid" style={{ gap: 15 }}>
      <div className="substrip">
        <AcqStat label="Нийт шинэ харилцагч" value={data.total} />
        <AcqStat label="Холбогдсон" value={data.reached} sub="утсаа авсан" />
        <AcqStat label="Холболтын амжилт" value={`${pct1(data.reached, data.total)}%`}
          sub={`Дуудлагагүй ${data.pending.n}-г хасвал ${pct1(data.reached, exclBase)}% (${exclBase}-өөс ${data.reached})`} />
        <AcqStat label="Холбогдоогүй" value={notReached} sub={`${data.pending.label} ${data.pending.n}-д дуудлага хараахан бүртгэгдээгүй`} />
      </div>

      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: careCol.blue }} />Бүтээгдэхүүнээр холболтын амжилт</div>
        </div>
        <CareRateRows rows={data.products} base={data.total} />
      </div>

      <div className="two grid" style={{ gap: 15 }}>
        <div className="card">
          <div className="card-h">
            <div className="card-title"><span className="tdot" style={{ background: careCol.teal }} />Гэрээний төрлөөр</div>
          </div>
          <CareRateRows rows={data.contract} base={data.total} />
        </div>
        <div className="card">
          <div className="card-h">
            <div className="card-title"><span className="tdot" style={{ background: careCol.violet }} />Эхэлсэн долоо хоногоор</div>
          </div>
          <CareRateRows rows={data.cohorts} warnBelow={0.1} />
          <div style={{ fontSize: 11, color: careCol.muted, marginTop: 8 }}>{data.scheduleNote}</div>
        </div>
      </div>

      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: careCol.teal }} />Харилцагчдын топ 10 асуулт</div>
          <div style={{ fontSize: 11, color: careCol.muted }}>холбогдсон {data.reached} дуудлагаас</div>
        </div>
        {data.questions.map((q, i) => (
          <div key={i} className="hbar">
            <div className="hbar-top">
              <span className="n">{i + 1}. {q.q}</span>
              <span className="v">{q.c} · {pct1(q.c, data.reached)}%</span>
            </div>
            <div className="hbar-track"><div className="hbar-fill" style={{ width: `${q.c / qMax * 100}%`, background: careCol.teal }} /></div>
          </div>
        ))}
        <div style={{ fontSize: 11, color: careCol.muted, marginTop: 8 }}>Нэг дуудлагад хэд хэдэн сэдэв орж болно.</div>
      </div>

      <CareTakeaways items={data.takeaways} />
    </div>
  )
}

// ── INACTIVE › M Business Plus — сарын ашиглалтын тайлан (ашиглалтгүй харилцагчид залгасан дүн) ──
// Эх сурвалж: мөн PDF (10сар ашиглалт.xlsx · merchant_type = «Ашиглалтгүй»).
type InactiveUsageData = {
  month: string
  total: number
  status: { n: string; v: number; c: string; called: boolean }[]
  notes: string[]
  reasons: { n: string; count: number; fixable?: boolean }[]
  reasonNote: string
  takeaways: string[]
  // «Care хандалт ба гэрээ – 2026.11-asuudal.pdf» — MBusiness Plus хандсан гэрээний Care тэмдэглэлийн ангилал
  careTopics?: { range: string; base: number; items: { n: string; c: number; risk?: boolean }[] }
}
const CARE_INACTIVE_USAGE: Partial<Record<CarePeriodKey, InactiveUsageData>> = {
  'p2026-11-01': {
    month: '10-р сар',
    total: 267,
    status: [
      { n: 'Амжилттай', v: 121, c: careCol.blue, called: true },
      { n: 'Холбогдох боломжгүй', v: 11, c: '#e07b24', called: true },
      { n: 'Утсаа аваагүй', v: 10, c: '#f0bf8f', called: true },
      { n: 'Хараахан залгаагүй', v: 125, c: careCol.muted2, called: false },
    ],
    notes: [
      'Залгасан бүлэг: 9-р сард мэдээлэлгүй (10-р сард шинээр нэмэгдсэн) 143 харилцагчаас 142 — 99%-ийг хамарсан. Залгалт 11.04 – 11.07-нд хийгдсэн.',
      'Үлдсэн 124 (9-р сартай харьцуулахад буурсан 64, өссөн 60) харилцагчид хараахан холбогдоогүй.',
      'Холбогдож чадаагүй 21 харилцагчид (боломжгүй 11, утсаа аваагүй 10) өөр дугаараар дахин холбогдох шаардлагатай.',
    ],
    reasons: [
      { n: 'Бизнесийн онцлог', count: 71 },
      { n: 'Борлуулалт буурсан', count: 14 },
      { n: 'Төхөөрөмж, сүлжээний гэмтэл', count: 13, fixable: true },
      { n: 'Сургалт дутмаг', count: 11, fixable: true },
      { n: 'Бусад банкнаас зээлтэй', count: 7 },
    ],
    reasonNote: 'Төхөөрөмжийн гэмтэл ба сургалт дутмаг (24 харилцагч, 21%) нь манай талаас шууд шийдэж болох шалтгаан.',
    takeaways: [
      'Ашиглалтгүй 142 харилцагчийн 85%-тай холбогдсон; 9-р сарын мэдээлэлтэй 124 харилцагч дараагийн ээлжинд.',
      'Гэмтэл ба сургалт дутмаг (21%) — техникч илгээх, онлайн сургалтад урих.',
    ],
    careTopics: {
      range: '2026.11.01 – 11.30',
      base: 350,
      items: [
        { n: 'Хэвийн ашиглаж байна, асуух зүйлгүй', c: 163 },
        { n: 'Төлбөр, урамшуулал, сарын циклийн мэдээлэл', c: 146 },
        { n: 'Бараа бүртгэл, үлдэгдэл, бараа хуулалт', c: 63 },
        { n: 'Ашиглаж эхлээгүй (нээгээгүй, аваагүй)', c: 53, risk: true },
        { n: 'Сургалт, заавар', c: 47 },
        { n: 'Техникийн асуудал (карт, гацалт, сүлжээ)', c: 37, risk: true },
        { n: 'Менежер вэб, хэрэглэгчийн эрх, тохиргоо', c: 26 },
        { n: 'Кассын үйлдэл (хувааж төлөх, хөнгөлөлт)', c: 24 },
        { n: 'Баримт, е-баримт, НӨАТ', c: 22 },
        { n: 'Пос нэгтгэл, гүйлгээ, данс', c: 21 },
        { n: 'Посын шимтгэл, cashback', c: 21 },
      ],
    },
  },
}

function InactiveUsageView({ data }: { data: InactiveUsageData }) {
  const called = data.status.filter(s => s.called).reduce((t, s) => t + s.v, 0)
  const success = data.status[0].v
  const rBase = data.reasons.reduce((t, r) => t + r.count, 0)
  const rMax = Math.max(...data.reasons.map(r => r.count), 1)
  const FIX = '#e07b24'
  return (
    <div className="grid" style={{ gap: 15 }}>
      <div className="substrip">
        <AcqStat label={`${data.month} ашиглалтгүй`} value={data.total} sub="харилцагч" />
        <AcqStat label="Залгасан" value={called} sub={`нийтийн ${pct1(called, data.total)}%`} />
        <AcqStat label="Амжилттай холбогдсон" value={success} sub={`нийтийн ${pct1(success, data.total)}%`} />
        <AcqStat label="Залгасан дундах амжилт" value={`${pct1(success, called)}%`} />
      </div>

      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: careCol.blue }} />{data.total} харилцагчийн холболтын төлөв</div>
        </div>
        <div style={{ display: 'flex', height: 22, borderRadius: 8, overflow: 'hidden', background: careCol.track }}>
          {data.status.map(s => (
            <div key={s.n} title={`${s.n} · ${s.v}`} style={{ width: `${s.v / data.total * 100}%`, background: s.c }} />
          ))}
        </div>
        <div className="legend" style={{ marginTop: 12 }}>
          {data.status.map(s => (
            <div key={s.n} className="lg">
              <div className="lg-l"><span className="lg-mk" style={{ background: s.c }} />{s.n}</div>
              <div>
                <span className="lg-v">{s.v}</span>
                <span className="lg-c">нийтийн {pct1(s.v, data.total)}%{s.called ? ` · залгасны ${pct1(s.v, called)}%` : ''}</span>
              </div>
            </div>
          ))}
        </div>
        <div style={{ marginTop: 10, display: 'flex', flexDirection: 'column', gap: 6 }}>
          {data.notes.map((n, i) => <div key={i} style={{ fontSize: 11.5, color: careCol.muted }}>{n}</div>)}
        </div>
      </div>

      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: careCol.violet }} />Ашиглаагүй шалтгаан</div>
          <div style={{ fontSize: 11, color: careCol.muted }}>шалтгаан бүртгэгдсэн {rBase} харилцагчаас</div>
        </div>
        {data.reasons.map(r => (
          <div key={r.n} className="hbar">
            <div className="hbar-top">
              <span className="n">{r.n}</span>
              <span className="v">{r.count} · {pct1(r.count, rBase)}%</span>
            </div>
            <div className="hbar-track"><div className="hbar-fill" style={{ width: `${r.count / rMax * 100}%`, background: r.fixable ? FIX : careCol.blue }} /></div>
          </div>
        ))}
        <div style={{ fontSize: 11.5, color: careCol.muted, marginTop: 8 }}>
          <span className="lg-mk" style={{ background: FIX, display: 'inline-block', marginRight: 6 }} />{data.reasonNote}
        </div>
      </div>

      {data.careTopics && (() => {
        const ct = data.careTopics
        const ctMax = Math.max(...ct.items.map(i => i.c), 1)
        let rank = 0
        return (
          <div className="card">
            <div className="card-h">
              <div className="card-title"><span className="tdot" style={{ background: careCol.blue }} />Care хандалтын топ 10 төрөл</div>
              <div style={{ fontSize: 11, color: careCol.muted }}>MBusiness Plus · хандсан {ct.base} гэрээ · {ct.range}</div>
            </div>
            {ct.items.map((it, i) => {
              if (i === 0 || it.c !== ct.items[i - 1].c) rank = i + 1
              const col = it.risk ? FIX : careCol.blue
              return (
                <div key={it.n} className="hbar">
                  <div className="hbar-top">
                    <span className="n"><b style={{ color: col, display: 'inline-block', minWidth: 22 }}>{rank}</b>{it.n}</span>
                    <span className="v">{it.c} · {pct1(it.c, ct.base)}%</span>
                  </div>
                  <div className="hbar-track"><div className="hbar-fill" style={{ width: `${it.c / ctMax * 100}%`, background: col }} /></div>
                </div>
              )
            })}
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 11.5, color: careCol.muted, marginTop: 8 }}>
              <span><span className="lg-mk" style={{ background: careCol.blue, display: 'inline-block', marginRight: 6 }} />мэдээлэл, заавар</span>
              <span><span className="lg-mk" style={{ background: FIX, display: 'inline-block', marginRight: 6 }} />асуудал, эрсдэл</span>
              <span>Нэг гэрээ хэд хэдэн төрөлд орж болно; Care тэмдэглэлийг түлхүүр үгээр ангилсан.</span>
            </div>
          </div>
        )
      })()}

      <CareTakeaways items={data.takeaways} start={1} />
    </div>
  )
}

function SubDataPending({ label }: { label: string }) {
  return (
    <div style={{ background: careCol.card, border: `1px solid ${careCol.line}`, borderRadius: 16, padding: 48, textAlign: 'center', color: careCol.muted, fontSize: 13.5 }}>
      «{label}» дата удахгүй нэмэгдэнэ.
    </div>
  )
}

function AcqSection({ period }: { period: CarePeriodKey }) {
  const data = CARE_ACQ_DATA[period]
  const connect = CARE_ACQ_CONNECT[period]
  const ontimePro = CARE_ACQ_ONTIME_PRO[period]
  const month = CARE_ACQ_MONTH[period]
  const [sub, setSub] = useState<AcqSubKey>(data || ontimePro ? 'ontime' : connect ? 'mbp' : 'ontime')
  return (
    <div>
      {month && <CareMonthSummary data={month} />}
      <div className="subnav-row">
        <div className="subnav" style={{ marginBottom: 15 }}>
          {ACQ_SUB.map(s => (
            <button key={s.key} type="button" className={sub === s.key ? 'on' : ''} onClick={() => setSub(s.key)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      {sub === 'mpos' ? (
        <SubDataPending label="Mpos" />
      ) : sub === 'mbp' && month ? (
        <>
          <AcqMbpMonth data={month} />
          {connect && (
            <details className="rd-grp" style={{ marginTop: 15 }}>
              <summary>
                <span className="rd-grp-l"><b>11.01 – 11.17 завсрын тайлан</b><i>долоо хоногоор холболт, харилцагчдын топ 10 асуулт</i></span>
                <span className="rd-grp-r">{connect.reached}/{connect.total} холбогдсон</span>
              </summary>
              <div style={{ paddingTop: 10 }}><AcqMbpConnect data={connect} /></div>
            </details>
          )}
        </>
      ) : sub === 'mbp' && connect ? (
        <AcqMbpConnect data={connect} />
      ) : sub === 'ontime' && ontimePro ? (
        <AcqOntimePro data={ontimePro} />
      ) : data ? (
        <>
          {sub === 'ontime' && <AcqOntime data={data.ontime} />}
          {sub === 'mbp' && <AcqMbp data={data.mbp} />}
        </>
      ) : (
        <div style={{ background: careCol.card, border: `1px solid ${careCol.line}`, borderRadius: 16, padding: 48, textAlign: 'center', color: careCol.muted, fontSize: 13.5 }}>
          Энэ хугацаанд ACQ дата алга байна.
        </div>
      )}
    </div>
  )
}

// ── Care — INACTIVE (active/inactive задаргаа, холбогдсон/амжилттай тойрог, асуудал-шийдэл хүснэгт) ──
type InactiveSlice = { n: string; v: number; c: string }
type InactiveCell = { problems: string[]; solutions: string[] }
type InactiveCatData = {
  total: number
  active: number
  inactive: number
  reached: InactiveSlice[]
  success: InactiveSlice[]
  cells: { successful: InactiveCell; unsuccessful: InactiveCell; support: InactiveCell }
}

function mkCareDonut(slices: InactiveSlice[]) {
  const size = 118, r = 46, cx = 59, cy = 59, sw = 13
  const C2 = 2 * Math.PI * r
  const tot = slices.reduce((a, s) => a + s.v, 0) || 1
  let off = 0, arcs = ''
  slices.forEach(s => {
    const len = C2 * (s.v / tot)
    arcs += `<circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${s.c}" stroke-width="${sw}" stroke-dasharray="${len} ${C2 - len}" stroke-dashoffset="${-off}" transform="rotate(-90 ${cx} ${cy})"/>`
    off += len
  })
  return `<svg width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><circle cx="${cx}" cy="${cy}" r="${r}" fill="none" stroke="${careCol.track}" stroke-width="${sw}"/>${arcs}</svg>`
}

const INACTIVE_COL = { successful: careCol.teal, unsuccessful: 'var(--coral, #e5484d)', support: careCol.blue }
const INACTIVE_COL_LABEL: Record<'successful' | 'unsuccessful' | 'support', string> = {
  successful: 'Амжилттай', unsuccessful: 'Амжилтгүй', support: 'Туслалцаа',
}

function InactiveDonut({ title, slices }: { title: string; slices: InactiveSlice[] }) {
  const tot = slices.reduce((a, s) => a + s.v, 0)
  return (
    <div className="card">
      <div className="card-h">
        <div className="card-title"><span className="tdot" style={{ background: slices[0]?.c ?? careCol.teal }} />{title}</div>
      </div>
      <div className="donut-wrap">
        <div style={{ position: 'relative' }} dangerouslySetInnerHTML={{ __html: mkCareDonut(slices) }} />
        <div className="legend">
          {slices.map(s => (
            <div key={s.n} className="lg">
              <div className="lg-l"><span className="lg-mk" style={{ background: s.c }} />{s.n}</div>
              <div><span className="lg-v">{s.v}</span><span className="lg-c">{tot ? Math.round(s.v / tot * 100) : 0}%</span></div>
            </div>
          ))}
        </div>
      </div>
    </div>
  )
}

function InactiveCatView({ data }: { data: InactiveCatData }) {
  const activePct = data.total ? Math.round(data.active / data.total * 100) : 0
  const cols: ('successful' | 'unsuccessful' | 'support')[] = ['successful', 'unsuccessful', 'support']
  return (
    <div className="grid" style={{ gap: 15 }}>
      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: careCol.teal }} />Нийт харилцагч</div>
          <div className="cbig" style={{ fontSize: 18 }}>{data.total}</div>
        </div>
        <div style={{ display: 'flex', height: 22, borderRadius: 8, overflow: 'hidden', background: careCol.track }}>
          <div style={{ width: `${activePct}%`, background: careCol.teal }} />
          <div style={{ width: `${100 - activePct}%`, background: careCol.muted2 }} />
        </div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 12 }}>
          <span style={{ color: careCol.ink }}><span className="lg-mk" style={{ background: careCol.teal, display: 'inline-block', marginRight: 6 }} />Active — <b>{data.active}</b></span>
          <span style={{ color: careCol.muted }}><span className="lg-mk" style={{ background: careCol.muted2, display: 'inline-block', marginRight: 6 }} />Inactive — <b>{data.inactive}</b></span>
        </div>
      </div>

      <div className="two grid" style={{ gap: 15 }}>
        <InactiveDonut title="Холбогдсон тоо" slices={data.reached} />
        <InactiveDonut title="Амжилттай тоо" slices={data.success} />
      </div>

      <div className="card" style={{ overflowX: 'auto' }}>
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: careCol.violet }} />Асуудал / Шийдэл</div>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 560 }}>
          <thead>
            <tr>
              <th style={{ textAlign: 'left', padding: '6px 10px', fontSize: 11, color: careCol.muted, textTransform: 'uppercase', letterSpacing: 1 }} />
              {cols.map(c => (
                <th key={c} style={{ textAlign: 'left', padding: '6px 10px', fontSize: 11, color: INACTIVE_COL[c], textTransform: 'uppercase', letterSpacing: 1 }}>
                  {INACTIVE_COL_LABEL[c]}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {(['problems', 'solutions'] as const).map(row => (
              <tr key={row} style={{ borderTop: `1px dashed ${careCol.line}` }}>
                <td style={{ padding: '10px', fontSize: 12.5, fontWeight: 700, color: careCol.ink, whiteSpace: 'nowrap' }}>
                  {row === 'problems' ? 'Асуудал' : 'Шийдэл'}
                </td>
                {cols.map(c => (
                  <td key={c} style={{ padding: '10px', fontSize: 12, color: careCol.muted, verticalAlign: 'top' }}>
                    {data.cells[c][row].length ? (
                      <ul style={{ margin: 0, paddingLeft: 16 }}>
                        {data.cells[c][row].map((t, i) => <li key={i}>{t}</li>)}
                      </ul>
                    ) : '—'}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  )
}

// Гурван дэд бүлэгт (Ontime, M Business Plus, Mpos) адилхан загвар — бодит тоо ирэх хүртэл жишээ утгууд
const INACTIVE_TEMPLATE: InactiveCatData = {
  total: 100, active: 68, inactive: 32,
  reached: [
    { n: 'Ангилал 1', v: 34, c: C.blue },
    { n: 'Ангилал 2', v: 33, c: C.teal },
    { n: 'Ангилал 3', v: 33, c: C.violet },
  ],
  success: [
    { n: 'Ангилал 1', v: 34, c: C.gold },
    { n: 'Ангилал 2', v: 33, c: C.teal },
    { n: 'Ангилал 3', v: 33, c: C.coral },
  ],
  cells: {
    successful: { problems: [], solutions: [] },
    unsuccessful: { problems: [], solutions: [] },
    support: { problems: [], solutions: [] },
  },
}

// ── INACTIVE › M Business Plus — бодит дата (ашиглалт эхлүүлэх дуудлага + cashback мэдээллийн дуудлага) ──
type InactiveMbpData = {
  ashiglalt: {
    attempt1: { success: number; noAnswer: number; unreachable: number }
    attempt2: { success: number; noAnswer: number; unreachable: number }
    totalSuccess: number
    totalUnreachable: number
    totalNoAnswer: number
    totalCalls: number
    topReasons: { n: string; count: number }[]
  }
  cashback: {
    totalCalls: number
    success: number
    successBreakdown: { n: string; count: number }[]
    noAnswer: number
    unableToTalk: number
    note: string
  }
}

const INACTIVE_MBP_DATA: InactiveMbpData = {
  ashiglalt: {
    attempt1: { success: 173, noAnswer: 55, unreachable: 17 },
    attempt2: { success: 18, noAnswer: 30, unreachable: 4 },
    totalSuccess: 191,
    totalUnreachable: 21,
    totalNoAnswer: 85,
    totalCalls: 297,
    topReasons: [
      { n: 'Ашиглалт хэвийн байгаа. Асуух зүйл гарвал холбогдоно.', count: 21 },
      { n: 'Буцааж өгсөн.', count: 16 },
      { n: 'Ашиглаад эхэлсэн байгаа. Асуух зүйл байхгүй.', count: 7 },
      { n: 'Ашиглалт хэвийн байгаа. Сургалтанд сууна.', count: 4 },
      { n: 'Буцаах хүсэлт өгсөн.', count: 4 },
      { n: 'Ашиглалт хэвийн байгаа. Асуух зүйл байхгүй.', count: 3 },
      { n: 'Ашиглалт хэвийн байгаа. Асуух зүйл гарвал холбогдоно. Сургалтанд сууна.', count: 3 },
      { n: 'Ашиглаад эхэлсэн байгаа. Төхөөрөмж нь хэвийн байгаа. Асуух зүйл гарвал холбогдож байгаа.', count: 2 },
      { n: 'Гэрээ байхгүй', count: 2 },
      { n: 'Ашиглаад эхэлсэн асуух зүйл байхгүй. Сургалтанд сууна.', count: 2 },
    ],
  },
  cashback: {
    totalCalls: 64,
    success: 38,
    successBreakdown: [
      { n: 'Газар апп дээрээ дарсан', count: 18 },
      { n: 'Одоо боломжгүй тул заавар мсж илгээж авахыг хүссэн', count: 15 },
      { n: 'Заавар өгсөн бөгөөд одоо үзнэ гэсэн', count: 3 },
      { n: 'Газар өөр дугаарт мэдээлэл өгөх хэлсэн', count: 2 },
    ],
    noAnswer: 24,
    unableToTalk: 2,
    note: 'Одоогоор харилцагчид өмнөх авсан дүнгүүдээ харахад таатай байгаа бөгөөд боломжгүй байгаа хүмүүс оролдож үзнэ гэсэн.',
  },
}

function InactiveMbpView({ data }: { data: InactiveMbpData }) {
  const { ashiglalt: a, cashback: cb } = data
  const reasonMax = a.topReasons[0]?.count || 1
  const cbMax = Math.max(...cb.successBreakdown.map(x => x.count), 1)
  const cbOutcomeSlices: InactiveSlice[] = [
    { n: 'Амжилттай', v: cb.success, c: careCol.teal2 },
    { n: 'Утсаа аваагүй', v: cb.noAnswer, c: careCol.muted2 },
    { n: 'Ярих боломжгүй', v: cb.unableToTalk, c: 'var(--coral, #e5484d)' },
  ]

  return (
    <div className="grid" style={{ gap: 15 }}>
      <div className="substrip">
        <AcqStat label="Ашиглалт · Нийт дуудлага" value={a.totalCalls} />
        <AcqStat label="Амжилттай холбогдсон" value={a.totalSuccess} sub={`${Math.round(a.totalSuccess / a.totalCalls * 100)}%`} />
        <AcqStat label="Утсаа аваагүй" value={a.totalNoAnswer} />
        <AcqStat label="Холбогдох боломжгүй" value={a.totalUnreachable} />
      </div>

      <div className="card" style={{ overflowX: 'auto' }}>
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: careCol.teal }} />Ашиглалт — 1-р / 2-р оролдлого</div>
        </div>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 420 }}>
          <thead>
            <tr>
              {['Төлөв', '1-р оролдлого', '2-р оролдлого', 'Нийт'].map(h => (
                <th key={h} style={{ textAlign: h === 'Төлөв' ? 'left' : 'right', padding: '6px 10px', fontSize: 11, color: careCol.muted, textTransform: 'uppercase', letterSpacing: 1 }}>{h}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {([
              ['Амжилттай', a.attempt1.success, a.attempt2.success],
              ['Утсаа аваагүй', a.attempt1.noAnswer, a.attempt2.noAnswer],
              ['Холбогдох боломжгүй', a.attempt1.unreachable, a.attempt2.unreachable],
            ] as [string, number, number][]).map(([label, v1, v2]) => (
              <tr key={label} style={{ borderTop: `1px dashed ${careCol.line}` }}>
                <td style={{ padding: '9px 10px', fontSize: 13, color: careCol.ink, fontWeight: 600 }}>{label}</td>
                <td style={{ padding: '9px 10px', fontSize: 12.5, color: careCol.muted, textAlign: 'right' }}>{v1}</td>
                <td style={{ padding: '9px 10px', fontSize: 12.5, color: careCol.muted, textAlign: 'right' }}>{v2}</td>
                <td style={{ padding: '9px 10px', fontSize: 13, color: careCol.ink, fontWeight: 700, textAlign: 'right' }}>{v1 + v2}</td>
              </tr>
            ))}
            <tr style={{ borderTop: `1px solid ${careCol.line}` }}>
              <td style={{ padding: '9px 10px', fontSize: 13, color: careCol.ink, fontWeight: 700 }}>НИЙТ ДУУДЛАГА</td>
              <td style={{ padding: '9px 10px', fontSize: 13, color: careCol.ink, fontWeight: 700, textAlign: 'right' }}>245</td>
              <td style={{ padding: '9px 10px', fontSize: 13, color: careCol.ink, fontWeight: 700, textAlign: 'right' }}>52</td>
              <td style={{ padding: '9px 10px', fontSize: 13, color: careCol.ink, fontWeight: 700, textAlign: 'right' }}>{a.totalCalls}</td>
            </tr>
          </tbody>
        </table>
      </div>

      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 15, alignItems: 'flex-start' }}>
        <div className="card" style={{ flex: '1 1 300px', fontSize: 11.5 }}>
          <div className="card-h">
            <div className="card-title" style={{ fontSize: 10 }}><span className="tdot" style={{ background: careCol.violet }} />Хандалтын тэмдэглэлээс гарсан Топ 10 шалтгаан</div>
          </div>
          {a.topReasons.map((r, i) => (
            <div key={i} className="hbar" style={{ marginBottom: 8 }}>
              <div className="hbar-top" style={{ fontSize: 11 }}><span className="n">{i + 1}. {r.n}</span><span className="v">{r.count}</span></div>
              <div className="hbar-track" style={{ height: 6 }}><div className="hbar-fill" style={{ width: `${r.count / reasonMax * 100}%`, background: careCol.violet }} /></div>
            </div>
          ))}
        </div>

        <div className="card" style={{ flex: '1.3 1 340px' }}>
          <div className="card-h">
            <div className="card-title"><span className="tdot" style={{ background: careCol.blue }} />Cashback мэдээллийн дуудлага</div>
            <div className="cbig" style={{ fontSize: 18 }}>{cb.totalCalls}</div>
          </div>
          <div className="donut-wrap">
            <div style={{ position: 'relative' }} dangerouslySetInnerHTML={{ __html: mkCareDonut(cbOutcomeSlices) }} />
            <div className="legend">
              {cbOutcomeSlices.map(s => (
                <div key={s.n} className="lg">
                  <div className="lg-l"><span className="lg-mk" style={{ background: s.c }} />{s.n}</div>
                  <div><span className="lg-v">{s.v}</span><span className="lg-c">{Math.round(s.v / cb.totalCalls * 100)}%</span></div>
                </div>
              ))}
            </div>
          </div>
          <div style={{ marginTop: 15 }}>
            <div className="card-title" style={{ marginBottom: 10 }}>Амжилттай ({cb.success}) — дэлгэрэнгүй</div>
            {cb.successBreakdown.map(it => (
              <div key={it.n} className="hbar">
                <div className="hbar-top"><span className="n">{it.n}</span><span className="v">{it.count}</span></div>
                <div className="hbar-track"><div className="hbar-fill" style={{ width: `${it.count / cbMax * 100}%`, background: careCol.teal2 }} /></div>
              </div>
            ))}
          </div>
          <div style={{ fontSize: 11.5, color: careCol.muted, marginTop: 8 }}>{cb.note}</div>
        </div>
      </div>
    </div>
  )
}

function InactiveSection({ period }: { period: CarePeriodKey }) {
  const usage = CARE_INACTIVE_USAGE[period]
  const [sub, setSub] = useState<AcqSubKey>(usage ? 'mbp' : 'ontime')
  return (
    <div>
      <div className="subnav-row">
        <div className="subnav" style={{ marginBottom: 15 }}>
          {ACQ_SUB.map(s => (
            <button key={s.key} type="button" className={sub === s.key ? 'on' : ''} onClick={() => setSub(s.key)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      {sub === 'mbp' && usage ? (
        <InactiveUsageView data={usage} />
      ) : sub === 'mbp' ? (
        <InactiveMbpView data={INACTIVE_MBP_DATA} />
      ) : (
        <>
          <div style={{
            display: 'flex', alignItems: 'center', gap: 8, marginBottom: 12, padding: '6px 12px',
            background: `${C.gold}12`, border: `1px solid ${C.gold}33`, borderRadius: 8, fontSize: 12,
          }}>
            <span style={{ width: 8, height: 8, borderRadius: 2, background: C.gold, display: 'inline-block', flexShrink: 0 }} />
            <span style={{ color: careCol.muted }}>Жишээ бүтэц — {ACQ_SUB.find(s => s.key === sub)?.label} дэд бүлгийн бодит тоо удахгүй орно</span>
          </div>
          <InactiveCatView data={INACTIVE_TEMPLATE} />
        </>
      )}
    </div>
  )
}

// ── Care — RETURN (Улаанбаатар/Орон нутаг сонголт → target vs гүйцэтгэл) ──────
type ReturnRow = { n: string; target: number; collected: number }
type ReturnAreaData = { ub: ReturnRow[]; region: ReturnRow[] }

// MPOS хураалтын жагсаалт (mpos.pdf, 300 мөр) — ADDRESS талбарт байгаа аймаг/дүүргийн нэрээр ангилж,
// "Посын Төлөв" баганаас target(=тухайн аймгийн нийт мөр)/collected(="хураалгасан" төлөвтэй мөр)-ийг тооцов.
// УБ-д ердөө 2 мөр байгаа (MONGOL HUUSHUUR→Сүхбаатар дүүрэг, GREEN EYE BIO DELGUUR→Багануур) — жагсаалт
// бараг бүхэлдээ орон нутгийн POS-уудад чиглэсэн байна.
const RETURN_UB_DATA: ReturnRow[] = [
  { n: 'Баянгол', target: 0, collected: 0 },
  { n: 'Баянзүрх', target: 0, collected: 0 },
  { n: 'Чингэлтэй', target: 0, collected: 0 },
  { n: 'Сүхбаатар', target: 1, collected: 0 },
  { n: 'Сонгинохайрхан', target: 0, collected: 0 },
  { n: 'Хан-Уул', target: 0, collected: 0 },
  { n: 'Налайх', target: 0, collected: 0 },
  { n: 'Багануур', target: 1, collected: 0 },
  { n: 'Багахангай', target: 0, collected: 0 },
]
const RETURN_REGION_DATA: ReturnRow[] = [
  { n: 'Архангай', target: 3, collected: 1 },
  { n: 'Баян-Өлгий', target: 1, collected: 0 },
  { n: 'Баянхонгор', target: 30, collected: 11 },
  { n: 'Булган', target: 4, collected: 0 },
  { n: 'Говь-Алтай', target: 5, collected: 0 },
  { n: 'Говьсүмбэр', target: 1, collected: 0 },
  { n: 'Дархан-Уул', target: 59, collected: 23 },
  { n: 'Дорноговь', target: 24, collected: 6 },
  { n: 'Дорнод', target: 7, collected: 0 },
  { n: 'Дундговь', target: 1, collected: 0 },
  { n: 'Завхан', target: 3, collected: 0 },
  { n: 'Орхон', target: 36, collected: 12 },
  { n: 'Өвөрхангай', target: 15, collected: 5 },
  { n: 'Өмнөговь', target: 27, collected: 0 },
  { n: 'Сүхбаатар', target: 8, collected: 0 },
  { n: 'Сэлэнгэ', target: 9, collected: 1 },
  { n: 'Төв', target: 19, collected: 0 },
  { n: 'Увс', target: 2, collected: 0 },
  { n: 'Ховд', target: 16, collected: 0 },
  { n: 'Хөвсгөл', target: 16, collected: 0 },
  { n: 'Хэнтий', target: 12, collected: 0 },
]
const RETURN_TEMPLATE: ReturnAreaData = {
  ub: RETURN_UB_DATA,
  region: RETURN_REGION_DATA,
}

function ReturnTable({ rows }: { rows: ReturnRow[] }) {
  const totalTarget = rows.reduce((a, r) => a + r.target, 0)
  const totalCollected = rows.reduce((a, r) => a + r.collected, 0)
  const totalPct = totalTarget ? Math.round(totalCollected / totalTarget * 100) : 0
  const sorted = [...rows].sort((a, b) => (b.target ? b.collected / b.target : 0) - (a.target ? a.collected / a.target : 0))

  return (
    <div className="grid" style={{ gap: 15 }}>
      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: careCol.teal }} />Нийт гүйцэтгэл</div>
          <div className="cbig" style={{ fontSize: 20 }}>{totalPct}%</div>
        </div>
        <div className="hbar-track"><div className="hbar-fill" style={{ width: `${totalPct}%`, background: careCol.teal }} /></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 12, color: careCol.muted }}>
          <span>Target: <b style={{ color: careCol.ink }}>{totalTarget}</b></span>
          <span>Хураасан: <b style={{ color: careCol.ink }}>{totalCollected}</b></span>
        </div>
      </div>

      <div className="card" style={{ overflowX: 'auto' }}>
        <table style={{ width: '100%', borderCollapse: 'collapse', minWidth: 420 }}>
          <thead>
            <tr>
              {['#', 'Нэр', 'Target', 'Хураасан', 'Гүйцэтгэл'].map(h => (
                <th key={h} style={{ textAlign: h === 'Нэр' ? 'left' : 'right', padding: '6px 10px', fontSize: 11, color: careCol.muted, textTransform: 'uppercase', letterSpacing: 1 }}>
                  {h}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {sorted.map((r, i) => {
              const pct = r.target ? Math.round(r.collected / r.target * 100) : 0
              return (
                <tr key={r.n} style={{ borderTop: `1px dashed ${careCol.line}` }}>
                  <td style={{ padding: '9px 10px', fontSize: 12, color: careCol.muted }}>{i + 1}</td>
                  <td style={{ padding: '9px 10px', fontSize: 13, color: careCol.ink, fontWeight: 600 }}>{r.n}</td>
                  <td style={{ padding: '9px 10px', fontSize: 12.5, color: careCol.muted, textAlign: 'right' }}>{r.target}</td>
                  <td style={{ padding: '9px 10px', fontSize: 12.5, color: careCol.muted, textAlign: 'right' }}>{r.collected}</td>
                  <td style={{ padding: '9px 10px', width: 140 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, justifyContent: 'flex-end' }}>
                      <div className="hbar-track" style={{ width: 60 }}><div className="hbar-fill" style={{ width: `${pct}%`, background: careCol.teal }} /></div>
                      <span style={{ fontSize: 12, fontWeight: 700, color: careCol.ink, minWidth: 32, textAlign: 'right' }}>{pct}%</span>
                    </div>
                  </td>
                </tr>
              )
            })}
          </tbody>
        </table>
      </div>
    </div>
  )
}

function ReturnCatView({ data }: { data: ReturnAreaData }) {
  const [area, setArea] = useState<'ub' | 'region'>('ub')
  return (
    <div>
      <div className="subnav-row">
        <div className="subnav" style={{ marginBottom: 15 }}>
          <button type="button" className={area === 'ub' ? 'on' : ''} onClick={() => setArea('ub')}>Улаанбаатар</button>
          <button type="button" className={area === 'region' ? 'on' : ''} onClick={() => setArea('region')}>Орон нутаг</button>
        </div>
      </div>
      <ReturnTable rows={area === 'ub' ? data.ub : data.region} />
    </div>
  )
}

// Mpos — "Хураалгах" / "Хураалгасан" төлөвтэй харилцагчдын ашиглахгүй болсон шалтгаанууд
type MposReasonItem = { n: string; count: number; pct: number }
type MposReasonGroup = { label: string; total: number; items: MposReasonItem[] }

const MPOS_RETURN_REASONS: MposReasonGroup[] = [
  {
    label: '"Хураалгах" төлөвтэй харилцагчид',
    total: 184,
    items: [
      { n: 'Үйл ажиллагаа зогссон', count: 45, pct: 24.5 },
      { n: 'Олон постой', count: 45, pct: 24.5 },
      { n: 'M Business Plus руу шилжсэн', count: 28, pct: 15.2 },
      { n: 'Зээл', count: 13, pct: 7.1 },
      { n: 'Алдаа', count: 9, pct: 4.9 },
      { n: 'Түр ажиллахгүй', count: 8, pct: 4.3 },
      { n: 'Хэвийн ашиглаж байгаа', count: 5, pct: 2.7 },
      { n: 'Түр ажиллахгүй байгаа, байсан', count: 5, pct: 2.7 },
      { n: 'Сүлжээ муу', count: 4, pct: 2.2 },
      { n: 'Карт уншихгүй', count: 4, pct: 2.2 },
      { n: 'Мбиз, Мбанк нууц үг мэдэхгүй', count: 3, pct: 1.6 },
      { n: 'Борлуулалт муу', count: 3, pct: 1.6 },
      { n: 'Ашиглаж мэдэхгүй', count: 3, pct: 1.6 },
      { n: 'Цэнэг дуусах', count: 2, pct: 1.1 },
      { n: 'Нэр шилжүүлэх хүсэлтэй', count: 2, pct: 1.1 },
      { n: 'Улирлын чанартай', count: 1, pct: 0.5 },
      { n: '(Тодорхойгүй)', count: 1, pct: 0.5 },
      { n: 'Санал хүсэлт', count: 1, pct: 0.5 },
      { n: 'Амралттай байсан, байгаа', count: 1, pct: 0.5 },
      { n: '1 хувь руу шилжүүлж бга тул', count: 1, pct: 0.5 },
    ],
  },
  {
    label: '"Хураалгасан" харилцагчид',
    total: 64,
    items: [
      { n: 'M Business Plus руу шилжсэн', count: 16, pct: 25.0 },
      { n: 'Үйл ажиллагаа зогссон', count: 15, pct: 23.4 },
      { n: 'Алдаа', count: 7, pct: 10.9 },
      { n: 'Олон постой', count: 7, pct: 10.9 },
      { n: 'Зээл', count: 6, pct: 9.4 },
      { n: 'Удахгүй нээнэ', count: 3, pct: 4.7 },
      { n: 'Тест', count: 2, pct: 3.1 },
      { n: 'Хэвийн ашиглаж байгаа', count: 2, pct: 3.1 },
      { n: 'Мбиз, Мбанк нууц үг мэдэхгүй', count: 1, pct: 1.6 },
      { n: 'Ашиглаж мэдэхгүй', count: 1, pct: 1.6 },
      { n: 'Түр ажиллахгүй', count: 1, pct: 1.6 },
      { n: 'Цэнэг дуусах', count: 1, pct: 1.6 },
      { n: 'Пос ирээгүй', count: 1, pct: 1.6 },
      { n: 'Борлуулалт муу', count: 1, pct: 1.6 },
    ],
  },
]

function MposReasonCard({ group, color }: { group: MposReasonGroup; color: string }) {
  const max = group.items[0]?.count || 1
  return (
    <div className="card">
      <div className="card-h">
        <div className="card-title"><span className="tdot" style={{ background: color }} />{group.label}</div>
        <div className="cbig" style={{ fontSize: 18 }}>{group.total}</div>
      </div>
      {group.items.map(it => (
        <div key={it.n} className="hbar">
          <div className="hbar-top"><span className="n">{it.n}</span><span className="v">{it.count} · {it.pct}%</span></div>
          <div className="hbar-track"><div className="hbar-fill" style={{ width: `${it.count / max * 100}%`, background: color }} /></div>
        </div>
      ))}
    </div>
  )
}

// M Business Plus — Буцаалтын шалтгаанууд (2026.09.22 байдлаар)
type ReturnReasonItem = { n: string; count: number; pct: number; detail?: string }
type ReturnReasonGroup = { label: string; asOf: string; total: number; requested: number; collected: number; items: ReturnReasonItem[] }

const MBP_RETURN_REASONS: ReturnReasonGroup = {
  label: 'Буцаалтын шалтгаан',
  asOf: '2026.09.22 байдлаар',
  total: 153,
  requested: 55,
  collected: 98,
  items: [
    { n: 'Хувийн шалтгаан', count: 37, pct: 23.7, detail: 'Дэлгүүрээ ажиллуулахгүй байгаа, дэлгүүрээ зарж байгаа, гэр бүлийн хүн зөвшөөрөөгүй зэрэг.' },
    { n: 'Хөгжүүлэлт муу', count: 26, pct: 16.8, detail: 'Тооллого, тайлан дутуу, ХЭБ борлуулалт хийгдэхгүй байгаа зэрэг.' },
    { n: 'Төхөөрөмж', count: 23, pct: 14.9, detail: 'Цэнэгээ барихгүй, нэмэлт программ суулгах боломжгүй, камер холбох боломжгүй, YouTube/Google ашиглах боломжгүй зэрэг.' },
    { n: 'Бизнесийн үйл ажиллагаа', count: 16, pct: 10.6, detail: 'Дэлгүүрийн үйл ажиллагаа зогссон, үйл ажиллагаа жигдрээгүй, орлого бага зэрэг.' },
    { n: 'Зээл', count: 14, pct: 9.3, detail: 'Зээл хүссэн боловч гараагүй, зээлийн шийдвэрт дэлгүүрийн байршил болон орлого нөлөөлсөн, нэмэлт орлого харагдаагүй зэрэг.' },
    { n: 'Төлбөр', count: 14, pct: 9.3, detail: 'Бэлэн төлөлтөөр авах боломжгүй, 36 сарын төлбөр өндөр зэрэг.' },
    { n: 'Хураалгах / буцаалт', count: 10, pct: 6.8, detail: 'Тестээр авч ашиглахгүй буцаасан, гэрээ хийгээгүй зэрэг.' },
    { n: 'Ашиглалт', count: 5, pct: 3.7, detail: 'Ахмад хүн ашигладаг, өмнө нь программ болон төхөөрөмж ашиглаж байгаагүй, ашиглахад хүндрэлтэй зэрэг.' },
    { n: 'Гомдол', count: 4, pct: 2.5, detail: 'POS гацах, гацалт ихтэй, асуудлыг шалгуулсан боловч шийдэгдээгүй зэрэг.' },
    { n: 'Доголдол', count: 2, pct: 1.2, detail: '8 дугаар сарын доголдолтой холбоотойгоор буцаасан.' },
    { n: 'Андуурсан', count: 2, pct: 1.2, detail: 'Жижиг POS төхөөрөмж гэж ойлгосон зэрэг.' },
  ],
}

function ReturnReasonCard({ group, color }: { group: ReturnReasonGroup; color: string }) {
  const max = group.items[0]?.count || 1
  return (
    <div className="card">
      <div className="card-h">
        <div className="card-title"><span className="tdot" style={{ background: color }} />{group.label}</div>
        <div style={{ textAlign: 'right' }}>
          <div className="cbig" style={{ fontSize: 18 }}>{group.total}</div>
          <div style={{ fontSize: 10.5, color: careCol.muted }}>{group.asOf}</div>
        </div>
      </div>
      <div className="substrip" style={{ marginBottom: 15 }}>
        <AcqStat label="Хураалгах хүсэлтэй" value={group.requested} />
        <AcqStat label="Хураасан" value={group.collected} />
      </div>
      {group.items.map((it, i) => (
        <div key={it.n} className="hbar">
          <div className="hbar-top"><span className="n">{i + 1}. {it.n}</span><span className="v">{it.count} · {it.pct}%</span></div>
          <div className="hbar-track"><div className="hbar-fill" style={{ width: `${it.count / max * 100}%`, background: color }} /></div>
          {it.detail && <div style={{ fontSize: 11.5, color: careCol.muted, marginTop: 5 }}>{it.detail}</div>}
        </div>
      ))}
    </div>
  )
}

// ── RETURN › M Business Plus — Хураах бүртгэл (2026.03 – 2026.11) ──
// Эх сурвалж: «Хураах бүртгэл – 2026.pdf» (2026_MBusiness Plus_Return list, «Хураах бүртгэл» хуудас, 2026.12.01-ний байдлаар).
// Хураасан = «Хураасан эсэх» Тийм эсвэл хураасан огноотой; бусад нь хүлээгдэж буй. Сарыг «Холбогдсон огноо»-оор.
type CollectPair = { n: string; c: number; p: number }   // c = хураасан, p = хүлээгдэж буй
type MbpCollectData = {
  asOf: string; range: string
  total: number; collected: number; pending: number; pendingRecent: number
  note: string
  months: CollectPair[]
  monthNote: string
  districts: CollectPair[]
  districtNote: string
  reasons: CollectPair[]
  matrixCols: string[]
  matrix: { n: string; v: number[] }[]
  takeaways: { v: string; t: string; d: string }[]
  method: string[]
}
const MBP_COLLECT: Partial<Record<CarePeriodKey, MbpCollectData>> = {
  'p2026-11-01': {
    asOf: '2026.12.01-ний байдлаар', range: '2026.03 – 2026.11',
    total: 257, collected: 117, pending: 138, pendingRecent: 120,
    note: 'Үлдсэн 2 гэрээ: 1-ийг цааш ашиглуулсан, 1-ийг сольсон. Хүлээгдэж буй 138-аас 11 нь зээлтэй.',
    months: [
      { n: '3-р сар', c: 2, p: 0 }, { n: '4-р сар', c: 22, p: 0 }, { n: '5-р сар', c: 23, p: 1 },
      { n: '6-р сар', c: 16, p: 3 }, { n: '7-р сар', c: 13, p: 4 }, { n: '8-р сар', c: 6, p: 20 },
      { n: '9-р сар', c: 7, p: 20 }, { n: '10-р сар', c: 10, p: 44 }, { n: '11-р сар', c: 2, p: 36 },
      { n: 'Огноогүй', c: 15, p: 10 },
    ],
    monthNote: 'Сард хураасан: 4–7-р сард 16–24, 8–11-р сард 2–6.',
    districts: [
      { n: 'Хан-Уул', c: 19, p: 32 }, { n: 'Баянзүрх', c: 38, p: 10 }, { n: 'Сонгинохайрхан', c: 15, p: 27 },
      { n: 'Орон нутаг', c: 5, p: 24 }, { n: 'Баянгол', c: 15, p: 13 }, { n: 'Чингэлтэй', c: 14, p: 12 },
      { n: 'Сүхбаатар', c: 8, p: 13 }, { n: 'Налайх', c: 3, p: 2 }, { n: 'Багануур', c: 0, p: 2 },
      { n: 'Тодорхойгүй', c: 0, p: 3 },
    ],
    districtNote: 'Хан-Уул, Сонгинохайрхан, орон нутагт хүлээгдэж буй 83 (60%).',
    reasons: [
      { n: 'Хувийн шалтгаан', c: 29, p: 19 },
      { n: 'Хэрэгцээнд нийцэхгүй, ашиглахад хэцүү', c: 9, p: 36 },
      { n: 'Бизнес зогссон, дэлгүүр хаасан/зарсан', c: 17, p: 20 },
      { n: 'Программ хөгжүүлэлт муу, систем', c: 23, p: 14 },
      { n: 'Үнэтэй, төлбөр өндөр', c: 14, p: 18 },
      { n: 'Зээл гараагүй', c: 11, p: 11 },
      { n: 'Төхөөрөмжийн асуудал (цэнэг, батерей)', c: 10, p: 10 },
      { n: 'Өөр төхөөрөмж хүссэн (Mini↔Duo, энгийн пос)', c: 0, p: 19 },
      { n: 'Борлуулагчаас буруу мэдээлэл авсан', c: 2, p: 8 },
      { n: 'Сүлжээ муу', c: 2, p: 4 },
      { n: 'Гомдол', c: 3, p: 3 },
    ],
    matrixCols: ['Хувийн', 'Нийцэхгүй', 'Бизнес', 'Хөгжүүлэлт', 'Үнэ', 'Зээл', 'Төхөөрөмж', 'Өөр төх.'],
    matrix: [
      { n: 'Хан-Уул', v: [8, 13, 7, 10, 10, 3, 7, 5] },
      { n: 'Баянзүрх', v: [8, 2, 10, 11, 6, 5, 1, 3] },
      { n: 'Сонгинохайрхан', v: [11, 6, 8, 8, 4, 2, 2, 2] },
      { n: 'Орон нутаг', v: [4, 6, 5, 0, 5, 5, 2, 2] },
      { n: 'Баянгол', v: [5, 4, 2, 2, 2, 4, 3, 2] },
      { n: 'Чингэлтэй', v: [5, 5, 7, 3, 3, 3, 2, 3] },
      { n: 'Сүхбаатар', v: [6, 7, 0, 2, 2, 0, 1, 1] },
      { n: 'Налайх', v: [1, 1, 0, 1, 0, 0, 2, 0] },
    ],
    takeaways: [
      { v: '120', t: '8–11-р сард бүртгэгдээд хураагдаагүй', d: 'Сард хураах тоо 4–7-р сард 16–24 байснаа 8-р сараас 2–6 болж буурсан.' },
      { v: '83', t: 'Хан-Уул, Сонгинохайрхан, орон нутаг', d: 'Хүлээгдэж буй 138-ын 60% эдгээрт байна. Орон нутагт 29-өөс 5-ыг л хураасан.' },
      { v: '36', t: 'Хэрэгцээнд нийцэхгүй, хүлээгдэж буй', d: 'Сүүлийн саруудын гол шалтгаан; эрт үед хөгжүүлэлт, хувийн шалтгаан голлож байсан.' },
      { v: '19 + 10', t: 'Солилт ба борлуулалтын мэдээлэл', d: '19 нь өөр төхөөрөмж хүссэн (нэг ч хураагдаагүй), 10 нь борлуулагчаас буруу мэдээлэл авсан.' },
    ],
    method: [
      'Эх сурвалж: 2026_MBusiness Plus_Return list, «Хураах бүртгэл» хуудас, 2026.12.01-ний байдлаар; 257 гэрээ.',
      'Хураасан = «Хураасан эсэх» Тийм, эсвэл хураасан огноо бөглөгдсөн; бусад нь хүлээгдэж буй.',
      'Сарыг «Холбогдсон огноо»-оор тооцсон; 25 мөр огноогүй, 1 мөрөнд 2025 он бичигдсэн (бичлэгийн алдаа байж магадгүй).',
      'Дүүргийн нэрийн бичлэгийг нэгтгэсэн; аймгуудыг «Орон нутаг» болгосон.',
      'Шалтгааныг түлхүүр үгээр ангилсан тул ойролцоо; нэг гэрээ хэд хэдэн шалтгаантай байж болно.',
    ],
  },
}

const COLLECT_C = careCol.blue
const COLLECT_P = '#e07b24'

function CollectLegend({ note }: { note?: string }) {
  return (
    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 16, fontSize: 11.5, color: careCol.muted, marginTop: 10 }}>
      <span><span className="lg-mk" style={{ background: COLLECT_C, display: 'inline-block', marginRight: 6 }} />Хураасан</span>
      <span><span className="lg-mk" style={{ background: COLLECT_P, display: 'inline-block', marginRight: 6 }} />Хүлээгдэж буй</span>
      {note && <span>{note}</span>}
    </div>
  )
}

function CollectStackRows({ rows }: { rows: CollectPair[] }) {
  const max = Math.max(...rows.map(r => r.c + r.p), 1)
  return (
    <>
      {rows.map(r => (
        <div key={r.n} className="hbar">
          <div className="hbar-top">
            <span className="n">{r.n}</span>
            <span className="v">{r.c + r.p} · <span style={{ color: COLLECT_C }}>{r.c}</span> / <span style={{ color: COLLECT_P }}>{r.p}</span></span>
          </div>
          <div className="hbar-track" style={{ display: 'flex' }}>
            <div style={{ width: `${r.c / max * 100}%`, background: COLLECT_C, height: '100%' }} />
            <div style={{ width: `${r.p / max * 100}%`, background: COLLECT_P, height: '100%' }} />
          </div>
        </div>
      ))}
    </>
  )
}

function MbpCollectView({ data }: { data: MbpCollectData }) {
  const mMax = Math.max(...data.months.map(m => m.c + m.p), 1)
  const H = 170
  return (
    <div className="grid" style={{ gap: 15 }}>
      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: COLLECT_P }} />Хураах бүртгэл — MBusiness Plus</div>
          <div style={{ fontSize: 11, color: careCol.muted }}>{data.range} · {data.asOf}</div>
        </div>
        <div className="substrip" style={{ marginBottom: 8 }}>
          <AcqStat label="Хураах бүртгэлд орсон" value={data.total} sub="гэрээ" />
          <AcqStat label="Хураасан" value={data.collected} sub={`${pct1(data.collected, data.total)}%`} />
          <AcqStat label="Хүлээгдэж буй" value={data.pending} sub={`${pct1(data.pending, data.total)}%`} />
          <AcqStat label="Хүлээгдэж буй · 8–11-р сар" value={data.pendingRecent} sub="тэр саруудад бүртгэгдсэн" />
        </div>
        <div style={{ fontSize: 11.5, color: careCol.muted }}>{data.note}</div>
      </div>

      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: COLLECT_C }} />Хураах хүсэлт бүртгэгдсэн сараар</div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <div style={{ display: 'flex', alignItems: 'flex-end', gap: 10, minWidth: 560, paddingTop: 8 }}>
            {data.months.map(m => {
              const t = m.c + m.p
              return (
                <div key={m.n} style={{ flex: 1, display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                  <div style={{ fontSize: 13, fontWeight: 700, color: careCol.ink, marginBottom: 4 }}>{t}</div>
                  <div style={{ width: '70%', height: H * t / mMax, display: 'flex', flexDirection: 'column', borderRadius: '5px 5px 0 0', overflow: 'hidden' }}>
                    <div style={{ flex: m.p, background: COLLECT_P }} />
                    <div style={{ flex: m.c, background: COLLECT_C }} />
                  </div>
                  <div style={{ width: '100%', borderTop: `1px solid ${careCol.line}`, marginTop: 0 }} />
                  <div style={{ fontSize: 11.5, fontWeight: 600, color: careCol.ink, marginTop: 6, whiteSpace: 'nowrap' }}>{m.n}</div>
                  <div style={{ fontSize: 11, fontWeight: 700 }}>
                    <span style={{ color: COLLECT_C }}>{m.c}</span> · <span style={{ color: COLLECT_P }}>{m.p}</span>
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        <CollectLegend note={data.monthNote} />
      </div>

      <div className="grid" style={{ gap: 15, gridTemplateColumns: 'repeat(auto-fit, minmax(380px, 1fr))' }}>
        <div className="card">
          <div className="card-h">
            <div className="card-title"><span className="tdot" style={{ background: COLLECT_C }} />Дүүрэг бүрээр</div>
            <div style={{ fontSize: 11, color: careCol.muted }}>нийт · хураасан / хүлээгдэж буй</div>
          </div>
          <CollectStackRows rows={data.districts} />
          <CollectLegend note={data.districtNote} />
        </div>
        <div className="card">
          <div className="card-h">
            <div className="card-title"><span className="tdot" style={{ background: COLLECT_P }} />Буцааж байгаа гол шалтгаанууд</div>
            <div style={{ fontSize: 11, color: careCol.muted }}>нийт · хураасан / хүлээгдэж буй</div>
          </div>
          <CollectStackRows rows={data.reasons} />
          <CollectLegend note="Нэг гэрээ хэд хэдэн шалтгаантай байж болно." />
        </div>
      </div>

      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: careCol.violet }} />Дүүрэг ба шалтгаан</div>
          <div style={{ fontSize: 11, color: careCol.muted }}>гэрээний тоо</div>
        </div>
        <div style={{ overflowX: 'auto' }}>
          <table className="tbl">
            <thead>
              <tr>
                <th style={{ textAlign: 'left' }}>Дүүрэг</th>
                {data.matrixCols.map(c => <th key={c} style={{ textAlign: 'right' }}>{c}</th>)}
              </tr>
            </thead>
            <tbody>
              {data.matrix.map(r => {
                const mx = Math.max(...r.v)
                return (
                  <tr key={r.n}>
                    <td className="name">{r.n}</td>
                    {r.v.map((v, i) => (
                      <td key={i} style={{ textAlign: 'right', color: v === mx && mx > 0 ? COLLECT_P : undefined, fontWeight: v === mx && mx > 0 ? 700 : undefined }}>{v}</td>
                    ))}
                  </tr>
                )
              })}
            </tbody>
          </table>
        </div>
        <div style={{ fontSize: 11, color: careCol.muted, marginTop: 8 }}>
          Улбар шар тоо = тухайн дүүргийн хамгийн түгээмэл шалтгаан. «Өөр төх.» = өөр төрлийн төхөөрөмж хүссэн.
        </div>
      </div>

      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: C.gold }} />Анхаарах зүйлс</div>
        </div>
        <div className="grid" style={{ gap: 12, gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))' }}>
          {data.takeaways.map(t => (
            <div key={t.t} style={{ border: `1px solid ${careCol.line}`, borderRadius: 12, padding: '12px 14px', background: careCol.cardAlt }}>
              <div style={{ fontSize: 24, fontWeight: 800, color: COLLECT_P }}>{t.v}</div>
              <div style={{ fontSize: 13, fontWeight: 700, color: careCol.ink, margin: '4px 0' }}>{t.t}</div>
              <div style={{ fontSize: 11.5, color: careCol.muted }}>{t.d}</div>
            </div>
          ))}
        </div>
      </div>

    </div>
  )
}

// RETURN › Ontime — Pro программын гэрээний одоогийн төлөв («Care хандалт ба гэрээ – 2026.11.pdf», Гэрээний төлөв хүснэгт)
function ReturnOntimeStatus({ data }: { data: CareMonthData }) {
  const pro = data.status.find(s => s.n === 'Pro программ')
  if (!pro) return <SubDataPending label="Ontime" />
  const tot = pro.active + pro.suspend + pro.block
  const parts = [
    { n: 'TREATMENT_SUSPEND', v: pro.suspend, c: 'var(--coral, #e5484d)' },
    { n: 'ACTIVE', v: pro.active, c: careCol.teal },
    { n: 'BLOCK', v: pro.block, c: careCol.muted2 },
  ]
  return (
    <div className="grid" style={{ gap: 15 }}>
      <div className="substrip" style={{ marginBottom: 0 }}>
        <AcqStat label="Pro программ · гэрээ" value={tot} sub={`${data.range}`} />
        <AcqStat label="TREATMENT_SUSPEND" value={`${pro.suspend}/${tot}`} sub={`${pct1(pro.suspend, tot)}% · Pro программ`} />
        <AcqStat label="ACTIVE" value={pro.active} sub={`${pct1(pro.active, tot)}%`} />
        <AcqStat label="BLOCK" value={pro.block} />
      </div>
      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: 'var(--coral, #e5484d)' }} />Pro программ — гэрээний одоогийн төлөв</div>
          <div style={{ fontSize: 11, color: careCol.muted }}>{tot} гэрээ</div>
        </div>
        <div style={{ display: 'flex', height: 22, borderRadius: 8, overflow: 'hidden', background: careCol.track }}>
          {parts.filter(p => p.v > 0).map(p => (
            <div key={p.n} title={`${p.n} · ${p.v}`} style={{ width: `${p.v / tot * 100}%`, background: p.c }} />
          ))}
        </div>
        <div className="legend" style={{ marginTop: 12 }}>
          {parts.map(p => (
            <div key={p.n} className="lg">
              <div className="lg-l"><span className="lg-mk" style={{ background: p.c }} />{p.n}</div>
              <div><span className="lg-v">{p.v}</span><span className="lg-c">{pct1(p.v, tot)}%</span></div>
            </div>
          ))}
        </div>
        <div style={{ fontSize: 11.5, color: careCol.muted, marginTop: 10 }}>
          Pro программын {tot} гэрээнээс {pro.suspend} нь TREATMENT_SUSPEND, {pro.active} нь ACTIVE төлөвтэй.
        </div>
      </div>
    </div>
  )
}

function ReturnSection({ period }: { period: CarePeriodKey }) {
  const [sub, setSub] = useState<AcqSubKey>('ontime')
  const month = CARE_ACQ_MONTH[period]
  const collect = MBP_COLLECT[period]
  return (
    <div>
      <div className="subnav-row">
        <div className="subnav" style={{ marginBottom: 15 }}>
          {ACQ_SUB.map(s => (
            <button key={s.key} type="button" className={sub === s.key ? 'on' : ''} onClick={() => setSub(s.key)}>
              {s.label}
            </button>
          ))}
        </div>
      </div>
      {sub === 'ontime' ? (
        month ? <ReturnOntimeStatus data={month} /> : <SubDataPending label="Ontime" />
      ) : (
        <>
          {sub === 'mbp' && (collect ? (
            <>
              <MbpCollectView data={collect} />
              <details className="rd-grp" style={{ marginTop: 15 }}>
                <summary>
                  <span className="rd-grp-l"><b>Буцаалтын шалтгаан — өмнөх тайлан</b><i>{MBP_RETURN_REASONS.asOf}</i></span>
                  <span className="rd-grp-r">{MBP_RETURN_REASONS.total} гэрээ</span>
                </summary>
                <div style={{ paddingTop: 10 }}><ReturnReasonCard group={MBP_RETURN_REASONS} color={careCol.violet} /></div>
              </details>
            </>
          ) : (
            <div style={{ marginBottom: 15 }}>
              <ReturnReasonCard group={MBP_RETURN_REASONS} color={careCol.violet} />
            </div>
          ))}
          {sub === 'mpos' && (
            <div className="grid" style={{ gap: 15, marginBottom: 15, gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))' }}>
              <MposReasonCard group={MPOS_RETURN_REASONS[0]} color={careCol.teal} />
              <MposReasonCard group={MPOS_RETURN_REASONS[1]} color={careCol.blue} />
            </div>
          )}
          {sub === 'mpos' && <ReturnCatView data={RETURN_TEMPLATE} />}
        </>
      )}
    </div>
  )
}

// ── Care — RETENTION (Pro сунгалт 2026: target, холбогдолтын үр дүн, сунгаагүй шалтгаанууд) ──
type RetentionOutcome = { n: string; v: number; c: string }
type RetentionReason = { n: string; count: number; examples: string[] }
type RetentionData = {
  totalTarget: number
  currentTarget: number
  outcomes: RetentionOutcome[]
  topReasons: RetentionReason[]
}

// "Сунгалт 2026" тайлангаас гаргасан — Эргэн холбогдсон 170 харилцагчийн үр дүнгийн задаргаа
const RETENTION_DATA: RetentionData = {
  totalTarget: 152180000,
  currentTarget: 94180900,
  outcomes: [
    { n: 'Амжилттай', v: 75, c: C.teal },
    { n: 'M Business Plus шилжсэн', v: 40, c: C.blue },
    { n: 'Үйл ажиллагаа зогссон', v: 29, c: C.coral },
    { n: 'Утсаа аваагүй', v: 10, c: C.gold },
    { n: 'Block', v: 7, c: C.violet },
    { n: 'Өөр программ ашигладаг', v: 6, c: C.pink },
    { n: 'Гэрээний мэдээлэл зөрүүтэй', v: 2, c: C.amber },
    { n: 'Мэдээлэл өгсөн', v: 1, c: C.green },
  ],
  topReasons: [
    { n: 'Үйл ажиллагаа зогссон / түр зогссон', count: 7, examples: ['Үйл ажиллагаа нь зогссон', 'Улирлын чанартай ажилладаг', 'Хугацаагаа дуусгаад гэрээгээ хаана'] },
    { n: 'M Business Plus руу шилжих гэж байгаа', count: 4, examples: ['Мбиз шилжиж магадгүй', 'Түрээслэгч нь Мбизнес плас руу шилжиж магадгүй', 'Төхөөрөмжөө захиалчихсан хүлээж байгаа'] },
    { n: 'Холбогдох боломжгүй / утасны асуудал', count: 4, examples: ['Холбогдох боломжгүй', 'Утсаа салгасан', 'Эхний дугаар аваагүй, 2 дахь нь буруу дугаар'] },
    { n: 'Өөр шийдэл судалж байгаа', count: 2, examples: ['Өөр программ сонгож магадгүй судалж байна', 'Үргэлжлүүлж ашиглахгүй, дотор мэдээллээ ашиглана'] },
    { n: 'Блок / техникийн асуудал', count: 2, examples: ['Block', 'Салаа POS'] },
  ],
}

// Сунгалтын Target — хугацаа тус бүрээр (₮). 11-р сар (11.01–11.30) — хэрэглэгчээс.
const RETENTION_TARGET: Record<CarePeriodKey, { goal: number; current: number }> = {
  'p2026-11-01': { goal: 169_700_000, current: 127_132_560 },
  'p2026-09-15': { goal: RETENTION_DATA.totalTarget, current: RETENTION_DATA.currentTarget },
}

function RetentionSection({ period }: { period: CarePeriodKey }) {
  const tg = RETENTION_TARGET[period]
  const data = { ...RETENTION_DATA, totalTarget: tg.goal, currentTarget: tg.current }
  const pct = Math.round(data.currentTarget / data.totalTarget * 100)
  const totalOutcomes = data.outcomes.reduce((a, o) => a + o.v, 0)
  const reasonMax = data.topReasons[0]?.count || 1

  return (
    <div className="grid" style={{ gap: 15 }}>
      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: careCol.teal }} />Сунгалтын Target</div>
          <div className="cbig" style={{ fontSize: 20 }}>{pct}%</div>
        </div>
        <div className="hbar-track"><div className="hbar-fill" style={{ width: `${pct}%`, background: careCol.teal }} /></div>
        <div style={{ display: 'flex', justifyContent: 'space-between', marginTop: 8, fontSize: 12, color: careCol.muted }}>
          <span>Нийт target: <b style={{ color: careCol.ink }}>{fmt(data.totalTarget)}₮</b></span>
          <span>Одоо байгаа: <b style={{ color: careCol.ink }}>{fmt(data.currentTarget)}₮</b></span>
        </div>
      </div>

      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: careCol.blue }} />Холбогдолтын мэдээлэл</div>
          <div style={{ fontSize: 11, color: careCol.muted }}>Нийт {totalOutcomes} харилцагчтай холбогдсон</div>
        </div>
        <div className="donut-wrap">
          <div style={{ position: 'relative' }} dangerouslySetInnerHTML={{ __html: mkCareDonut(data.outcomes) }} />
          <div className="legend">
            {data.outcomes.map(o => (
              <div key={o.n} className="lg">
                <div className="lg-l"><span className="lg-mk" style={{ background: o.c }} />{o.n}</div>
                <div><span className="lg-v">{o.v}</span><span className="lg-c">{totalOutcomes ? Math.round(o.v / totalOutcomes * 100) : 0}%</span></div>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className="card">
        <div className="card-h">
          <div className="card-title"><span className="tdot" style={{ background: careCol.violet }} />Сунгаагүй газруудын Топ 5 тайлбар</div>
        </div>
        {data.topReasons.map((r, i) => (
          <div key={r.n} className="hbar">
            <div className="hbar-top"><span className="n">{i + 1}. {r.n}</span><span className="v">{r.count}</span></div>
            <div className="hbar-track"><div className="hbar-fill" style={{ width: `${r.count / reasonMax * 100}%`, background: careCol.violet }} /></div>
            <div style={{ fontSize: 11.5, color: careCol.muted, marginTop: 5 }}>{r.examples.join(' · ')}</div>
          </div>
        ))}
      </div>
    </div>
  )
}

// ── RD — "РД солиулсан" тайлан (Call / Care-тэй адил тусдаа хуудас) ─────────────
type RdPeriodKey = 'M11' | 'W18' | 'W19' | 'W20' | 'W21'
const RD_PERIODS: { key: RdPeriodKey; label: string; sub: string }[] = [
  { key: 'M11', label: '11-р сар', sub: '2026.11.02 – 11.29' },
  // RD-ийн өөрийн дугаарлалт: W1 = Call-ын W18, W2 = W19
  { key: 'W18', label: 'W1', sub: '2026.11.02 – 11.08' },
  { key: 'W19', label: 'W2', sub: '2026.11.09 – 11.15' },
  { key: 'W20', label: 'W3', sub: '2026.11.16 – 11.22' },
  { key: 'W21', label: 'W4', sub: '2026.11.23 – 11.29' },
]

// Дэлгэрэнгүй жагсаалт — "RD_solih_7honogoor1.pdf" (хуудас 1–3 мөр мөрөөрөө таарна). paid: null = хүлээгдэж буй.
type RdRecord = { no: number; shop: string; phone: string; oldRd: string; newRd: string; solved: string | null; agent: string | null; product: string; paid: boolean | null; note?: string }
const RD_RECORDS: RdRecord[] = [
  { no: 1, shop: 'Мишиг',                     phone: '88948000', oldRd: 'ВЮ87020425', newRd: '3152103',    solved: '2026-11-12 16:56', agent: 'Soyolzul.Ts', product: 'Pro', paid: true },
  { no: 2, shop: 'Уужим супермаркет',         phone: '88650004', oldRd: 'КД97122504', newRd: '3952436',    solved: '2026-11-12 19:02', agent: 'Soyolzul.Ts', product: 'Pro', paid: true },
  { no: 3, shop: 'Оффроуд австрали овэрланд', phone: '88096522', oldRd: '6286062',    newRd: '8427003',    solved: '2026-11-11 10:50', agent: 'Zolbayr',     product: 'Pro', paid: true },
  { no: 4, shop: 'Мазаалай',                  phone: '99299050', oldRd: 'МВ90120204', newRd: 'ТА87041568', solved: '2026-11-11 15:58', agent: 'Zolbayr',     product: 'Pro', paid: true },
  { no: 5, shop: 'Үр гүнцэг',                 phone: '96100696', oldRd: 'ЕТ89092901', newRd: 'ИР89081013', solved: '2026-11-08 11:32', agent: 'Saranchimeg', product: 'Pro', paid: true },
  { no: 6, shop: 'Баян Хан-Хөхий',            phone: '99676357', oldRd: '4372581',    newRd: '4370449',    solved: '2026-11-03 14:24', agent: 'Zolbayr',     product: 'Pro', paid: true },
  { no: 7, shop: 'Star supermarket',          phone: '88099049', oldRd: 'УМ90040924', newRd: '7025593',    solved: '2026-11-09 15:04', agent: 'Zolbayr',     product: 'Pro', paid: false },
  { no: 9, shop: 'Зүрх мартахгүй',            phone: '91069095', oldRd: 'АМ91072700', newRd: 'ФБ91120910', solved: '2026-11-02 15:05', agent: 'Zolbayr',     product: 'Pro', paid: true },
  // №10 — W3 тайлангаас (шинэ РД нь №6-тай ижил — PDF-д байгаагаар).
  { no: 10, shop: 'Уран хас',                 phone: '99100561', oldRd: 'ФМ85111539', newRd: '4370449',    solved: '2026-11-23',       agent: 'Zolbayr',     product: 'Pro', paid: true },
  // W4 (11.23–11.29) — хэрэглэгчийн хүснэгтээс (ажилтан: Ө.Золбаяр).
  { no: 11, shop: 'Хаан Маркет',              phone: '98083333', oldRd: 'СЮ94021905', newRd: '2611775',    solved: null,               agent: 'Zolbayr',     product: 'Pro', paid: true,
    note: '11/24-нд программын хугацаа дуусаад сунгалт хийгээгүй байсан.' },
  { no: 12, shop: 'Judy doll and color key',  phone: '99067566', oldRd: 'НШ85091661', newRd: 'НШ89090762', solved: '2026-11-25',       agent: 'Zolbayr',     product: 'Pro', paid: true },
  { no: 13, shop: 'FAMELY',                   phone: '88009387', oldRd: 'ШБ62072364', newRd: 'НЮ79011568', solved: '2026-11-27',       agent: 'Zolbayr',     product: 'Pro', paid: true },
  { no: 14, shop: 'TU Shop',                  phone: '99005226', oldRd: 'Ч376031909', newRd: '7230201',    solved: '2026-11-28',       agent: 'Zolbayr',     product: 'Pro', paid: true },
]
const RD_GROUPS: { key: 'W18' | 'W19' | 'W20' | 'W21' | 'pending'; label: string; sub: string; test: (r: RdRecord) => boolean }[] = [
  { key: 'W18', label: 'W1', sub: '2026.11.02 – 11.08', test: r => r.solved != null && r.solved.slice(0, 10) <= '2026-11-08' },
  { key: 'W19', label: 'W2', sub: '2026.11.09 – 11.15', test: r => r.solved != null && r.solved.slice(0, 10) >= '2026-11-09' && r.solved.slice(0, 10) <= '2026-11-15' },
  // W3: 11/23-нд шийдсэн №10-г W3 тайланд орсон тул энд тооцов
  { key: 'W20', label: 'W3', sub: '2026.11.16 – 11.22', test: r => r.solved != null && r.solved.slice(0, 10) >= '2026-11-16' && r.solved.slice(0, 10) <= '2026-11-23' },
  { key: 'W21', label: 'W4', sub: '2026.11.23 – 11.29', test: r => r.solved != null && r.solved.slice(0, 10) >= '2026-11-24' },
  // Хүлээгдэж буй — W4-ийн Хаан Маркет (харилцагчийг хүлээж байгаа)
  { key: 'pending', label: 'Хүлээгдэж буй', sub: 'Харилцагчийг хүлээж байгаа', test: r => r.solved == null },
]

function RdRecordList({ pk }: { pk: RdPeriodKey }) {
  // 11-р сар: нэг "Нийт" бүлэг, мөр бүрийн ард W1 / W2 шошго. W1 / W2 таб: тухайн долоо хоногийн бүлэг.
  const all = pk === 'M11'
  const groups = all
    ? [{ key: 'all', label: 'Нийт', sub: '2026.11.02 – 11.29', test: (_: RdRecord) => true }]
    : RD_GROUPS.filter(g => g.key === pk || (pk === 'W21' && g.key === 'pending'))
  const weekOf = (r: RdRecord) => RD_GROUPS.find(g => g.test(r))!
  const payCell = (r: RdRecord) => r.paid == null
    ? <span style={{ color: C.gold, fontWeight: 600 }}>Хүлээж байгаа</span>
    : r.paid ? <span style={{ color: careCol.blue, fontWeight: 600 }}>Төлсөн</span>
    : <span style={{ color: '#e07b24', fontWeight: 600 }}>Төлөөгүй</span>
  return (
    <div className="card">
      <div className="card-h">
        <div className="card-title"><span className="tdot" style={{ background: C.gold }} />Дэлгэрэнгүй жагсаалт</div>
        <div style={{ fontSize: 11, color: careCol.muted }}>Дээр нь дарж задлана</div>
      </div>
      {groups.map(g => {
        // огноогоор эрэмбэлж, хүлээгдэж буйг хамгийн сүүлд
        const rows = RD_RECORDS.filter(g.test).sort((a, b) => (a.solved ?? '9999').localeCompare(b.solved ?? '9999'))
        const paid = rows.filter(r => r.paid).length
        const pending = rows.filter(r => r.solved == null).length
        return (
          <details key={pk + g.key} className="rd-grp" open={!all}>
            <summary>
              <span className="rd-grp-l"><b>{g.label}</b><i>{g.sub}</i></span>
              <span className="rd-grp-r">
                <b style={{ color: 'var(--text)' }}>{rows.length}</b> бичлэг · {paid} төлсөн{pending ? ` · ${pending} хүлээгдэж буй` : ''}
                {all && RD_GROUPS.map(w => {
                  const n = rows.filter(w.test).length
                  return n ? <span key={w.key} className={`rd-wk rd-wk-${w.key}`}>{w.key === 'pending' ? 'Хүлээгдэж' : w.label} {n}</span> : null
                })}
              </span>
            </summary>
            {rows.length === 0 ? (
              <div style={{ fontSize: 12, color: careCol.muted, padding: '8px 4px' }}>Бичлэг алга.</div>
            ) : (
              <div style={{ overflowX: 'auto' }}>
                <table className="tbl rd-tbl">
                  <thead><tr>
                    <th>№</th><th>Дэлгүүрийн нэр</th><th>Холбогдсон дугаар</th><th>Хуучин РД</th><th>Шинэ РД</th>
                    <th>Шийдсэн огноо</th><th>Ажилтан</th><th>Бүтээгдэхүүн</th><th>Төлбөр</th>{all && <th>7 хоног</th>}
                  </tr></thead>
                  <tbody>
                    {rows.map((r, i) => {
                      const w = weekOf(r)
                      return (
                        <tr key={r.no}>
                          <td className="num">{i + 1}</td>
                          <td className="name">{r.shop}{r.note && <div style={{ fontSize: 11, color: careCol.muted, fontWeight: 400, whiteSpace: 'normal', maxWidth: 260 }}>{r.note}</div>}</td>
                          <td className="num">{r.phone}</td>
                          <td className="num">{r.oldRd}</td>
                          <td className="num">{r.newRd}</td>
                          <td className="num">{r.solved ?? <span style={{ color: C.gold, fontWeight: 600 }}>Харилцагчийг хүлээж байгаа</span>}</td>
                          <td>{r.agent ?? '—'}</td>
                          <td>{r.product}</td>
                          <td>{payCell(r)}</td>
                          {all && <td><span className={`rd-wk rd-wk-${w.key}`}>{w.key === 'pending' ? 'Хүлээгдэж' : w.label}</span></td>}
                        </tr>
                      )
                    })}
                  </tbody>
                </table>
              </div>
            )}
          </details>
        )
      })}
    </div>
  )
}

function RdSection({ onCall, onCare, theme, onToggleTheme }: {
  onCall: () => void; onCare: () => void; theme: 'dark' | 'light'; onToggleTheme: (e: React.MouseEvent) => void
}) {
  const [pk, setPk] = useState<RdPeriodKey>('M11')
  const per = RD_PERIODS.find(p => p.key === pk)!
  const rd = REPORTS[pk].agg.rd
  const navBtn = { width: 'auto', padding: '0 16px', fontSize: 13, fontWeight: 700 } as const
  const PAID = careCol.blue
  // Зурвасны зөөлөн өнгө (текстэд PAID-ийг хэвээр ашиглана)
  const soft = (c: string) => `color-mix(in srgb, ${c} 45%, var(--panel))`
  const BAR_SUCC = soft('var(--violet)'), BAR_PAID = soft('var(--blue)'), BAR_UNPAID = soft('#e07b24')
  const pctOf = (a: number, b: number) => (b ? Math.round(a / b * 100) : 0)

  return (
    <div className="wrap">
      <div className="topbar">
        <div className="brand">
          <img className="logo-img" src={ontimeLogo} alt="Ontime" width={120} height={83} />
          <div>
            <h1>CRM Dashboard</h1>
            <div className="sub">
              <span>OnTime Support · RD</span> ·
              <span>{per.sub}</span>
            </div>
          </div>
        </div>
        <div className="topctrls">
          <button type="button" className="theme-btn" onClick={onCall} title="Call рүү очих" style={navBtn}>Call</button>
          <button type="button" className="theme-btn" onClick={onCare} title="Care рүү очих" style={navBtn}>Care</button>
          <button type="button" className="theme-btn" onClick={onToggleTheme} title={theme === 'dark' ? 'Цайвар загвар' : 'Бараан загвар'} aria-label="Загвар солих">
            {theme === 'dark' ? '☀' : '☾'}
          </button>
        </div>
      </div>

      <div className="subnav-row">
        <div className="subnav">
          {RD_PERIODS.map(p => (
            <button key={p.key} type="button" className={pk === p.key ? 'on' : ''} onClick={() => setPk(p.key)}>{p.label}</button>
          ))}
        </div>
      </div>

      {!rd ? (
        <div style={{ background: careCol.card, border: `1px solid ${careCol.line}`, borderRadius: 16, padding: 48, textAlign: 'center', color: careCol.muted, fontSize: 13.5 }}>
          Энэ хугацаанд РД солиулсан мэдээлэл алга байна.
        </div>
      ) : (() => {
        const unk = rd.paidUnknown ?? 0
        const unpaid = rd.success - rd.paid - unk
        const allUnk = unk > 0 && unk === rd.success
        const aMax = Math.max(...(rd.agents ?? []).map(a => a.success), 1)
        return (
          <div className="grid" style={{ gap: 15 }}>
            <div className="substrip">
              {rd.total != null && <AcqStat label="Нийт бүртгэл" value={rd.total} sub="бүртгэгдсэн бүх дэлгүүр" />}
              <AcqStat label="Амжилттай" value={rd.success} sub="шийдсэн огноотой бичлэг" />
              <AcqStat label="Төлбөр төлсөн" value={allUnk ? '—' : rd.paid}
                sub={allUnk ? 'төлбөрийн мэдээлэл ирээгүй'
                  : unk ? `тодорхой ${rd.success - unk}-ийн ${pctOf(rd.paid, rd.success - unk)}% · ${unk}-ийнх тодорхойгүй`
                  : `амжилттайн ${pctOf(rd.paid, rd.success)}%`} />
              <AcqStat label="Төлөөгүй" value={allUnk ? '—' : unpaid}
                sub={allUnk ? 'төлбөрийн мэдээлэл ирээгүй' : unpaid ? 'амжилттай боловч төлбөргүй' : unk ? 'тодорхой хэсэгт бүгд төлсөн' : 'бүгд төлсөн'} />
              {rd.pending != null && <AcqStat label="Хүлээгдэж буй" value={rd.pending} sub="харилцагчийг хүлээж байгаа" />}
            </div>

            {rd.weeks && (
              <div className="grid" style={{ gap: 15, gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))' }}>
                {rd.weeks.map((w, i) => {
                  const wk = w.paidUnknown ?? 0
                  const wu = w.success - w.paid - wk
                  const wAllUnk = wk > 0 && wk === w.success
                  return (
                    <div key={w.label} className="card">
                      <div className="card-h">
                        <div className="card-title"><span className="tdot" style={{ background: PAID }} />{i + 1}-р 7 хоног</div>
                        <div style={{ fontSize: 11, color: careCol.muted }}>2026.{w.label}</div>
                      </div>
                      <div style={{ display: 'flex', gap: 28, margin: '4px 0 12px' }}>
                        <div><div className="cbig" style={{ fontSize: 30 }}>{w.success}</div><div style={{ fontSize: 11, color: careCol.muted }}>Амжилттай</div></div>
                        <div><div className="cbig" style={{ fontSize: 30, color: wAllUnk ? careCol.muted : PAID }}>{wAllUnk ? '—' : w.paid}</div><div style={{ fontSize: 11, color: careCol.muted }}>Төлбөр төлсөн</div></div>
                      </div>
                      <div style={{ display: 'flex', height: 10, borderRadius: 6, overflow: 'hidden', background: careCol.track }}>
                        <div style={{ width: `${pctOf(w.paid, w.success)}%`, background: BAR_PAID }} />
                        <div style={{ width: `${pctOf(wu, w.success)}%`, background: BAR_UNPAID }} />
                      </div>
                      <div style={{ fontSize: 12, fontWeight: 600, marginTop: 8, color: wAllUnk ? careCol.muted : careCol.ink }}>
                        {wAllUnk ? 'Төлбөрийн мэдээлэл ирээгүй' : `${pctOf(w.paid, w.success)}% төлсөн · төлөөгүй ${wu}`}
                      </div>
                    </div>
                  )
                })}
              </div>
            )}

            {rd.agents && (
              <div className="card">
                <div className="card-h">
                  <div className="card-title"><span className="tdot" style={{ background: careCol.violet }} />Ажилтнаар</div>
                  <div style={{ fontSize: 11, color: careCol.muted }}>{rd.agentsLabel}</div>
                </div>
                <div className="legend-inline" style={{ marginBottom: 10 }}>
                  <span><i style={{ background: BAR_SUCC }} />Амжилттай</span>
                  <span><i style={{ background: BAR_PAID }} />Төлбөр төлсөн</span>
                </div>
                {rd.agents.map(a => {
                  const au = a.success - a.paid
                  return (
                    <div key={a.n} className="hbar" style={{ marginBottom: 14 }}>
                      <div className="hbar-top">
                        <span className="n">{a.n} <span style={{ fontSize: 11, color: careCol.muted, fontWeight: 400 }}>· {pctOf(a.paid, a.success)}% төлсөн{au ? ` · ${au} төлөөгүй` : ''}</span></span>
                        <span className="v">{a.success} / <span style={{ color: PAID }}>{a.paid}</span></span>
                      </div>
                      <div className="hbar-track" style={{ marginBottom: 4 }}><div className="hbar-fill" style={{ width: `${a.success / aMax * 100}%`, background: BAR_SUCC }} /></div>
                      <div className="hbar-track"><div className="hbar-fill" style={{ width: `${a.paid / aMax * 100}%`, background: BAR_PAID }} /></div>
                    </div>
                  )
                })}
              </div>
            )}

            <RdRecordList pk={pk} />

            <div style={{ fontSize: 11, color: careCol.muted }}>
              Эх сурвалж: RD_solih_7honogoor.xlsx · 7 хоног Даваа–Ням
            </div>
          </div>
        )
      })()}
    </div>
  )
}

function CareSection({ onBack, onRd, theme, onToggleTheme }: { onBack: () => void; onRd?: () => void; theme: 'dark' | 'light'; onToggleTheme: (e: React.MouseEvent) => void }) {
  const [nav, setNav] = useState<CareNavKey>('acq')
  const [period, setPeriod] = useState<CarePeriodKey>(CARE_PERIODS[0].key)
  const [periodOpen, setPeriodOpen] = useState(false)

  useEffect(() => {
    if (!periodOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setPeriodOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [periodOpen])

  return (
    <div className="wrap">
      {/* Topbar — Call-тай ижил хаяг, ард нь "Care" */}
      <div className="topbar">
        <div className="brand">
          <img className="logo-img" src={ontimeLogo} alt="Ontime" width={120} height={83} />
          <div>
            <h1>CRM Dashboard</h1>
            <div className="sub">
              <span>OnTime Support · Care</span> ·
              <span>{CARE_PERIODS.find(p => p.key === period)?.label}</span>
            </div>
          </div>
        </div>
        <div className="topctrls">
          <div className="weeksel">
            <button
              type="button"
              className={`weeksel-trigger${periodOpen ? ' open' : ''}`}
              aria-expanded={periodOpen}
              aria-haspopup="listbox"
              onClick={() => setPeriodOpen(o => !o)}
            >
              <span className="wst-ic">🗓</span>
              <span className="wst-label">
                <b>{CARE_PERIODS.find(p => p.key === period)?.label}</b>
                <i>Тайлант хугацаа</i>
              </span>
              <span className="wst-caret">▾</span>
            </button>
            {periodOpen && (
              <>
                <div className="weeksel-backdrop" onClick={() => setPeriodOpen(false)} />
                <div className="weeksel-panel" role="listbox" aria-label="Хугацаа сонгох">
                  <div className="wsp-month">
                    <div className="wsp-month-h">Хугацаагаар</div>
                    {CARE_PERIODS.map(p => (
                      <button
                        key={p.key}
                        type="button"
                        role="option"
                        aria-selected={period === p.key}
                        className={`wsp-row${period === p.key ? ' on' : ''}`}
                        onClick={() => { setPeriod(p.key); setPeriodOpen(false) }}
                      >
                        <span className="wsp-d">{p.label}</span>
                        <span className="wsp-check">{period === p.key ? '✓' : ''}</span>
                      </button>
                    ))}
                  </div>
                </div>
              </>
            )}
          </div>
          <button
            type="button"
            className="theme-btn"
            onClick={onToggleTheme}
            title={theme === 'dark' ? 'Цайвар загвар' : 'Бараан загвар'}
            aria-label="Загвар солих"
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>
          <button type="button" className="theme-btn" onClick={onBack} title="Call рүү буцах" aria-label="Call рүү буцах" style={{ width: 'auto', padding: '0 16px', fontSize: 13, fontWeight: 700 }}>
            Call
          </button>
          {onRd && (
            <button type="button" className="theme-btn" onClick={onRd} title="RD рүү очих" aria-label="RD рүү очих" style={{ width: 'auto', padding: '0 16px', fontSize: 13, fontWeight: 700 }}>
              RD
            </button>
          )}
        </div>
      </div>

      <div className="subnav-row">
        <div className="subnav">
          {CARE_NAV.map(t => (
            <button key={t.key} type="button" className={nav === t.key ? 'on' : ''} onClick={() => setNav(t.key)}>
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {nav === 'acq' && <AcqSection key={period} period={period} />}
      {nav === 'inactive' && <InactiveSection key={period} period={period} />}
      {nav === 'return' && <ReturnSection period={period} />}
      {nav === 'retention' && <RetentionSection period={period} />}
    </div>
  )
}

export { ErrorBoundary }

// ── Component ─────────────────────────────────────────────────────────────────
export default function App() {
  const [topTab, setTopTab] = useState<'call' | 'care' | 'rd'>('call')
  const [rep, setRep] = useState<RepKey>('W21')
  const [selDays, setSelDays] = useState<Set<string>>(() => new Set(REPORTS[rep].defaultDays))
  const [selProd, setSelProd] = useState<string | null>(null)
  const [expandedCat, setExpandedCat] = useState<string | null>(null)
  const reducedMotion = useReducedMotion()
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    try { return localStorage.getItem('crm-theme') === 'light' ? 'light' : 'dark' } catch { return 'dark' }
  })
  const [weekOpen, setWeekOpen] = useState(false)
  const stripRef = useRef<HTMLDivElement>(null)
  const [dayRange, setDayRange] = useState<{ x: number; w: number } | null>(null)
  const anchorRef = useRef<string | null>(null)

  const { daily, agg: R, hourly } = REPORTS[rep]

  const refSum    = useMemo(() => daily.reduce((a, r) => a + dayTot(r), 0), [daily])
  const selRows   = useMemo(() => daily.filter(r => selDays.has(r.d)), [daily, selDays])
  const selSum    = useMemo(() => selRows.reduce((a, r) => a + dayTot(r), 0), [selRows])
  const chSelSum  = useMemo(() => selRows.reduce((a, r) => a + chTot(r), 0), [selRows])
  const factor    = refSum ? selSum / refSum : 0
  const selAnswered = useMemo(() => selRows.reduce((a, r) => a + r.a, 0), [selRows])
  const selSat  = useMemo(() => { const s = [0,0,0,0,0]; selRows.forEach(r => r.sat.forEach((v,i) => s[i]+=v)); return s }, [selRows])
  const selSent = useMemo(() => selRows.reduce((a, r) => a + r.sent, 0), [selRows])
  const selSuccess = chSelSum ? selAnswered / chSelSum * 100 : 0

  const ptot = useMemo(() => R.products.reduce((a, x) => a + x.v, 0) || 1, [R.products])

  // Product-channel drill-down computations
  const prodChanKey = selProd ? (PROD_CHAN[selProd] ?? null) : null

  // When multiple products share one channel (MPOS/LITEPOS/MOBILEPOS → pos),
  // compute this product's fraction of that channel from ticket distribution
  const prodShareFrac = useMemo(() => {
    if (!selProd || !prodChanKey) return 1
    const sameChan = R.products.filter(p => PROD_CHAN[p.n] === prodChanKey)
    if (sameChan.length <= 1) return 1
    const chanTotal = sameChan.reduce((a, p) => a + p.v, 0) || 1
    const thisProd  = sameChan.find(p => p.n === selProd)
    return thisProd ? thisProd.v / chanTotal : 1
  }, [selProd, prodChanKey, R.products])

  const prodTotalCalls = useMemo(() => {
    if (!prodChanKey) return chSelSum
    const chanCalls = selRows.reduce((a, r) => a + (((r as unknown) as Record<string, number>)[prodChanKey] as number || 0), 0)
    return Math.round(chanCalls * prodShareFrac)
  }, [selRows, prodChanKey, chSelSum, prodShareFrac])

  const chanSuccessRate = prodChanKey ? (CHAN_RATES[rep]?.[prodChanKey] ?? (chSelSum ? selAnswered / chSelSum : 0)) : (chSelSum ? selAnswered / chSelSum : 0)
  const prodAnswered   = prodChanKey ? Math.round(prodTotalCalls * chanSuccessRate) : selAnswered
  const prodSuccess    = prodTotalCalls ? prodAnswered / prodTotalCalls * 100 : 0
  const prodUniq       = Math.round(R.uniq * factor * (selSum ? prodTotalCalls / selSum : 0))
  const hourFrac       = chSelSum ? prodTotalCalls / chSelSum : 1

  const prodFactor = useMemo(() => {
    if (!selProd) return factor
    const p = R.products.find(p => p.n === selProd)
    return p ? factor * p.v / ptot : factor
  }, [selProd, factor, R.products, ptot])
  const filteredIssues = useMemo(() => {
    if (!selProd) return R.issues
    const matched = R.issues.filter(it => issueMatchesProd(it.n, selProd))
    return matched.length > 0 ? matched : R.issues
  }, [selProd, R.issues])

  const toggleDay = (d: string) => setSelDays(prev => { const n = new Set(prev); n.has(d) ? n.delete(d) : n.add(d); return n })
  const pickDay = (d: string, extend: boolean) => {
    if (extend && anchorRef.current) {
      const [a, b] = [anchorRef.current, d].sort()
      setSelDays(new Set(daily.filter(r => r.d >= a && r.d <= b).map(r => r.d)))
    } else {
      toggleDay(d)
      anchorRef.current = d
    }
  }
  const applyRep = (key: RepKey) => { setRep(key); setSelDays(new Set(REPORTS[key].defaultDays)); setSelProd(null); anchorRef.current = null }
  const handleRepChange = (key: RepKey) => {
    if (key === rep) return
    const vt = (document as { startViewTransition?: (cb: () => void) => void }).startViewTransition
    if (vt && !reducedMotion) vt.call(document, () => applyRep(key))
    else applyRep(key)
  }

  // Close the week dropdown on Escape
  useEffect(() => {
    if (!weekOpen) return
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setWeekOpen(false) }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [weekOpen])

  // Apply + persist theme
  useEffect(() => {
    document.documentElement.dataset.theme = theme
    try { localStorage.setItem('crm-theme', theme) } catch { /* private mode */ }
  }, [theme])

  const toggleTheme = (e: React.MouseEvent) => {
    const next = theme === 'dark' ? 'light' : 'dark'
    const doc = document as Document & {
      startViewTransition?: (cb: () => void) => { ready: Promise<void>; finished: Promise<void> }
    }
    const x = e.clientX, y = e.clientY
    // ripple ring from the button — the "wave"
    if (!reducedMotion) {
      const ring = document.createElement('span')
      ring.className = 'theme-ripple'
      ring.style.left = `${x}px`
      ring.style.top = `${y}px`
      document.body.appendChild(ring)
      setTimeout(() => ring.remove(), 700)
    }
    if (!doc.startViewTransition || reducedMotion) { setTheme(next); return }
    const root = document.documentElement
    root.classList.add('theme-vt')
    const r = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    const t = doc.startViewTransition(() => setTheme(next))
    t.ready.then(() => {
      root.animate(
        { clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${r}px at ${x}px ${y}px)`] },
        { duration: 520, easing: 'cubic-bezier(.22,1,.36,1)', pseudoElement: '::view-transition-new(root)' },
      )
    })
    t.finished.finally(() => root.classList.remove('theme-vt'))
  }

  const selContiguous = useMemo(() => {
    const ds = [...selDays].sort()
    if (ds.length < 2) return true
    return ds.length === daily.filter(r => r.d >= ds[0] && r.d <= ds[ds.length - 1]).length
  }, [selDays, daily])
  const dayVolMax = useMemo(() => Math.max(...daily.map(dayTot), 1), [daily])

  const periodLabel = useMemo(() => {
    const ds = [...selDays].sort()
    if (!ds.length) return 'Өдөр сонгоогүй'
    const min = ds[0], max = ds[ds.length - 1]
    return selContiguous ? `${min.replace(/-/g,'.')} – ${max.replace(/-/g,'.')}` : `${ds.length} өдөр сонгосон`
  }, [selDays, selContiguous])

  // Slide the connected highlight across the selected day span
  useLayoutEffect(() => {
    const strip = stripRef.current
    if (!strip) return
    const measure = () => {
      const on = strip.querySelectorAll<HTMLElement>('.daycell.on')
      if (!on.length || !selContiguous) { setDayRange(null); return }
      const first = on[0], last = on[on.length - 1]
      setDayRange({ x: first.offsetLeft, w: last.offsetLeft + last.offsetWidth - first.offsetLeft })
    }
    measure()
    const ro = new ResizeObserver(measure)
    ro.observe(strip)
    return () => ro.disconnect()
  }, [selDays, daily, rep, selContiguous])

  const isAllSel = Math.abs(factor - 1) < 0.005

  const hourFac = factor * (prodChanKey ? hourFrac : 1)
  // Selected product's share of tickets — reused to shape the CSAT + channel cards
  const prodShare = useMemo(() => {
    if (!selProd) return 1
    const p = R.products.find(p => p.n === selProd)
    return p ? p.v / ptot : 1
  }, [selProd, R.products, ptot])
  const satDist = useMemo(() => selProd ? selSat.map(v => v * prodShare) : selSat, [selSat, selProd, prodShare])
  const satSentAdj = selSent * prodShare
  // Remote нь харилцсан сувгийн задаргаанд ордоггүй (AnyDesk хандалт — тусдаа ойлголт), доор нь тусад нь
  const { svg: donutSvg, tot: chanTot } = useMemo(() => mkDonutSvg(R.channels.filter(c => c.n !== 'Remote')), [R.channels])
  const { svg: satSvg, score: satScore, resp: satResp } = useMemo(() => mkSatGaugeSvg(satDist), [satDist])

  // Callback / reconnect stats from ticket issues
  const nokhjIssues = useMemo(() => R.issues.filter(i => i.n.toLowerCase().includes('нөхөж')), [R.issues])
  const nokhjIssueTotal = useMemo(() => nokhjIssues.reduce((s, i) => s + i.v, 0), [nokhjIssues])
  const cbFromRows  = useMemo(() => selRows.reduce((s, r) => s + (r.cb ?? 0), 0), [selRows])
  const cbNeedTotal = useMemo(() => selRows.reduce((s, r) => s + (r.cbNeed ?? 0), 0), [selRows])
  const nokhjCount  = R.cbWeek ? Math.round(R.cbWeek.cb * prodFactor) : cbFromRows > 0 ? Math.round(cbFromRows * prodFactor) : Math.round(nokhjIssueTotal * prodFactor)
  const missedCalls = Math.max((prodChanKey ? prodTotalCalls - prodAnswered : chSelSum - selAnswered), 0)
  const cbDenom     = R.cbWeek ? Math.round(R.cbWeek.need * prodFactor) : cbNeedTotal > 0 ? Math.round(cbNeedTotal * prodFactor) : missedCalls
  const missedUniq  = R.missedUniq != null ? Math.round(R.missedUniq * prodFactor) : null
  const cbBase      = missedUniq ?? cbDenom   // эргэн холбогдлын хувийг давхцаагүй алдсанаар бодох
  const callbackRate = cbBase > 0 ? nokhjCount / cbBase * 100 : 0

  // Sparklines computed as SVG strings (avoids useEffect deps-size mismatch on HMR)
  const sparkSvgs = useMemo(() => {
    const getChanVal = (r: DayRow) => prodChanKey ? (((r as unknown) as Record<string, number>)[prodChanKey] as number || 0) : chTot(r)
    const sv = selRows.map(getChanVal)
    const rate = CHAN_RATES[rep]?.[prodChanKey ?? ''] ?? (refSum ? selAnswered / refSum : 0)
    const av = prodChanKey ? sv.map(v => Math.round(v * rate)) : selRows.map(r => r.a)
    const sc = sv.map((v, i) => v ? av[i] / v * 100 : 0)
    const uv = selRows.every(r => r.uniq != null) ? selRows.map(r => r.uniq!) : sv.map(v => v * R.uniq / (refSum || 1))
    const pad = (v: number[]) => v.length > 1 ? v : [0, 0]
    return {
      sp1: mkSparkSvg('sp1', pad(sv), C.blue),
      sp2: mkSparkSvg('sp2', pad(av), C.teal),
      sp3: mkSparkSvg('sp3', pad(uv), C.violet),
      sp4: mkSparkSvg('sp4', pad(sc), C.gold),
    }
  }, [selRows, R.uniq, refSum, prodChanKey, rep, selAnswered])

  const tkTot = R.resolved + R.unresolved + R.tkTransferred || 1
  const satCols = [C.coral, C.amber, C.gold, C.blue, C.teal]
  const satMax = Math.max(...satDist, 1)
  const issueMax = filteredIssues[0]?.v || 1
  const agentMax = Math.max(...R.agents.map(a => a.c))
  const rated = R.agents.filter(a => a.r != null)
  const avgR = rated.length ? rated.reduce((a, x) => a + x.r!, 0) / rated.length : null
  const showOutage = selDays.has('2026-07-07')

  if (topTab === 'care') return <CareSection onBack={() => setTopTab('call')} onRd={() => setTopTab('rd')} theme={theme} onToggleTheme={toggleTheme} />
  if (topTab === 'rd') return <RdSection onCall={() => setTopTab('call')} onCare={() => setTopTab('care')} theme={theme} onToggleTheme={toggleTheme} />

  return (
    <div className="wrap">
      {/* Topbar */}
      <div className="topbar">
        <div className="brand">
          <img className="logo-img" src={ontimeLogo} alt="Ontime" width={120} height={83} />
          <div>
            <h1>CRM Dashboard</h1>
            <div className="sub">
              <span>OnTime Support · Call</span> ·
              <span>{periodLabel}</span>
              <span className={`badge ${isAllSel ? 'real' : 'est'}`}>
                {isAllSel ? 'Бодит тайлан' : 'Сонгосон өдрүүд'}
              </span>
            </div>
          </div>
        </div>
        <div className="topctrls">
          <button
            type="button"
            className="theme-btn"
            onClick={() => setTopTab('care')}
            title="Care рүү очих"
            aria-label="Care рүү очих"
            style={{ width: 'auto', padding: '0 16px', fontSize: 13, fontWeight: 700 }}
          >
            Care
          </button>
          <button
            type="button"
            className="theme-btn"
            onClick={() => setTopTab('rd')}
            title="RD рүү очих"
            aria-label="RD рүү очих"
            style={{ width: 'auto', padding: '0 16px', fontSize: 13, fontWeight: 700 }}
          >
            RD
          </button>
          <button
            type="button"
            className="theme-btn"
            onClick={toggleTheme}
            title={theme === 'dark' ? 'Цайвар загвар' : 'Бараан загвар'}
            aria-label="Загвар солих"
          >
            {theme === 'dark' ? '☀' : '☾'}
          </button>
          <div className="weeksel">
          <button
            type="button"
            className={`weeksel-trigger${weekOpen ? ' open' : ''}`}
            aria-expanded={weekOpen}
            aria-haspopup="listbox"
            onClick={() => setWeekOpen(o => !o)}
          >
            <span className="wst-ic">{rep === 'ALL' ? '📊' : rep[0] === 'M' ? '📅' : '🗓'}</span>
            <span className="wst-label">
              <b>{rep === 'ALL' ? 'Нэгдсэн' : REPORTS[rep].label.replace(/\//g, '.')}</b>
              <i>{rep === 'ALL' ? 'Бүх хугацаа · 8 долоо хоног' : rep[0] === 'M' ? 'Бүтэн сар' : 'Тайлант 7 хоног'}</i>
            </span>
            <span className="wst-caret">▾</span>
          </button>
          {weekOpen && (
            <>
              <div className="weeksel-backdrop" onClick={() => setWeekOpen(false)} />
              <div className="weeksel-panel" role="listbox" aria-label="Хугацаа сонгох">
                <div className="wsp-month">
                  <div className="wsp-month-h">Ерөнхий</div>
                  {OVERVIEW.map(o => (
                    <button
                      key={o.rep}
                      type="button"
                      role="option"
                      aria-selected={rep === o.rep}
                      className={`wsp-row wsp-row--agg${rep === o.rep ? ' on' : ''}`}
                      onClick={() => { handleRepChange(o.rep); setWeekOpen(false) }}
                    >
                      <span className="wsp-ic">{o.ic}</span>
                      <span className="wsp-d">{o.label}</span>
                      <span className="wsp-sub2">{o.sub}</span>
                      <span className="wsp-check">{rep === o.rep ? '✓' : ''}</span>
                    </button>
                  ))}
                </div>
                {MONTHS.map(m => (
                  <div className="wsp-month" key={m.label}>
                    <div className="wsp-month-h">{m.label} · долоо хоногоор</div>
                    {m.keys.map(k => (
                      <button
                        key={k}
                        type="button"
                        role="option"
                        aria-selected={rep === k}
                        className={`wsp-row${rep === k ? ' on' : ''}`}
                        onClick={() => { handleRepChange(k); setWeekOpen(false) }}
                      >
                        <span className="wsp-d">{REPORTS[k].label.replace(/\//g, '.')}</span>
                        <span className="wsp-vol"><i style={{ ['--v' as string]: (WEEK_VOL[k] / WEEK_VOL_MAX).toFixed(3) }} /></span>
                        <span className="wsp-check">{rep === k ? '✓' : ''}</span>
                      </button>
                    ))}
                  </div>
                ))}
              </div>
            </>
          )}
          </div>
        </div>
      </div>

      {/* Day picker */}
      <div className="daypick">
        <div className="daypick-head">
          <span className="daypick-hint">Өдрөөр шүүх · Shift+дарж хугацаа сонгох</span>
          <span className="daypick-lg"><i />Амралтын өдөр</span>
          <span className="daycount">{selDays.size}<i>/{daily.length}</i></span>
          <button className="daybtn-mini" onClick={() => setSelDays(new Set(daily.map(r => r.d)))}>Бүгд</button>
          <button className="daybtn-mini" onClick={() => setSelDays(new Set())}>Цэвэрлэх</button>
        </div>
        <div className={`daystrip${daily.length > 16 ? ' dense' : ''}`} ref={stripRef}>
          {dayRange && (
            <span className="daystrip-range" style={{ transform: `translateX(${dayRange.x}px)`, width: dayRange.w }} />
          )}
          {daily.map(r => {
            const on = selDays.has(r.d)
            const wknd = isWeekend(r.d)
            return (
              <button
                key={r.d}
                type="button"
                title={`${r.lab}${wknd ? ' · амралт' : ''}`}
                className={`daycell${on ? ' on' : ''}${on && !selContiguous ? ' solo' : ''}${wknd ? ' wknd' : ''}`}
                style={{ ['--v' as string]: (dayTot(r) / dayVolMax).toFixed(3) }}
                onClick={e => pickDay(r.d, e.shiftKey)}
              >
                <span className="dc-wd">{weekday(r.d)}</span>
                <span className="dc-d num">{r.d.slice(-2)}</span>
                <span className="dc-vol" />
              </button>
            )
          })}
        </div>
      </div>

      {/* KPI */}
      {selProd && (
        <div className="prod-banner" style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 8, padding: '6px 12px', background: `${C.gold}12`, border: `1px solid ${C.gold}33`, borderRadius: 8, fontSize: 12 }}>
          <span style={{ width: 8, height: 8, borderRadius: 2, background: C.gold, display: 'inline-block', flexShrink: 0 }} />
          <span style={{ color: C.gold, fontWeight: 600 }}>{selProd}</span>
          <span style={{ color: 'var(--muted)', fontWeight: 400 }}>бүтээгдэхүүнээр шүүсэн дата</span>
          <button className="daybtn-mini" onClick={() => setSelProd(null)} style={{ marginLeft: 'auto', fontSize: 10 }}>✕ Арилгах</button>
        </div>
      )}
      <div className="grid kpis" style={{ marginBottom: 14 }}>
        <div className="card kpi">
          <div className="top">
            <div className="ic" style={{ background: 'rgba(78,168,255,.16)', color: C.blue }}>📞</div>
            <div>
              <div className="clabel">Нийт дуудлага</div>
              <div className="cbig num"><CountUp value={prodChanKey ? prodTotalCalls : chSelSum} /></div>
            </div>
          </div>
          <div className="spark" dangerouslySetInnerHTML={{ __html: sparkSvgs.sp1 }} />
        </div>
        <div className="card kpi">
          <div className="top">
            <div className="ic" style={{ background: 'rgba(47,211,165,.16)', color: C.teal }}>✅</div>
            <div>
              <div className="clabel">Авсан дуудлага</div>
              <div className="cbig num"><CountUp value={prodChanKey ? prodAnswered : selAnswered} /></div>
            </div>
          </div>
          <div className="spark" dangerouslySetInnerHTML={{ __html: sparkSvgs.sp2 }} />
        </div>
        <div className="card kpi">
          <div className="top">
            <div className="ic" style={{ background: 'rgba(157,140,255,.16)', color: C.violet }}>👥</div>
            <div>
              <div className="clabel">Давхцаагүй хэрэглэгч</div>
              <div className="cbig num"><CountUp value={prodChanKey ? prodUniq : R.uniq * factor} /></div>
            </div>
          </div>
          <div className="spark" dangerouslySetInnerHTML={{ __html: sparkSvgs.sp3 }} />
        </div>
        <div className="card kpi">
          <div className="top">
            <div className="ic" style={{ background: 'rgba(245,196,81,.16)', color: C.gold }}>📊</div>
            <div>
              <div className="clabel">Амжилтын хувь</div>
              <div className="cbig num">
                {(prodChanKey ? prodTotalCalls : chSelSum)
                  ? <CountUp value={prodChanKey ? prodSuccess : selSuccess} format={n => n.toFixed(1)} />
                  : '0'}%
              </div>
            </div>
          </div>
          <div className="spark" dangerouslySetInnerHTML={{ __html: sparkSvgs.sp4 }} />
        </div>
      </div>

      {/* Sub strip */}
      <div className="substrip">
        <div className="subchip">
          <div className="sic" style={{ background: 'rgba(255,125,107,.16)', color: C.coral }}>📵</div>
          <div><div className="sv num"><CountUp value={Math.max((prodChanKey ? prodTotalCalls : selSum) - (prodChanKey ? prodAnswered : selAnswered), 0)} /></div><div className="sl">Missed call</div></div>
        </div>
        {/* Compact callback info chip */}
        <div className="subchip" style={{ flexDirection: 'column', alignItems: 'flex-start', gap: 4, padding: '8px 12px', minWidth: 140 }}>
          <div style={{ fontSize: 9, fontWeight: 600, color: 'var(--muted)', letterSpacing: '0.04em', textTransform: 'uppercase', marginBottom: 2 }}>Эргэн холбогдол</div>
          <div style={{ display: 'flex', gap: 10 }}>
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <span style={{ fontSize: 9, color: 'var(--muted)' }}>{missedUniq != null ? 'Давхцаагүй алдсан' : (cbNeedTotal > 0 || R.cbWeek ? 'Шаардлагатай' : 'Алдсан')}</span>
              <span className="num" style={{ fontSize: 14, fontWeight: 700, color: C.coral, lineHeight: 1 }}>{fmt(cbBase)}</span>
            </div>
            <div style={{ width: 1, background: 'var(--border)', alignSelf: 'stretch' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <span style={{ fontSize: 9, color: 'var(--muted)' }}>Холбогдсон</span>
              <span className="num" style={{ fontSize: 14, fontWeight: 700, color: C.teal, lineHeight: 1 }}>{fmt(nokhjCount)}</span>
            </div>
            <div style={{ width: 1, background: 'var(--border)', alignSelf: 'stretch' }} />
            <div style={{ display: 'flex', flexDirection: 'column', gap: 1 }}>
              <span style={{ fontSize: 9, color: 'var(--muted)' }}>Эргэн %</span>
              <span className="num" style={{ fontSize: 14, fontWeight: 700, color: C.gold, lineHeight: 1 }}>{cbBase > 0 ? callbackRate.toFixed(1) + '%' : '—'}</span>
            </div>
          </div>
        </div>
        <div className="subchip">
          <div className="sic" style={{ background: 'rgba(47,211,165,.16)', color: C.teal }}>🎫</div>
          <div><div className="sv num"><CountUp value={(R.resolved + R.unresolved + R.tkTransferred) * prodFactor} /></div><div className="sl">Нийт тикет{selProd ? ` · ${selProd}` : ''}</div></div>
        </div>
        <div className="subchip">
          <div className="sic" style={{ background: 'rgba(78,168,255,.16)', color: C.blue }}>📅</div>
          <div><div className="sv num">{selDays.size}</div><div className="sl">Тайлант хоног</div></div>
        </div>
      </div>

      {/* Mline POS line */}
      {R.mline && (() => {
        const mAll = R.mline
        // Өдрөөр шүүх: сонгосон өдрүүдийн days[] ба rows[].daily-г нэмнэ. Өдрөөр байхгүй үзүүлэлт (хүлээлт, ажилтны авсан/амжилттай) → "—".
        const allDays = mAll.days ?? []
        const selIdx = allDays.map((d, i) => (selDays.has(d.d) ? i : -1)).filter(i => i >= 0)
        const filtered = allDays.length > 0 && selIdx.length < allDays.length
        const sumD = (f: (d: NonNullable<MlineData['days']>[number]) => number) => selIdx.reduce((t, i) => t + f(allDays[i]), 0)
        const okKnown = selIdx.every(i => allDays[i].ok != null)
        type VRow = { ext: string; n: string; direct: number | null; trans: number | null; total: number; transAns: number | null; ok: number | null }
        const vRows: VRow[] = !filtered
          ? mAll.rows.map(r => ({ ext: r.ext, n: r.n, direct: r.direct, trans: r.trans, total: r.direct + r.trans, transAns: r.transAns, ok: r.ok }))
          : mAll.rows.flatMap(r => {
              if (!r.daily) return []
              const cells = selIdx.map(i => r.daily![i]).filter((c): c is [number, number] | number => c != null)
              const split = cells.every(c => typeof c !== 'number')
              const total = cells.reduce<number>((t, c) => t + (typeof c === 'number' ? c : c[0] + c[1]), 0)
              if (!total) return []
              const dir = split ? cells.reduce<number>((t, c) => t + (c as [number, number])[0], 0) : null
              const tr = split ? cells.reduce<number>((t, c) => t + (c as [number, number])[1], 0) : null
              return [{ ext: r.ext, n: r.n, direct: dir, trans: tr, total, transAns: null, ok: null }]
            }).sort((x, y) => y.total - x.total)
        const m = filtered ? {
          ...mAll,
          direct: sumD(d => d.dir), directAns: sumD(d => d.dirAns),
          transferred: sumD(d => d.trans), transAns: sumD(d => d.transAns),
          ok: okKnown ? sumD(d => d.ok ?? 0) : NaN,
        } : mAll
        const dash = <span style={{ color: 'var(--muted)', fontWeight: 400 }}>—</span>
        const pct = (a: number, b: number) => b ? a / b * 100 : 0
        const rateCol = (p: number) => p >= 50 ? C.teal : p >= 25 ? C.gold : C.coral
        const transMax = Math.max(...vRows.map(r => r.trans ?? r.total), 1)
        const selTag = filtered ? ` · сонгосон ${selIdx.length} өдөр` : ''
        const kpi = (label: string, main: string, sub: string, col: string) => (
          <div style={{ flex: '1 1 0', display: 'flex', flexDirection: 'column', justifyContent: 'center', background: `${col}12`, border: `1px solid ${col}30`, borderRadius: 10, padding: '10px 14px' }}>
            <div style={{ fontSize: 10, color: col, fontWeight: 600, letterSpacing: '0.04em', marginBottom: 4 }}>{label}</div>
            <div className="num" style={{ fontSize: 24, fontWeight: 800, color: 'var(--fg)', lineHeight: 1.1 }}>{main}</div>
            <div style={{ fontSize: 11, color: 'var(--muted)', marginTop: 3 }}>{sub}</div>
          </div>
        )
        return (
          <>
          <Reveal className="grid mline" style={{ marginBottom: 14 }}>
            <div className="card" style={{ display: 'flex', flexDirection: 'column' }}>
              <div className="card-h">
                <div className="card-title"><span className="tdot" style={{ background: C.violet }} />Mline POS — үзүүлэлт{selTag}</div>
              </div>
              <div className="mline-kpis">
                {kpi('ШУУД ИРСЭНЭЭС АВСАН', `${m.directAns} / ${m.direct}`, `${pct(m.directAns, m.direct).toFixed(1)}%`, C.blue)}
                {kpi('ШИЛЖҮҮЛСНЭЭС АВСАН', `${m.transAns} / ${m.transferred}`, `${pct(m.transAns, m.transferred).toFixed(1)}%`, C.violet)}
                {m.waitSec > 0 && kpi('ДУНДАЖ ХҮЛЭЭЛТ', `${m.waitSec} сек`, filtered ? 'шууд ирсэн · 7 хоногийн дундаж (өдрөөр байхгүй)' : 'шууд ирсэн дуудлага', C.gold)}
              </div>
            </div>
            <div className="card">
              <div className="card-h">
                <div className="card-title"><span className="tdot" style={{ background: C.violet }} />Mline POS — ажилтнаар{selTag}</div>
                <div style={{ fontSize: 11, color: 'var(--muted)' }}>Шууд ирсэн ба Operator queue-ээс шилжиж ирсэн</div>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table className="tbl">
                  <thead><tr>
                    <th>Дотуур</th><th>Ажилтан</th>
                    <th style={{ textAlign: 'right' }}>Шууд авсан</th>
                    <th style={{ textAlign: 'right' }}>Шилжиж ирсэн</th>
                    <th>Авсан / шилжсэн</th>
                    <th style={{ textAlign: 'right' }}>Амжилттай</th>
                    <th style={{ textAlign: 'right' }}>Авсан %</th>
                  </tr></thead>
                  <tbody>
                    {vRows.length === 0 && (
                      <tr><td colSpan={7} style={{ color: 'var(--muted)', fontSize: 12, padding: '10px 4px' }}>Сонгосон өдрүүдэд ажилтны дуудлага алга.</td></tr>
                    )}
                    {vRows.map((r, i) => {
                      const p = r.transAns != null && r.trans ? pct(r.transAns, r.trans) : null
                      const tr = r.trans ?? r.total
                      return (
                        <tr key={i}>
                          <td className="num" style={{ color: 'var(--muted)' }}>{r.ext}</td>
                          <td className="name">{r.n}</td>
                          <td className="num" style={{ textAlign: 'right', color: C.blue, fontWeight: 600 }}>{r.direct ?? dash}</td>
                          <td className="num" style={{ textAlign: 'right' }}>{r.trans ?? <span title="шууд + шилжүүлсэн нийт">{r.total}<span style={{ color: 'var(--muted)', fontSize: 10 }}> нийт</span></span>}</td>
                          <td className="barcell">
                            <div className="tbl-bar" style={{ position: 'relative' }}>
                              <span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${tr / transMax * 100}%`, background: `${C.violet}33` }} />
                              {r.transAns != null && <span style={{ position: 'absolute', left: 0, top: 0, bottom: 0, width: `${r.transAns / transMax * 100}%`, background: C.violet }} />}
                            </div>
                          </td>
                          <td className="num" style={{ textAlign: 'right', color: C.teal, fontWeight: 600 }}>{r.ok ?? dash}</td>
                          <td className="num" style={{ textAlign: 'right', fontWeight: 700, color: p != null ? rateCol(p) : undefined }}>{p != null ? `${p.toFixed(1)}%` : dash}</td>
                        </tr>
                      )
                    })}
                    <tr style={{ borderTop: '1px solid var(--border)' }}>
                      <td></td><td className="name" style={{ fontWeight: 700 }}>Нийт</td>
                      <td className="num" style={{ textAlign: 'right', fontWeight: 700 }}>{m.directAns}</td>
                      <td className="num" style={{ textAlign: 'right', fontWeight: 700 }}>{m.transferred}</td>
                      <td className="num" style={{ color: 'var(--muted)', fontSize: 11 }}>авсан {m.transAns}</td>
                      <td className="num" style={{ textAlign: 'right', fontWeight: 700, color: C.teal }}>{Number.isNaN(m.ok) ? '—' : m.ok}</td>
                      <td className="num" style={{ textAlign: 'right', fontWeight: 700, color: rateCol(pct(m.transAns, m.transferred)) }}>{pct(m.transAns, m.transferred).toFixed(1)}%</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div style={{ fontSize: 10.5, color: 'var(--muted)', marginTop: 8 }}>
                {filtered && 'Сонгосон өдрүүд: ажилтны авсан / амжилттай өдрөөр бүртгэгдээгүй тул «—» · нийт мөр өдрийн задаргаанаас · '}{m.note ?? 'Авсан = ярианы хугацаа > 0 · Амжилттай = авсан ба 24 цагийн дотор дахин залгаагүй · Авсан % = шилжиж ирснээс авсан'}
              </div>
            </div>
          </Reveal>
          {m.days && (
            <Reveal className="grid" style={{ gridTemplateColumns: '1fr', marginBottom: 14 }}>
              <div className="card">
                <div className="card-h">
                  <div className="card-title"><span className="tdot" style={{ background: C.violet }} />Mline POS — өдөр бүрээр{selTag}</div>
                  <div className="legend-inline">
                    <span><i style={{ background: C.teal }} />Авсан</span>
                    <span><i style={{ background: C.coral }} />Алдсан</span>
                  </div>
                </div>
                <MlineDayChart m={mAll} sel={filtered ? new Set(selIdx) : undefined} />
                <div style={{ fontSize: 10.5, color: 'var(--muted)', marginTop: 6 }}>
                  Багана = шууд ирсэн + Operator-оос шилжүүлсэн · * тэр өдрийн шилжүүлгийн бичлэгт ярианы хугацаа бүртгэгдээгүй · 👆 багана дээр очиж ажилтнаар харна
                </div>
              </div>
            </Reveal>
          )}
          </>
        )
      })()}

      {/* Mid */}
      <div className="grid mid" style={{ marginBottom: 14 }}>
        <div className="card">
          <div className="card-h"><div className="card-title"><span className="tdot" style={{ background: C.teal }} />Тикетийн статус</div></div>
          {[
            ['Шийдэгдсэн', C.teal, R.resolved],
            ['Шийдэгдээгүй', C.coral, R.unresWaiting != null ? R.unresolved - R.unresWaiting : R.unresolved],
            ...(R.unresWaiting != null ? [['Харилцагчийг хүлээж байгаа', C.gold, R.unresWaiting]] as const : []),
            ...(R.tkTransfResolved != null
              ? [['Шилжүүлсэн', C.violet, R.tkTransferred - R.tkTransfResolved], ['Шилжүүлсэн-Шийдсэн', C.blue, R.tkTransfResolved]] as const
              : [['Шилжүүлсэн', C.violet, R.tkTransferred]] as const),
          ].map(([label, color, val]) => (
            <div key={label as string} className="tk-row">
              <div className="tk-l"><span className="tk-mk" style={{ background: color as string }} />{label as string}</div>
              <div><span className="tk-v num">{fmt((val as number) * prodFactor)}</span><span className="tk-pct">{((val as number) / tkTot * 100).toFixed(1)}%</span></div>
            </div>
          ))}
          <div style={{ marginTop: 13 }}>
            <div style={{ display: 'flex', height: 10, borderRadius: 5, overflow: 'hidden', background: 'var(--track)' }}>
              {[
                [R.resolved, C.teal],
                [R.unresWaiting != null ? R.unresolved - R.unresWaiting : R.unresolved, C.coral],
                ...(R.unresWaiting != null ? [[R.unresWaiting, C.gold]] as const : []),
                ...(R.tkTransfResolved != null
                  ? [[R.tkTransferred - R.tkTransfResolved, C.violet],[R.tkTransfResolved, C.blue]] as const
                  : [[R.tkTransferred, C.violet]] as const),
              ].map(([v,c], i) => (
                <div key={i} style={{ width: `${(v as number) / tkTot * 100}%`, background: c as string }} />
              ))}
            </div>
          </div>
        </div>

        <div className="card">
          <div className="card-h"><div className="card-title"><span className="tdot" style={{ background: C.gold }} />Сэтгэл ханамж
            {selProd && <span style={{ fontSize: 10, color: C.gold, fontWeight: 600, marginLeft: 10, letterSpacing: .5 }}>· {selProd}</span>}
          </div></div>
          <div className="sat-wrap">
            <div style={{ position: 'relative', width: 132, height: 132 }}>
              <div dangerouslySetInnerHTML={{ __html: satSvg }} />
              <div style={{ position: 'absolute', top: '50%', left: '50%', transform: 'translate(-50%,-50%)', textAlign: 'center' }}>
                <div className="sat-score num">{satResp ? satScore.toFixed(2) : '—'}</div>
                <div className="sat-of">/ 5.0 ★</div>
              </div>
            </div>
          </div>
          <div className="satdist">
            {[5,4,3,2,1].map(s => (
              <div key={s} className="sd-row">
                <span className="st">{s}★</span>
                <div className="sd-bar"><span style={{ width: `${satDist[s-1] / satMax * 100}%`, background: satCols[s-1] }} /></div>
                <span className="sd-n">{Math.round(satDist[s-1])}</span>
              </div>
            ))}
          </div>
          <div className="sat-rate">Хариу өгсөн: <b>{satSentAdj ? (satResp / satSentAdj * 100).toFixed(1) : '—'}%</b> ({Math.round(satResp)}/{Math.round(satSentAdj)})</div>
        </div>

        <div className="card">
          <div className="card-h"><div className="card-title"><span className="tdot" style={{ background: C.blue }} />Харилцсан суваг
            {selProd && <span style={{ fontSize: 10, color: C.gold, fontWeight: 600, marginLeft: 10, letterSpacing: .5 }}>· {selProd}</span>}
          </div></div>
          <div className="donut-wrap">
            <div style={{ position: 'relative', width: 140, height: 140 }}>
              <div dangerouslySetInnerHTML={{ __html: donutSvg }} />
              <div className="donut-center">
                <div className="dc-val num">{(R.channels[0].v / chanTot * 100).toFixed(1)}%</div>
                <div className="dc-lab">{R.channels[0].n}</div>
              </div>
            </div>
            <div className="legend">
              {R.channels.filter(c => c.n !== 'Remote').map((c, i) => (
                <div key={i} className="lg">
                  <div className="lg-l"><span className="lg-mk" style={{ background: c.c }} />{c.n}</div>
                  <div><span className="lg-v">{(c.v / chanTot * 100).toFixed(1)}%</span><span className="lg-c">{fmt(c.v * prodFactor)}</span></div>
                </div>
              ))}
            </div>
          </div>
          {(() => {
            const remote = R.channels.find(c => c.n === 'Remote')
            if (!remote) return null
            const pct = (remote.v / chanTot * 100).toFixed(1)
            return (
              <div style={{ marginTop: 10, padding: '8px 12px', borderRadius: 8, background: `${remote.c}14`, border: `1px solid ${remote.c}30`, display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 8, height: 8, borderRadius: 2, background: remote.c, display: 'inline-block' }} />
                  <span style={{ fontSize: 12, fontWeight: 600, color: 'var(--fg)' }}>Remote</span>
                </div>
                <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
                  <span style={{ fontSize: 15, fontWeight: 700, color: remote.c }}>{pct}%</span>
                  <span style={{ fontSize: 11, color: 'var(--muted)' }}>{fmt(remote.v * prodFactor)}</span>
                </div>
              </div>
            )
          })()}
        </div>
      </div>

      {/* Daily chart + hourly load */}
      <Reveal className="grid charts" style={{ marginBottom: 14 }}>
        <div className="card">
          <div className="card-h" style={{ flexWrap: 'wrap', rowGap: 6, alignItems: 'flex-end' }}>
            <div className="card-title"><span className="tdot" style={{ background: C.blue }} />Өдрийн дуудлага — сувгаар</div>
            <div style={{ display: 'flex', alignItems: 'baseline', gap: 16 }}>
              <div style={{ fontSize: 10, color: 'var(--muted)' }}>{selDays.size} өдөр</div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                <span className="num" style={{ fontSize: 20, fontWeight: 800, color: C.blue, lineHeight: 1 }}>{fmt(chSelSum)}</span>
                <span style={{ fontSize: 10.5, color: 'var(--muted)' }}>нийт дуудлага</span>
              </div>
              <div style={{ display: 'flex', alignItems: 'baseline', gap: 5 }}>
                <span className="num" style={{ fontSize: 20, fontWeight: 800, color: C.teal, lineHeight: 1 }}>{fmt(selAnswered)}</span>
                <span style={{ fontSize: 10.5, color: 'var(--muted)' }}>амжилттай авсан</span>
              </div>
            </div>
          </div>
          <DailyChart rows={daily} selDays={selDays} selChan={prodChanKey} onToggle={toggleDay} />
          <div className="legend-inline" style={{ fontSize: 9.5 }}>
            {CH.map(c => <span key={c.k}><i style={{ background: c.c }} />{c.n}</span>)}
            <span style={{ color: 'var(--muted2)' }}>👆 багана дарж өдөр нэмэх/хасах</span>
          </div>
        </div>
        <div className="card">
          <div className="card-h">
            <div className="card-title"><span className="tdot" style={{ background: C.teal }} />Цагийн ачаалал</div>
            <div className="legend-inline">
              <span><i style={{ background: C.teal }} />Авсан</span>
              <span><i style={{ background: C.coral }} />Таслагдсан</span>
              <span><i style={{ background: C.gold }} />Timeout</span>
            </div>
          </div>
          <HourChart hourly={hourly} fac={hourFac} />
          {showOutage && (
            <div className="callout">
              ⚠️ <b>Гэнэтийн ачаалал:</b> 7 сарын 7-ны 12:00 цагт MBusiness Plus дээр бүх хэрэглэгч НӨАТ баримт гаргаж чадахгүй саатал үүсэж, 12:30-д хэвийн болсон. Тухайн үед 316 дуудлага, 233 авсан (73.7%).
            </div>
          )}
        </div>
      </Reveal>

      {/* Levels + products */}
      <Reveal className={`grid ${R.levels ? (R.reqTypes ? 'levels-prod3' : 'levels-prod') : ''}`} style={R.levels ? { marginBottom: 14 } : { gridTemplateColumns: '1fr', marginBottom: 14 }}>
        {R.levels && (() => {
          const { svg: lvSvg, tot: lvTot } = mkDonutSvg(R.levels)
          return (
            <div className="card">
              <div className="card-h">
                <div className="card-title"><span className="tdot" style={{ background: C.coral }} />{R.levelsTitle ?? 'Асуудлын түвшин'}</div>
              </div>
              <div className="donut-wrap" style={{ flexDirection: 'column', alignItems: 'center', gap: 14 }}>
                <div style={{ position: 'relative', width: 140, height: 140 }}>
                  <div dangerouslySetInnerHTML={{ __html: lvSvg }} />
                  <div className="donut-center">
                    <div className="dc-val num">{fmt(lvTot)}</div>
                  </div>
                </div>
                <div className="legend" style={{ width: '100%' }}>
                  {R.levels.map((lv, i) => {
                    const info = R.levelInfo?.[lv.n]
                    return (
                      <div key={i}>
                        <div className="lg">
                          <div className="lg-l"><span className="lg-mk" style={{ background: lv.c }} />{lv.n}</div>
                          <div><span className="lg-v">{(lv.v / lvTot * 100).toFixed(1)}%</span><span className="lg-c">{fmt(lv.v)}</span></div>
                        </div>
                        {info && (
                          <div style={{ fontSize: 10, lineHeight: 1.45, color: 'var(--muted)', padding: '0 0 8px 16px', marginTop: -2 }}>
                            {info.sub && <div>{info.sub}</div>}
                            {info.top && <div style={{ color: 'var(--text-soft)' }}>{info.top}</div>}
                          </div>
                        )}
                      </div>
                    )
                  })}
                </div>
              </div>
            </div>
          )
        })()}
        {R.reqTypes && (() => {
          const rt = R.reqTypes.reduce((t, x) => t + x.v, 0) || 1
          const rmax = Math.max(...R.reqTypes.map(x => x.v), 1)
          return (
            <div className="card">
              <div className="card-h">
                <div className="card-title"><span className="tdot" style={{ background: C.blue }} />Тикетийн ангилал</div>
                <div className="num" style={{ fontSize: 12, fontWeight: 700, color: 'var(--muted)' }}>{fmt(rt)}</div>
              </div>
              <div style={{ display: 'flex', flexDirection: 'column', gap: 2, marginTop: 4 }}>
                {R.reqTypes.map((x, i) => {
                  const col = x.n === 'Гомдол' ? C.coral : C.blue
                  return (
                    <div key={i} className="hbar">
                      <div className="hbar-top">
                        <span className="n" style={{ color: x.n === 'Гомдол' ? C.coral : undefined }}>{x.n}</span>
                        <span className="num" style={{ fontSize: 11.5 }}><b style={{ color: col }}>{x.v}</b> <span style={{ color: 'var(--muted)' }}>{(x.v / rt * 100).toFixed(1)}%</span></span>
                      </div>
                      <div className="hbar-track"><div className="hbar-fill" style={{ width: `${Math.max(x.v / rmax * 100, 1.5)}%`, background: `color-mix(in srgb, ${col} 70%, transparent)` }} /></div>
                    </div>
                  )
                })}
              </div>
              <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 8 }}>Засварын төрөл 2</div>
            </div>
          )
        })()}
        <div className="card">
          <div className="card-h">
            <div className="card-title"><span className="tdot" style={{ background: C.gold }} />Бүтээгдэхүүний төрөл</div>
          </div>
          <div style={{ marginTop: 6 }}>
            <div style={{ display: 'flex', height: 16, borderRadius: 8, overflow: 'hidden', background: 'var(--track)' }}>
              {R.products.map((p, i) => {
                const active = selProd === p.n
                const dimmed = selProd !== null && !active
                return (
                  <div key={i} onClick={() => setSelProd(prev => prev === p.n ? null : p.n)} title={`${p.n} · ${(p.v / ptot * 100).toFixed(1)}%`}
                    style={{ width: `${Math.max(p.v / ptot * 100, 0.3)}%`, background: p.c, cursor: 'pointer', opacity: dimmed ? 0.3 : 1, transition: 'opacity .15s', outline: active ? `1.5px solid ${C.gold}` : 'none', outlineOffset: -1.5 }} />
                )
              })}
            </div>
            <div className="legend-inline" style={{ marginTop: 12, justifyContent: 'space-between', fontSize: 12.5 }}>
              {R.products.map((p, i) => {
                const active = selProd === p.n
                const dimmed = selProd !== null && !active
                return (
                  <span key={i} onClick={() => setSelProd(prev => prev === p.n ? null : p.n)}
                    style={{ cursor: 'pointer', opacity: dimmed ? 0.45 : 1, fontWeight: active ? 700 : 500, color: active ? 'var(--fg)' : undefined }}>
                    <i style={{ background: p.c, width: 10, height: 10 }} />{p.n} <b style={{ color: p.c }}>{(p.v / ptot * 100).toFixed(1)}%</b>
                  </span>
                )
              })}
            </div>
          </div>
          {R.prodIssues && (
            <div style={{ marginTop: 16, display: 'flex', flexDirection: 'column', gap: 12 }}>
              {R.prodIssues.map((pi, i) => {
                const pc = R.products.find(p => p.n === pi.prod)?.c || C.gold
                return (
                  <div key={i}>
                    <div style={{ fontSize: 11, fontWeight: 700, color: pc, marginBottom: 6 }}>{pi.prod}
                      {pi.sub && <span style={{ fontWeight: 500, color: 'var(--muted)', marginLeft: 8 }}>{pi.sub}</span>}
                    </div>
                    <div style={{ display: 'flex', flexWrap: 'wrap', gap: 8 }}>
                      {pi.cats.map((c, j) => {
                        const key = `${pi.prod}|${c.n}`
                        const subs = R.prodSubcats?.[key]
                        const open = expandedCat === key
                        return (
                          <span key={j} onClick={() => subs && setExpandedCat(prev => prev === key ? null : key)}
                            style={{ flex: '1 1 0', minWidth: 110, textAlign: 'center', fontSize: 11, padding: '7px 10px', borderRadius: 7,
                              background: `${pc}1c`, color: 'var(--text-soft)', cursor: subs ? 'pointer' : 'default',
                              outline: open ? `1.5px solid ${pc}` : 'none', outlineOffset: -1.5 }}>
                            {c.n} <b style={{ color: pc }}>{c.c != null ? c.pct.toFixed(1) : c.pct.toFixed(0)}%</b>{c.c != null && <span style={{ color: 'var(--muted)' }}> · {c.c}</span>}
                          </span>
                        )
                      })}
                    </div>
                    {(() => {
                      const openEntry = pi.cats.find(c => expandedCat === `${pi.prod}|${c.n}`)
                      const subs = openEntry && R.prodSubcats?.[`${pi.prod}|${openEntry.n}`]
                      if (!openEntry || !subs) return null
                      return (
                        <div style={{ marginTop: 8, padding: '10px 12px', borderRadius: 8, background: 'var(--panel-hi)', border: `1px solid ${pc}30` }}>
                          <div style={{ fontSize: 10, color: 'var(--muted)', marginBottom: 7 }}>{pi.prod} · {openEntry.n} — дэд ангилал</div>
                          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                            {subs.map((s, k) => (
                              <span key={k} style={{ fontSize: 10.5, padding: '4px 9px', borderRadius: 6, background: 'var(--track)', color: 'var(--text-soft)' }}>
                                {s.n} <b style={{ color: pc }}>{s.pct}%</b> · {s.c}
                              </span>
                            ))}
                          </div>
                        </div>
                      )
                    })()}
                  </div>
                )
              })}
            </div>
          )}
        </div>
      </Reveal>

      {/* Issues */}
      <Reveal className={`grid ${R.errorByProd || R.openByType ? 'issues-err' : ''}`} style={R.errorByProd || R.openByType ? { marginBottom: 14 } : { gridTemplateColumns: '1fr', marginBottom: 14 }}>
        <div className="card">
          <div className="card-h">
            <div className="card-title"><span className="tdot" style={{ background: C.violet }} />Топ асуудлын төрөл
              {selProd && <span style={{ fontSize: 10, color: C.gold, fontWeight: 600, marginLeft: 10, letterSpacing: .5 }}>· {selProd}</span>}
            </div>
            {R.issueStatus && (
              <div style={{ fontSize: 10, color: 'var(--muted)' }}>
                <span style={{ color: C.teal }}>✓ шийдсэн</span> · <span style={{ color: C.coral }}>⏳ хүлээгдэж/шийдээгүй</span> · <span style={{ color: C.violet }}>↗ шилжүүлсэн</span>
              </div>
            )}
          </div>
          <div style={{ marginTop: 4 }} key={selProd ?? 'all'} className="issue-list">
            {filteredIssues.slice(0, 10).map((it, i) => {
              const col = TAGCOL[it.t] || C.blue
              return (
                <div key={i} className="hbar">
                  <div className="hbar-top">
                    <span className="n"><b style={{ color: 'var(--muted)', marginRight: 6 }}>{i + 1}</b>{it.n} <span className="tag" style={{ background: `${col}22`, color: col }}>{it.t}</span></span>
                    <span style={{ display: 'flex', alignItems: 'baseline', gap: 10 }}>
                      {(() => {
                        const st = R.issueStatus?.[it.n]
                        if (!st) return null
                        return (
                          <span style={{ fontSize: 10, color: 'var(--muted)', whiteSpace: 'nowrap' }}>
                            <span style={{ color: C.teal }}>✓{st[0]}</span>
                            {st[1] > 0 && <span style={{ color: C.coral, fontWeight: 700 }}> · ⏳{st[1]}</span>}
                            {st[2] > 0 && <span style={{ color: C.violet, fontWeight: 700 }}> · ↗{st[2]}</span>}
                          </span>
                        )
                      })()}
                      <span className="v" style={{ color: col }}>{Math.round(it.v * prodFactor)}</span>
                    </span>
                  </div>
                  <div className="hbar-track">
                    <div className="hbar-fill" style={{ width: `${it.v / issueMax * 100}%`, background: `linear-gradient(90deg,${col}88,${col})` }} />
                  </div>
                </div>
              )
            })}
          </div>
        </div>
        {R.errorByProd && (() => {
          const errTot = R.errorByProd.reduce((s, x) => s + x.v, 0) || 1
          const errMax = Math.max(...R.errorByProd.map(x => x.v))
          return (
            <div className="card" style={{ border: '2px solid #ff2d3a', boxShadow: '0 0 14px #ff2d3a55' }}>
              <div className="card-h">
                <div className="card-title"><span className="tdot" style={{ background: C.coral }} />Алдааны тикет — бүтээгдэхүүнээр</div>
                <div className="num" style={{ fontSize: 13, fontWeight: 700, color: C.coral }}>{fmt(errTot)}</div>
              </div>
              <div style={{ marginTop: 6, display: 'flex', flexDirection: 'column', gap: 12 }}>
                {R.errorByProd.map((p, i) => {
                  const subs = R.prodSubcats?.[`${p.n}|Алдаа`]
                  return (
                    <div key={i}>
                      <div className="hbar">
                        <div className="hbar-top">
                          <span className="n">{p.n}</span>
                          <span className="v" style={{ color: p.c }}>{(p.v / errTot * 100).toFixed(1)}% · {fmt(p.v)}</span>
                        </div>
                        <div className="hbar-track">
                          <div className="hbar-fill" style={{ width: `${Math.max(p.v / errMax * 100, 2)}%`, background: `linear-gradient(90deg,${p.c}99,${p.c})` }} />
                        </div>
                      </div>
                      {subs && (
                        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, marginTop: 8 }}>
                          {subs.map((s, j) => (
                            <span key={j} style={{ flex: '1 1 0', minWidth: 110, textAlign: 'center', fontSize: 10.5, padding: '6px 9px', borderRadius: 7, background: `${p.c}1c`, color: 'var(--text-soft)' }}>
                              {s.n} <b style={{ color: p.c }}>{s.pct}%</b> · {s.c}
                            </span>
                          ))}
                        </div>
                      )}
                    </div>
                  )
                })}
              </div>
            </div>
          )
        })()}
        {R.openByType && !R.errorByProd && (() => {
          const ob = R.openByType
          const tu = ob.reduce((t, x) => t + x.u, 0), tw = ob.reduce((t, x) => t + x.w, 0), tt = ob.reduce((t, x) => t + x.t, 0)
          const cell = (v: number, col: string) => <td className="num" style={{ textAlign: 'right', fontWeight: v ? 700 : 400, color: v ? col : 'var(--muted)', opacity: v ? 1 : 0.4 }}>{v}</td>
          return (
            <div className="card">
              <div className="card-h">
                <div className="card-title"><span className="tdot" style={{ background: C.coral }} />Шийдэгдээгүй тикет — төрлөөр</div>
                <div className="num" style={{ fontSize: 13, fontWeight: 700, color: C.coral }}>{tu + tw + tt}</div>
              </div>
              <div style={{ overflowX: 'auto' }}>
                <table className="tbl">
                  <thead><tr><th>Асуудлын төрөл</th><th style={{ textAlign: 'right', color: C.coral }}>✗</th><th style={{ textAlign: 'right', color: C.gold }}>⏳</th><th style={{ textAlign: 'right', color: C.violet }}>↗</th><th style={{ textAlign: 'right' }}>Нийт</th></tr></thead>
                  <tbody>
                    {ob.map((x, i) => (
                      <tr key={i}>
                        <td className="name">{x.n}</td>
                        {cell(x.u, C.coral)}{cell(x.w, C.gold)}{cell(x.t, C.violet)}
                        <td className="num" style={{ textAlign: 'right', fontWeight: 700 }}>{x.u + x.w + x.t}</td>
                      </tr>
                    ))}
                    <tr style={{ borderTop: '1px solid var(--border)' }}>
                      <td className="name" style={{ fontWeight: 700 }}>Нийт</td>
                      {cell(tu, C.coral)}{cell(tw, C.gold)}{cell(tt, C.violet)}
                      <td className="num" style={{ textAlign: 'right', fontWeight: 800, color: C.coral }}>{tu + tw + tt}</td>
                    </tr>
                  </tbody>
                </table>
              </div>
              <div style={{ fontSize: 10, color: 'var(--muted)', marginTop: 6 }}>✗ шийдээгүй · ⏳ харилцагчийг хүлээж буй · ↗ шилжүүлсэн</div>
              {R.openFacts && (
                <div style={{ display: 'flex', flexDirection: 'column', gap: 6, marginTop: 10 }}>
                  {R.openFacts.map((f, i) => (
                    <div key={i} style={{ display: 'flex', alignItems: 'baseline', gap: 10, padding: '6px 10px', borderRadius: 8, background: `${C.coral}10`, borderLeft: `3px solid ${C.coral}` }}>
                      <b className="num" style={{ fontSize: 15, color: 'var(--fg)', minWidth: 54 }}>{f.v}</b>
                      <span style={{ fontSize: 11, color: 'var(--text-soft)' }}>{f.l}</span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )
        })()}
      </Reveal>

      {R.complaints && (
        <Reveal style={{ marginBottom: 14 }}>
          <ComplaintCard data={R.complaints} totalTickets={R.resolved + R.unresolved + R.tkTransferred} />
        </Reveal>
      )}

      {/* Agents + transferred */}
      <Reveal className="grid two">
        <div className="card">
          <div className="card-h">
            <div className="card-title"><span className="tdot" style={{ background: C.gold }} />Ажилтны үзүүлэлт</div>
            <div style={{ fontSize: 11, color: 'var(--muted)' }}>
              {R.agents.length} ажилтан · {fmt(selAnswered)} дуудлага{avgR != null ? ' · ★ ' + avgR.toFixed(2) : ''}
            </div>
          </div>
          <div style={{ overflowX: 'auto' }}>
            <table className="tbl">
              <thead><tr><th>#</th><th>Нэр</th><th>📞</th><th>Ачаалал</th><th>📋</th><th>⏱ мин</th><th style={{ textAlign: 'right' }}>Үнэлгээ</th></tr></thead>
              <tbody>
                {R.agents.map((a, i) => {
                  const rc = i < 3 ? C.gold : 'var(--muted)'
                  const stars = a.r != null
                    ? <><span className="stars">{'★'.repeat(Math.round(a.r))}{'☆'.repeat(5 - Math.round(a.r))}</span> {a.r.toFixed(2)}</>
                    : <span className="norate">үнэлгээгүй</span>
                  return (
                    <tr key={i}>
                      <td className="rank" style={{ color: rc }}>{i + 1}</td>
                      <td className="name">{a.n}{R.agentIssues?.[a.n] && (
                        <div style={{ fontSize: 10, fontWeight: 400, color: 'var(--muted)', whiteSpace: 'nowrap' }}>{R.agentIssues[a.n]}</div>
                      )}</td>
                      <td className="num" style={{ color: C.blue, fontWeight: 600 }}>{fmt(a.c * factor)}</td>
                      <td className="barcell"><div className="tbl-bar"><span style={{ width: `${a.c / agentMax * 100}%`, background: `linear-gradient(90deg,${C.blue}88,${C.blue})` }} /></div></td>
                      <td className="num" style={{ color: C.teal }}>{a.tk != null ? fmt(a.tk * factor) : <span className="norate">—</span>}</td>
                      <td className="num" style={{ color: a.t > 5.5 ? C.coral : a.t < 3 ? C.teal : '#c9cfdc' }}>{a.t.toFixed(1)}</td>
                      <td style={{ textAlign: 'right', fontSize: 11.5 }}>{stars}</td>
                    </tr>
                  )
                })}
              </tbody>
            </table>
          </div>
        </div>
        <div className="card">
          <div className="card-h"><div className="card-title"><span className="tdot" style={{ background: C.coral }} />Асуудалтай тикет — хариуцсан ажилтнаар</div></div>
          {R.recv.length === 0 ? (
            <div style={{ fontSize: 12, color: 'var(--muted)', padding: '8px 0' }}>Энэ хугацаанд задаргаа алга.</div>
          ) : (() => {
            const RED = C.coral, MAROON = '#9e3b2e', GREEN = C.green
            const totalOk   = R.recv.reduce((s, r) => s + r.ok, 0)
            const totalWait = R.recv.reduce((s, r) => s + r.wait, 0)
            const totalUnres= R.recv.reduce((s, r) => s + ((r as {unres?:number}).unres ?? 0), 0)
            const grand = totalOk + totalWait + totalUnres
            const box = (label: string, val: number, col: string) => (
              <div style={{ background: `${col}12`, border: `1px solid ${col}30`, borderRadius: 8, padding: '7px 10px' }}>
                <div style={{ fontSize: 9, color: col, fontWeight: 600, letterSpacing: '0.05em', marginBottom: 3 }}>{label}</div>
                <div style={{ display: 'flex', alignItems: 'baseline', gap: 4 }}>
                  <span className="num" style={{ fontSize: 20, fontWeight: 700, color: col }}>{val}</span>
                  <span style={{ fontSize: 10, color: 'var(--muted)' }}>{grand > 0 ? Math.round(val/grand*100) : 0}%</span>
                </div>
              </div>
            )
            return (
              <div>
                {/* Status summary strip */}
                <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3,1fr)', gap: 6, marginBottom: 10 }}>
                  {box(R.recvLabels?.unres ?? 'ШИЙДЭГДЭЭГҮЙ', totalUnres, RED)}
                  {box(R.recvLabels?.wait ?? 'ШИЛЖҮҮЛСЭН (ХЭВЭЭР)', totalWait, MAROON)}
                  {box(R.recvLabels?.ok ?? 'ШИЛЖҮҮЛЭЭД ШИЙДСЭН', totalOk, GREEN)}
                </div>
                {/* Progress bar */}
                {grand > 0 && (
                  <div style={{ display: 'flex', height: 4, borderRadius: 4, overflow: 'hidden', marginBottom: 10, gap: 1 }}>
                    {totalUnres> 0 && <div style={{ flex: totalUnres, background: RED }} />}
                    {totalWait > 0 && <div style={{ flex: totalWait,  background: MAROON }} />}
                    {totalOk   > 0 && <div style={{ flex: totalOk,    background: GREEN }} />}
                  </div>
                )}
                <div style={{ position: 'relative' }}>
                  {/* Highlight the X (unresolved) column across header + rows */}
                  <div style={{ position: 'absolute', top: -2, bottom: -2, right: 120, width: 40, border: '3px solid #ff2d3a', borderRadius: 10, boxShadow: '0 0 10px #ff2d3a88', pointerEvents: 'none', zIndex: 2 }} />
                  {/* Header row */}
                  <div style={{ display: 'flex', justifyContent: 'space-between', padding: '0 4px 4px', borderBottom: '1px solid var(--border)', marginBottom: 4 }}>
                    <span style={{ fontSize: 9, color: 'var(--muted)', fontWeight: 600, letterSpacing: '0.04em' }}>АЖИЛТАН</span>
                    <div style={{ display: 'flex', gap: 16, fontSize: 9, color: 'var(--muted)', fontWeight: 600 }}>
                      <span style={{ color: RED,    minWidth: 28, textAlign: 'center' }}>✗</span>
                      <span style={{ color: MAROON, minWidth: 28, textAlign: 'center' }}>↗</span>
                      <span style={{ color: GREEN,  minWidth: 28, textAlign: 'center' }}>✓</span>
                      <span style={{ color: C.gold, minWidth: 22, textAlign: 'right' }}>Нийт</span>
                    </div>
                  </div>
                  {/* Per-agent rows */}
                  {R.recv.map((r, i) => {
                    const unres = (r as { unres?: number }).unres ?? 0
                    const rowBg = unres > 0 ? `${RED}12` : r.wait > 0 ? `${MAROON}12` : `${GREEN}08`
                    return (
                      <div key={i} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '5px 6px', background: rowBg, borderRadius: 6, marginBottom: 2 }}>
                        <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--fg)' }}>{r.n}</div>
                        <div style={{ display: 'flex', gap: 16, alignItems: 'center' }}>
                          <span className="num" style={{ minWidth: 28, textAlign: 'center', fontSize: 13, fontWeight: 700, color: unres > 0 ? RED : 'var(--muted)', opacity: unres > 0 ? 1 : 0.3 }}>{unres}</span>
                          <span className="num" style={{ minWidth: 28, textAlign: 'center', fontSize: 13, fontWeight: 700, color: r.wait > 0 ? MAROON : 'var(--muted)', opacity: r.wait > 0 ? 1 : 0.3 }}>{r.wait}</span>
                          <span className="num" style={{ minWidth: 28, textAlign: 'center', fontSize: 13, fontWeight: 700, color: r.ok > 0 ? GREEN : 'var(--muted)', opacity: r.ok > 0 ? 1 : 0.3 }}>{r.ok}</span>
                          <b className="num" style={{ minWidth: 22, textAlign: 'right', fontSize: 12, color: C.gold }}>{r.ok + r.wait + unres}</b>
                        </div>
                      </div>
                    )
                  })}
                </div>
                {R.recvNote && (
                  <div style={{ fontSize: 10.5, lineHeight: 1.5, color: 'var(--muted)', marginTop: 10 }}>{R.recvNote}</div>
                )}
              </div>
            )
          })()}
        </div>
      </Reveal>

      <div className="hint">
        💡 Дээд талд <b>«W1–W8 · Нэгдсэн»</b>-ээс долоо хоногоо сонгоно.
        Доор нь өдрийн чипээр эсвэл <b>графикийн багана дээр дарж</b> хүссэн өдрүүдээ шүүнэ.
      </div>
    </div>
  )
}
