import { useState, useEffect, useRef } from 'react'
import Head from 'next/head'
import tripData from '../data/sa-trip-plan.json'

// 幫 Leaflet 準備 marker icon（CDN 預設 icon 路徑會 404）
function iconFor(color) {
  if (typeof window === 'undefined' || !window.L) return null
  return window.L.divIcon({
    className: '',
    html: `<div style="width:22px;height:22px;border-radius:50%;background:${color};border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)"></div>`,
    iconSize: [22, 22],
    iconAnchor: [11, 11],
  })
}

export default function SATripPlan() {
  const mapEl = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef([])
  const [activeDay, setActiveDay] = useState(null)
  const [mapReady, setMapReady] = useState(false)

  const { title, subtitle, startDate, endDate, days, note } = tripData
  const totalStops = days.reduce((n, d) => n + d.stops.length, 0)

  // 地圖初始化（Leaflet 動態載入，避免 SSR hydration 問題）
  useEffect(() => {
    if (typeof window === 'undefined' || mapRef.current) return
    const init = () => {
      if (!window.L) return
      const L = window.L
      const map = L.map(mapEl.current, { scrollWheelZoom: false })
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors', maxZoom: 18,
      }).addTo(map)

      const markers = []
      const bounds = []
      days.forEach((d) => {
        const dayPts = d.stops.map((s) => [s.lat, s.lng])
        dayPts.forEach((p) => bounds.push(p))
        if (dayPts.length > 1) {
          L.polyline(dayPts, { color: d.color, weight: 4, opacity: 0.7, dashArray: d.day === days.length ? '8,10' : null }).addTo(map)
        }
        d.stops.forEach((s) => {
          const m = L.marker([s.lat, s.lng], { icon: iconFor(d.color) }).addTo(map)
          m.bindPopup(`<b>${s.emoji} ${s.name}</b><br><span style="color:${d.color};font-weight:600">⏰ ${s.time}</span><br>${s.note || ''}`)
          markers.push({ m, day: d.day })
        })
      })
      markersRef.current = markers
      if (bounds.length) map.fitBounds(bounds, { padding: [40, 40] })
      mapRef.current = map
      setMapReady(true)
    }
    if (window.L) { init() }
    else {
      const s = document.createElement('script')
      s.src = 'https://unpkg.com/leaflet@1.9.4/dist/leaflet.js'
      s.onload = init
      document.head.appendChild(s)
    }
    return () => { if (mapRef.current) { mapRef.current.remove(); mapRef.current = null } }
  }, [])

  // 撳 day 卡片 → map 聚焦嗰日
  const focusDay = (day) => {
    setActiveDay(day.day)
    const ms = markersRef.current.filter((x) => x.day === day.day)
    if (ms.length && mapRef.current) {
      const g = window.L.featureGroup(ms.map((x) => x.m))
      mapRef.current.fitBounds(g.getBounds(), { padding: [60, 60], maxZoom: 13 })
    }
    document.getElementById(`day-${day.day}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <Head>
        <title>{title}</title>
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      </Head>
      <style>{`
        .sa-page { background:#eef1f5; min-height:100vh; font-family:-apple-system,BlinkMacSystemFont,'Segoe UI',Roboto,sans-serif; color:#1f2937; }
        .sa-hero { background:linear-gradient(135deg,#ff7e5f,#feb47b 60%,#ffd194); color:#fff; padding:28px 20px 22px; }
        .sa-hero h1 { margin:0; font-size:1.7rem; font-weight:800; letter-spacing:-.01em; }
        .sa-hero .sub { margin:4px 0 0; opacity:.95; font-size:1rem; }
        .sa-hero .meta { display:flex; gap:14px; margin-top:14px; flex-wrap:wrap; }
        .sa-hero .chip { background:rgba(255,255,255,.22); border-radius:20px; padding:5px 13px; font-size:.82rem; font-weight:600; backdrop-filter:blur(3px); }
        .sa-map { height:38vh; min-height:260px; z-index:1; }
        .sa-map .leaflet-container { height:100%; width:100%; }
        .sa-body { max-width:760px; margin:0 auto; padding:16px 14px 60px; }
        .sa-note { font-size:.8rem; color:#9ca3af; text-align:center; margin:0 0 12px; }
        .sa-legend { display:flex; gap:8px; flex-wrap:wrap; margin-bottom:14px; }
        .sa-legend .lg { border-radius:20px; padding:5px 12px; font-size:.8rem; font-weight:600; color:#fff; cursor:pointer; box-shadow:0 1px 3px rgba(0,0,0,.15); border:2px solid transparent; }
        .sa-legend .lg.on { border-color:#1f2937; }
        .sa-day { background:#fff; border-radius:14px; margin-bottom:14px; overflow:hidden; box-shadow:0 2px 10px rgba(0,0,0,.06); }
        .sa-day-head { display:flex; align-items:center; gap:12px; padding:14px 16px; cursor:pointer; }
        .sa-day-badge { width:42px; height:42px; border-radius:12px; color:#fff; display:flex; flex-direction:column; align-items:center; justify-content:center; font-weight:800; font-size:1rem; flex-shrink:0; }
        .sa-day-badge small { font-size:.62rem; font-weight:600; opacity:.9; }
        .sa-day-head .t { flex:1; }
        .sa-day-head .t b { display:block; font-size:1rem; }
        .sa-day-head .t span { font-size:.78rem; color:#6b7280; }
        .sa-day-head .arrow { color:#9ca3af; transition:transform .2s; }
        .sa-day.open .arrow { transform:rotate(180deg); }
        .sa-stops { border-top:1px solid #f1f5f9; }
        .sa-stop { display:flex; gap:12px; padding:12px 16px; border-bottom:1px solid #f8fafc; }
        .sa-stop:last-child { border-bottom:0; }
        .sa-stop .time { font-weight:700; font-size:.85rem; min-width:46px; font-variant-numeric:tabular-nums; }
        .sa-stop .dot { width:28px; height:28px; border-radius:50%; background:#f1f5f9; display:flex; align-items:center; justify-content:center; font-size:1rem; flex-shrink:0; }
        .sa-stop .info b { display:block; font-size:.92rem; }
        .sa-stop .info span { font-size:.82rem; color:#6b7280; }
        @media (max-width:600px){ .sa-hero h1{font-size:1.4rem} .sa-map{height:30vh;min-height:220px} }
      `}</style>
      <div className="sa-page">
        <div className="sa-hero">
          <h1>🗺️ {title}</h1>
          <div className="sub">{subtitle}</div>
          <div className="meta">
            <span className="chip">📅 {startDate} → {endDate}</span>
            <span className="chip">🗓️ {days.length} 日</span>
            <span className="chip">📍 {totalStops} 個點</span>
          </div>
        </div>

        <div className="sa-map" ref={mapEl} />

        <div className="sa-body">
          {note && <p className="sa-note">⚠️ {note}</p>}
          <div className="sa-legend">
            {days.map((d) => (
              <button key={d.day} className={`lg ${activeDay === d.day ? 'on' : ''}`} style={{ background: d.color }} onClick={() => focusDay(d)}>
                {d.emoji} Day {d.day}
              </button>
            ))}
          </div>
          {days.map((d) => (
            <div key={d.day} id={`day-${d.day}`} className={`sa-day ${activeDay === d.day ? 'open' : ''}`}>
              <div className="sa-day-head" onClick={() => setActiveDay(activeDay === d.day ? null : d.day)}>
                <div className="sa-day-badge" style={{ background: d.color }}>
                  {d.day}<small>DAY</small>
                </div>
                <div className="t">
                  <b>{d.emoji} {d.label}</b>
                  <span>{d.date}</span>
                </div>
                <span className="arrow">▼</span>
              </div>
              {(activeDay === d.day) && (
                <div className="sa-stops">
                  {d.stops.map((s, i) => (
                    <div key={i} className="sa-stop">
                      <span className="time" style={{ color: d.color }}>{s.time}</span>
                      <span className="dot">{s.emoji}</span>
                      <div className="info">
                        <b>{s.name}</b>
                        {s.note && <span>{s.note}</span>}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          ))}
        </div>
      </div>
    </>
  )
}
