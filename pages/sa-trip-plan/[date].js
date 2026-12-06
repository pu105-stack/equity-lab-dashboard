import { useState, useEffect, useRef } from 'react'
import Head from 'next/head'
import Link from 'next/link'
import tripData from '../../data/sa-trip-plan.json'

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const shortDate = (d) => { const [, m, day] = d.split('-').map(Number); return `${m}/${day}` }
const dayOfWeek = (d) => { const [y, m, day] = d.split('-').map(Number); return DOW[new Date(y, m - 1, day).getDay()] }
const gmaps = (lat, lng, name) => `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`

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

// 通用字（唔應該單獨 highlight）
const GENERIC_ZH = new Set(['機場', '碼頭', '超市', '民宿', '餐廳', '莊園', '市場', '公墓', '書店', '森林', '公園', '玫瑰園', '起點', '鎮中心', '觀景台', '巴士站', '巴士總站', '大冰川'])

// 重要地點 bold + 可點擊聚焦地圖（只 match 具體景點/住宿，唔 match 國家/地區名）
function highlightPoints(text, points, onFocus) {
  if (!text) return null
  if (!points || !points.length) return text
  const termToIdx = {}
  const terms = []
  points.forEach((p, idx) => {
    const clean = (p.name || '').replace(/[（(][^）)]*[）)]/g, '').trim()
    const add = (t) => {
      t = (t || '').trim()
      if (t.length >= 2 && !GENERIC_ZH.has(t) && !termToIdx[t]) { termToIdx[t] = idx; terms.push(t) }
    }
    add(clean)
    // 中文 run (2+ 字) + 英文多字詞組（唔拆散做單字）
    const runs = clean.match(/[\u4e00-\u9fff]{2,}|[A-Za-zÀ-ÿ]+(?:[ .'’][A-Za-zÀ-ÿ]+)*/g) || []
    runs.forEach(add)
  })
  if (!terms.length) return text
  terms.sort((a, b) => b.length - a.length)
  const re = new RegExp('(' + terms.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')', 'g')
  const out = []
  let last = 0, m
  while ((m = re.exec(text)) !== null) {
    out.push(text.slice(last, m.index))
    const idx = termToIdx[m[1]]
    out.push(<b key={m.index} className="pt" onClick={() => onFocus(idx)}>{m[1]}</b>)
    last = m.index + m[1].length
  }
  out.push(text.slice(last))
  return out
}

function TextBlock({ text, points, onFocus }) {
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
              : <span key={j}>{highlightPoints(p, points, onFocus)}</span>))}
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
  const points = day.points || []

  const mapEl = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef([])

  // 地圖（每日地點）
  useEffect(() => {
    if (typeof window === 'undefined' || !points.length) return
    const init = () => {
      if (!window.L) return
      const L = window.L
      const map = L.map(mapEl.current, { scrollWheelZoom: false })
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors', maxZoom: 18,
      }).addTo(map)
      const ms = []
      const bounds = []
      points.forEach((p, idx) => {
        bounds.push([p.lat, p.lng])
        const icon = L.divIcon({
          className: '',
          html: `<div style="width:18px;height:18px;border-radius:50%;background:${day.color};border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)"></div>`,
          iconSize: [18, 18], iconAnchor: [9, 9],
        })
        const mk = L.marker([p.lat, p.lng], { icon }).addTo(map)
        mk.bindPopup(`<b>${p.name}</b><br><a href="${gmaps(p.lat, p.lng)}" target="_blank" rel="noopener">📍 Open Google Maps</a>`)
        ms.push(mk)
      })
      markersRef.current = ms
      if (bounds.length === 1) map.setView(bounds[0], 14)
      else map.fitBounds(bounds, { padding: [30, 30] })
      mapRef.current = map
    }
    if (window.L) { init() }
    else {
      const s = document.createElement('script')
      s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
      s.onload = init
      document.head.appendChild(s)
    }
    return () => { if (mapRef.current) { mapRef.current.remove(); mapRef.current = null } markersRef.current = [] }
  }, [day.date])

  const focusPoint = (idx) => {
    const mk = markersRef.current[idx]
    if (mk && mapRef.current) {
      mapRef.current.setView(mk.getLatLng(), 15)
      mk.openPopup()
      mapEl.current?.scrollIntoView({ behavior: 'smooth', block: 'start' })
    }
  }

  // remark（localStorage 持久化）
  const remarkKey = `sa-remark-${day.date}`
  const [remark, setRemark] = useState('')
  const [remarkLoaded, setRemarkLoaded] = useState(false)
  useEffect(() => {
    setRemark(localStorage.getItem(remarkKey) || '')
    setRemarkLoaded(true)
  }, [remarkKey])
  const saveRemark = (v) => {
    setRemark(v)
    localStorage.setItem(remarkKey, v)
  }

  return (
    <>
      <Head>
        <title>{title} — South America 2026</title>
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      </Head>
      <div className="sa-page">
        <div className="sa-day-top" style={{ backgroundColor: day.color, backgroundImage: `linear-gradient(rgba(0,0,0,.52), rgba(0,0,0,.42)), url('${day.hero}')`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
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

        {day.flights && day.flights.length > 0 && (
          <div className="sa-flight-bar">
            {day.flights.map((f, i) => (
              <div key={i} className="sa-flight">
                <div className="sa-flight-info">
                  <b>✈️ {f.code}</b> <span className="sa-flight-airline">{f.airline}</span>
                  <div className="sa-flight-route">{f.route}</div>
                </div>
                <div className="sa-flight-btns">
                  <a href={`https://www.flightaware.com/live/flight/${f.code}`} target="_blank" rel="noopener noreferrer">FlightAware</a>
                  <a href={`https://www.flightradar24.com/data/flights/${f.code.toLowerCase()}`} target="_blank" rel="noopener noreferrer">Radar24</a>
                </div>
              </div>
            ))}
          </div>
        )}

        {points.length > 0 && (
          <div className="sa-map sa-map-mini" ref={mapEl} key={day.date} />
        )}

        <div className="sa-day-nav">
          {prev ? (
            <Link href={`/sa-trip-plan/${prev.date}`} className="sa-day-nav-btn">
              <span className="sa-day-nav-dir">← 前一天</span>
              <span className="sa-day-nav-lbl">{prev.emoji} {shortDate(prev.date)} {prev.label}</span>
            </Link>
          ) : <span />}
          {next ? (
            <Link href={`/sa-trip-plan/${next.date}`} className="sa-day-nav-btn sa-day-nav-next" style={{ textAlign: 'right', background: day.color }}>
              <span className="sa-day-nav-dir">後一天 →</span>
              <span className="sa-day-nav-lbl">{next.emoji} {shortDate(next.date)} {next.label}</span>
            </Link>
          ) : <span />}
        </div>

        <div className="sa-body sa-day-body">
          {points.length > 0 && (
            <div className="sa-sec">
              <div className="sa-sec-title">📍 今日地點（點擊聚焦地圖）</div>
              <div className="sa-pt-list">
                {points.map((p, i) => (
                  <button key={i} className="sa-pt-chip" onClick={() => focusPoint(i)}>
                    {p.name} <a href={gmaps(p.lat, p.lng)} target="_blank" rel="noopener" onClick={(e) => e.stopPropagation()}>🗺️</a>
                  </button>
                ))}
              </div>
            </div>
          )}

          {SECTIONS.filter((s) => day[s.key] && day[s.key].trim()).map((s) => (
            <div key={s.key} className={`sa-sec ${s.key === 'remarks' ? 'sa-sec-warn' : ''}`}>
              <div className="sa-sec-title">{s.icon} {s.title}</div>
              <TextBlock text={day[s.key]} points={points} onFocus={focusPoint} />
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

          {/* Remark tab */}
          <div className="sa-sec">
            <div className="sa-sec-title">📝 我的備註 <span className="sa-remark-hint">（儲存喺本機）</span></div>
            <textarea
              className="sa-remark"
              placeholder="喺度 mark 低你嘅筆記…"
              value={remark}
              disabled={!remarkLoaded}
              onChange={(e) => saveRemark(e.target.value)}
            />
          </div>
        </div>
      </div>
    </>
  )
}
