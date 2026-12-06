import Head from 'next/head'
import Link from 'next/link'
import tripData from '../../data/sa-trip-plan.json'

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const shortDate = (d) => { const [, m, day] = d.split('-').map(Number); return `${m}/${day}` }
const dayOfWeek = (d) => { const [y, m, day] = d.split('-').map(Number); return DOW[new Date(y, m - 1, day).getDay()] }

export async function getStaticPaths() {
  return { paths: tripData.days.map((d) => ({ params: { date: d.date } })), fallback: false }
}

export async function getStaticProps({ params }) {
  const idx = tripData.days.findIndex((d) => d.date === params.date)
  const day = tripData.days[idx]
  const prev = idx > 0 ? { date: tripData.days[idx - 1].date, label: tripData.days[idx - 1].label, emoji: tripData.days[idx - 1].emoji } : null
  const next = idx < tripData.days.length - 1 ? { date: tripData.days[idx + 1].date, label: tripData.days[idx + 1].label, emoji: tripData.days[idx + 1].emoji } : null
  return { props: { day, prev, next } }
}

// 文字 → 時間軸（highlight 時間 + ✅/⏳ 狀態）
function TextBlock({ text }) {
  if (!text || !text.trim()) return null
  return (
    <div className="tl">
      {text.split('\n').map((line, i) => {
        if (!line.trim()) return <div key={i} className="tl-gap" />
        const hasOk = line.includes('✅')
        const hasPend = line.includes('⏳')
        const cls = hasOk ? ' st-ok' : hasPend ? ' st-pend' : ''
        const parts = line.split(/(\d{1,2}:\d{2})/)
        return (
          <div key={i} className={`tl-line${cls}`}>
            {parts.map((p, j) => (/^\d{1,2}:\d{2}$/.test(p)
              ? <span key={j} className="time-hl">{p}</span>
              : <span key={j}>{p}</span>))}
          </div>
        )
      })}
    </div>
  )
}

const SECTIONS = [
  { key: 'itinerary', title: '當日行程', icon: '📋' },
  { key: 'transport', title: '交通與航班', icon: '🚗' },
  { key: 'accommodation', title: '住宿', icon: '🏨' },
  { key: 'tour', title: '活動與門票', icon: '🎟️' },
  { key: 'keyLocs', title: '重要地點 / 補給', icon: '📍' },
  { key: 'remarks', title: '防坑貼士', icon: '⚠️' },
  { key: 'toDo', title: '待辦與預訂', icon: '✅' },
  { key: 'notes', title: '備註', icon: '📝' },
]

export default function DayDetail({ day, prev, next }) {
  const title = `${shortDate(day.date)} ${dayOfWeek(day.date)} · ${day.label}`
  const booked = (day.toDo.match(/✅/g) || []).length
  const pending = (day.toDo.match(/⏳/g) || []).length
  return (
    <>
      <Head>
        <title>{title} — South America 2026</title>
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      </Head>
      <div className="sa-page">
        <div className="sa-day-top" style={{ background: day.color }}>
          <Link href="/sa-trip-plan" className="sa-back">← 返回總覽</Link>
          <div className="sa-day-top-inner">
            <div className="sa-day-top-date">{shortDate(day.date)} <span>{dayOfWeek(day.date)}</span></div>
            <h1>{day.emoji} {day.label}</h1>
            <div className="sa-day-top-city">{day.city}</div>
            {(booked > 0 || pending > 0) && (
              <div className="sa-status">
                {booked > 0 && <span className="sa-status-badge ok">✅ {booked} 已訂</span>}
                {pending > 0 && <span className="sa-status-badge pend">⏳ {pending} 待辦</span>}
              </div>
            )}
          </div>
        </div>

        <div className="sa-day-nav">
          {prev ? (
            <Link href={`/sa-trip-plan/${prev.date}`} className="sa-day-nav-btn">
              <span className="sa-day-nav-dir">← 前一天</span>
              <span className="sa-day-nav-lbl">{prev.emoji} {shortDate(prev.date)} {prev.label}</span>
            </Link>
          ) : <span />}
          {next ? (
            <Link href={`/sa-trip-plan/${next.date}`} className="sa-day-nav-btn" style={{ textAlign: 'right' }}>
              <span className="sa-day-nav-dir">後一天 →</span>
              <span className="sa-day-nav-lbl">{next.emoji} {shortDate(next.date)} {next.label}</span>
            </Link>
          ) : <span />}
        </div>

        <div className="sa-body sa-day-body">
          {SECTIONS.filter((s) => day[s.key] && day[s.key].trim()).map((s) => (
            <div key={s.key} className={`sa-sec ${s.key === 'remarks' ? 'sa-sec-warn' : ''}`}>
              <div className="sa-sec-title">{s.icon} {s.title}</div>
              <TextBlock text={day[s.key]} />
            </div>
          ))}
          {day.links && day.links.length > 0 && (
            <div className="sa-sec">
              <div className="sa-sec-title">🔗 相關連結</div>
              <div className="sa-links">
                {day.links.map((u, i) => (
                  <a key={i} href={u} target="_blank" rel="noopener noreferrer" className="sa-link">{u}</a>
                ))}
              </div>
            </div>
          )}
        </div>
      </div>
    </>
  )
}
