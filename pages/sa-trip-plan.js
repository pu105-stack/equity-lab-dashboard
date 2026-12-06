import { useState, useEffect, useRef } from 'react'
import Head from 'next/head'
import Link from 'next/link'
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
const shortDate = (d) => { const [, m, day] = d.split('-').map(Number); return `${m}/${day}` }
const dayOfWeek = (d) => { const [y, m, day] = d.split('-').map(Number); return DOW[new Date(y, m - 1, day).getDay()] }

export default function SATripPlan() {
  const mapEl = useRef(null)
  const mapRef = useRef(null)
  const { title, subtitle, startDate, endDate, days } = tripData

  useEffect(() => {
    if (typeof window === 'undefined' || mapRef.current) return
    const init = () => {
      if (!window.L) return
      const L = window.L
      const map = L.map(mapEl.current, { scrollWheelZoom: false })
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
        attribution: '&copy; OpenStreetMap contributors', maxZoom: 18,
      }).addTo(map)

      const bounds = []
      days.forEach((d) => {
        bounds.push([d.lat, d.lng])
        L.marker([d.lat, d.lng], { icon: iconFor(d.color) }).addTo(map)
          .bindPopup(`<b>${d.emoji} ${d.label}</b><br>${shortDate(d.date)} ${dayOfWeek(d.date)}<br><a href="/sa-trip-plan/${d.date}">查看詳情 →</a>`)
      })
      for (let i = 0; i < days.length - 1; i++) {
        L.polyline([[days[i].lat, days[i].lng], [days[i + 1].lat, days[i + 1].lng]], {
          color: days[i].color, weight: 3, opacity: 0.55, dashArray: i === days.length - 2 ? '8,10' : null,
        }).addTo(map)
      }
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
          </div>
        </div>

        <div className="sa-map" ref={mapEl} />

        <div className="sa-body">
          <div className="sa-list-hd">每日行程</div>
          {days.map((d) => (
            <Link key={d.date} href={`/sa-trip-plan/${d.date}`} className="sa-day-row">
              <div className="sa-day-badge" style={{ background: d.color }}>
                <span className="d">{shortDate(d.date)}</span>
                <span className="w">{dayOfWeek(d.date)}</span>
              </div>
              <div className="t">
                <b>{d.emoji} {d.label}</b>
                <span>{d.city}</span>
              </div>
              <span className="arrow">›</span>
            </Link>
          ))}
        </div>
      </div>
    </>
  )
}
