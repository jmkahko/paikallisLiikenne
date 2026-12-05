import { useEffect, useState } from 'react'
import { formatClock } from './tripProgress.js'
import { useLanguage, useText } from '../i18n/texts.jsx'

// Pysäkin lähtörivit: linja, määränpää, "min"-laskuri ja kellonaika.
// Käytössä pysäkkikortilla (StopCard) ja kartan pysäkki-ikkunassa (StopMap).
// Rivi, jolla on vuoron tunniste, avaa vuoronäkymän (onSelectTrip).

function formatRelative(date, now, t) {
  const diffMs = date.getTime() - now.getTime()
  const minutes = Math.round(diffMs / 60000)
  if (minutes <= 0) return t('stopCard.now')
  if (minutes < 60) return t('stopCard.minutes', [minutes])
  const h = Math.floor(minutes / 60)
  const m = minutes % 60
  return m === 0 ? t('stopCard.hours', [h]) : t('stopCard.hoursMinutes', [h, m])
}

export default function DepartureList({ departures, onSelectTrip, className = '' }) {
  const t = useText()
  const { locale } = useLanguage()
  const [now, setNow] = useState(() => new Date())

  // Päivitä "min"-laskuri sekunnin välein, jotta luvut juoksevat sujuvasti.
  useEffect(() => {
    const id = setInterval(() => setNow(new Date()), 1000)
    return () => clearInterval(id)
  }, [])

  return (
    <ul className={`departures ${className}`.trim()}>
      {departures.map((d, i) => {
        const headsign = d.headsign || d.routeLongName
        const inner = (
          <>
            <span className={`route-badge route-${d.mode.toLowerCase()}`}>
              {d.routeShortName || '?'}
            </span>
            <span className="departure__headsign">{headsign}</span>
            <span className="departure__times">
              <span className="departure__rel">{formatRelative(d.time, now, t)}</span>
              <span className="departure__clock">
                {formatClock(d.time.getTime(), locale)}
                {d.realtime && <span className="rt-dot" title={t('common.realtime')} />}
              </span>
            </span>
          </>
        )
        return (
          <li key={`${d.tripId}-${i}`} className="departure-row">
            {d.tripId && onSelectTrip ? (
              <button
                type="button"
                className="departure departure--clickable"
                onClick={() =>
                  onSelectTrip({
                    tripId: d.tripId,
                    date: d.serviceDate,
                    routeShortName: d.routeShortName,
                    headsign,
                    mode: d.mode
                  })
                }
                title={t('stopCard.showTrip')}
              >
                {inner}
              </button>
            ) : (
              <div className="departure">{inner}</div>
            )}
          </li>
        )
      })}
    </ul>
  )
}
