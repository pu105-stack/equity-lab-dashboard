import Head from 'next/head'
import Link from 'next/link'
import tripData from '../data/sa-trip-plan.json'

const DOW = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const shortDate = (d) => { const [, m, day] = d.split('-').map(Number); return `${m}/${day}` }
const dayOfWeek = (d) => { const [y, m, day] = d.split('-').map(Number); return DOW[new Date(y, m - 1, day).getDay()] }

const HERO = 'https://upload.wikimedia.org/wikipedia/commons/thumb/0/09/Cuernos_del_Paine%2C_Parque_Nacional_Torres_del_Paine%2C_Chile5.jpg/1280px-Cuernos_del_Paine%2C_Parque_Nacional_Torres_del_Paine%2C_Chile5.jpg'

const WETU_URL = 'https://wetu.com/ItineraryOutputs/Discovery/665b4065-baae-4416-a88c-ad809c724f34'

const ESSENTIALS = {
  currency: [
    { c: '🇧🇷 巴西', v: '雷亞爾 (BRL)' },
    { c: '🇦🇷 阿根廷', v: '披索 (ARS)' },
    { c: '🇨🇱 智利', v: '披索 (CLP)' },
  ],
  currencyTip: '智利用美金 (USD) 換匯率通常比用阿根廷披索好。',
  packing: [
    '🧥 保暖防水外套（冰川 + 出海 2-5°C）',
    '🩴 涼鞋 + 防水袋（伊瓜蘇衝瀑布必定濕透）',
    '🥾 行山鞋 + 冰爪（冰川冰上徒步）',
    '🧤 冷帽 + 手套（比格爾海峽海風）',
    '💵 美金現金（換匯 + 莊園門票）',
    '🕶️ 太陽眼鏡 + 防曬',
    '🪪 護照（隨身帶，去碼頭吸紀念印）',
  ],
  emergency: [
    { l: '🆘 緊急電話', v: '911（阿根廷／智利）· 190（巴西）' },
    { l: '🚕 伊瓜蘇接送 WhatsApp', v: '+55 45 99139 8008' },
    { l: '📧 Iguazu Falls Travel', v: 'info@iguazufalls.travel' },
  ],
}

export default function SATripPlan() {
  const { title, subtitle, startDate, endDate, days } = tripData

  // 收集全行程待辦 (⏳)
  const pendingItems = []
  days.forEach((d) => {
    (d.toDo.match(/⏳[^\n]*/g) || []).forEach((t) => {
      pendingItems.push({ date: d.date, text: t.trim() })
    })
  })

  return (
    <>
      <Head>
        <title>{title}</title>
      </Head>
      <div className="sa-page">
        <div className="sa-hero" style={{ backgroundImage: `linear-gradient(rgba(0,0,0,.42), rgba(0,0,0,.3)), url('${HERO}')`, backgroundSize: 'cover', backgroundPosition: 'center' }}>
          <h1>🗺️ {title}</h1>
          <div className="sub">{subtitle}</div>
          <div className="meta">
            <span className="chip">📅 {startDate} → {endDate}</span>
            <span className="chip">🗓️ {days.length} 日</span>
          </div>
        </div>

        <div className="sa-body">
          <a href="/South-America-2026.pdf" download="South-America-2026.pdf" className="sa-wetu-btn sa-download-btn">⬇️ 下載完整行程 PDF（26 頁）</a>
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

          {/* ===== Trip Essentials ===== */}
          <div className="sa-list-hd" style={{ marginTop: 24 }}>旅行必備</div>

          <div className="sa-sec">
            <div className="sa-sec-title">💱 貨幣</div>
            <div className="sa-cur">
              {ESSENTIALS.currency.map((c) => (
                <span key={c.c} className="sa-cur-item"><b>{c.c}</b> {c.v}</span>
              ))}
            </div>
            <div className="sa-sec-body" style={{ color: '#6b7280' }}>{ESSENTIALS.currencyTip}</div>
          </div>

          <div className="sa-sec">
            <div className="sa-sec-title">🎒 打包清單</div>
            <div className="sa-sec-body">
              {ESSENTIALS.packing.map((p, i) => <div key={i}>• {p}</div>)}
            </div>
          </div>

          <div className="sa-sec">
            <div className="sa-sec-title">🆘 緊急聯絡</div>
            <div className="sa-sec-body">
              {ESSENTIALS.emergency.map((e, i) => (
                <div key={i}><b>{e.l}</b>：{e.v}</div>
              ))}
            </div>
          </div>

          {pendingItems.length > 0 && (
            <div className="sa-sec sa-sec-warn">
              <div className="sa-sec-title">⏳ 待辦清單（{pendingItems.length}）</div>
              <div className="sa-sec-body">
                {pendingItems.map((p, i) => (
                  <div key={i}>• <b>{shortDate(p.date)}</b>：{p.text.replace(/^⏳\s*/, '')}</div>
                ))}
              </div>
            </div>
          )}

          {/* ===== Special：官方行程 (Wetu) ===== */}
          <div className="sa-list-hd" style={{ marginTop: 24 }}>Special</div>
          <div className="sa-sec">
            <div className="sa-sec-title">🏔️ W Trek Official Itinerary Page</div>
            <div className="sa-wetu-bar">
              <a href={WETU_URL} target="_blank" rel="noopener noreferrer" className="sa-wetu-btn">開啟官方行程 ↗</a>
            </div>
          </div>
        </div>
      </div>
    </>
  )
}
