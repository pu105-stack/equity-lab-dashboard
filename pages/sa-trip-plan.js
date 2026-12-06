import { useState, useEffect, useRef } from 'react'
import Head from 'next/head'
import tripData from '../data/sa-trip-plan.json'

function iconFor(color) {
  if (typeof window === 'undefined' || !window.L) return null
  return window.L.divIcon({
    className: '',
    html: `<div style="width:20px;height:20px;border-radius:50%;background:${color};border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.4)"></div>`,
    iconSize: [20, 20],
    iconAnchor: [10, 10],
  })
}

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const shortDate = (d) => {
  const [, m, day] = d.split('-').map(Number)
  return `${m}/${day}`
}
const dayOfWeek = (d) => {
  const [y, m, day] = d.split('-').map(Number)
  return DOW[new Date(y, m - 1, day).getDay()]
}

export default function SATripPlan() {
  const mapEl = useRef(null)
  const mapRef = useRef(null)
  const markersRef = useRef([])
  const [activeDay, setActiveDay] = useState(null)

  const { title, subtitle, startDate, endDate, days, note } = tripData
  const totalStops = days.reduce((n, d) => n + d.stops.length, 0)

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
        bounds.push([d.lat, d.lng])
        const m = L.marker([d.lat, d.lng], { icon: iconFor(d.color) }).addTo(map)
        m.bindPopup(`<b>${d.emoji} Day ${d.day} · ${d.city}</b><br>${d.date}<br>${d.label}`)
        markers.push({ m, day: d.day })
      })
      // 路線：連接連續日子
      for (let i = 0; i < days.length - 1; i++) {
        L.polyline([[days[i].lat, days[i].lng], [days[i + 1].lat, days[i + 1].lng]], {
          color: days[i].color, weight: 3, opacity: 0.55, dashArray: i === days.length - 2 ? '8,10' : null,
        }).addTo(map)
      }
      markersRef.current = markers
      if (bounds.length) map.fitBounds(bounds, { padding: [30, 30] })
      mapRef.current = map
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

  const focusDay = (day) => {
    setActiveDay(day.day)
    const ms = markersRef.current.filter((x) => x.day === day.day)
    if (ms.length && mapRef.current) {
      const g = window.L.featureGroup(ms.map((x) => x.m))
      mapRef.current.fitBounds(g.getBounds(), { padding: [80, 80], maxZoom: 12 })
    }
    document.getElementById(`day-${day.day}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' })
  }

  return (
    <>
      <Head>
        <title>{title}</title>
        <link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css" />
      </Head>
      <div className="sa-page">
        <div className="sa-hero">
          <h1>🗺️ {title}</h1>
          <div className="sub">{subtitle}</div>
          <div className="meta">
            <span className="chip">📅 {startDate} → {endDate}</span>
            <span className="chip">🗓️ {days.length} 日</span>
            <span className="chip">📍 {totalStops} 個活動</span>
          </div>
        </div>

        <div className="sa-map" ref={mapEl} />

        <div className="sa-body">
          {note && <p className="sa-note">⚠️ {note}</p>}
          <div className="sa-legend">
            {days.map((d) => (
              <button key={d.day} className={`lg ${activeDay === d.day ? 'on' : ''}`} style={{ background: d.color }} onClick={() => focusDay(d)}>
                {d.emoji} {shortDate(d.date)}
              </button>
            ))}
          </div>
          {days.map((d) => (
            <div key={d.day} id={`day-${d.day}`} className={`sa-day ${activeDay === d.day ? 'open' : ''}`}>
              <div className="sa-day-head" onClick={() => setActiveDay(activeDay === d.day ? null : d.day)}>
                <div className="sa-day-badge" style={{ background: d.color }}>
                  <span className="d">{shortDate(d.date)}</span>
                  <span className="w">{dayOfWeek(d.date)}</span>
                </div>
                <div className="t">
                  <b>{d.emoji} {d.label}</b>
                  <span>{d.city}</span>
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
