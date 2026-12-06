import { useState } from 'react'
import { useTrip } from '../hooks/useTrip.js'
import TripMap from './TripMap.jsx'
import TripTimetable from './TripTimetable.jsx'
import TripShare from './TripShare.jsx'
import { modeClass } from './mapShared.js'
import { computeTripProgress, findLegIndexes, formatClock, selectLegStop } from './tripProgress.js'
import { buildTripLink, tripShareText } from './tripLink.js'
import { useLanguage, useText } from '../i18n/texts.jsx'

const NO_LEG = { fromIdx: -1, toIdx: -1 }

/**
 * Yksittäisen vuoron näkymä (issuet #9, #24 ja #45): yhteenveto (lähtö /
 * perillä), välilehdet "Kartta" ja "Aikataulu" sekä matkan jakaminen.
 * Avataan pysäkkikortin tai kartan aikataulurivistä (stopId = pysäkki, jolta
 * avattiin) tai jaetusta linkistä (fromId / toId = jaettu matka). Linjan nimi,
 * määränpää ja kulkumuoto (bussi / raitiovaunu) otetaan haetusta vuorosta;
 * propsit näkyvät vain latauksen ajan.
 *
 * Kaksi tilaa (issue #45): selailussa näkyy vuoron koko aikataulu, ja pysäkki,
 * jolta vuoro avattiin, on vain korostettu. "Jaa matka" -painikkeesta (tai
 * jaetusta linkistä, jossa pysäkit ovat) valitaan nousu- ja jääpoispysäkki,
 * jotka tulevat mukaan jaettavaan linkkiin.
 *
 * @param {{tripId, date, stopId, fromId, toId, routeShortName, headsign, mode, onClose}} props
 */
export default function TripModal({
  tripId,
  date,
  stopId = null,
  fromId: initialFromId = null,
  toId: initialToId = null,
  routeShortName,
  headsign,
  mode,
  onClose
}) {
  const t = useText()
  const { locale } = useLanguage()
  const { data, error, loaded } = useTrip(tripId, date)
  const [sharing, setSharing] = useState(Boolean(initialFromId || initialToId))
  const [leg, setLeg] = useState({ fromId: initialFromId, toId: initialToId })
  const [tab, setTab] = useState('map') // 'map' | 'timetable'

  const now = Date.now()
  const stops = data?.stops || []
  const geometry = data?.geometry || []
  const progress = computeTripProgress(stops, geometry, now)
  const { fromIdx, toIdx } = sharing ? findLegIndexes(stops, leg.fromId, leg.toId) : NO_LEG
  const stopIdx = !sharing && stopId ? stops.findIndex((s) => s.gtfsId === stopId) : -1
  const departIdx = sharing ? fromIdx : stopIdx
  const departStop = departIdx >= 0 ? stops[departIdx] : null
  const endStop = toIdx >= 0 ? stops[toIdx] : stops[stops.length - 1] || null

  const route = data?.routeShortName || routeShortName || '?'
  const title = data?.headsign || headsign || t('trip.defaultTitle')
  const tripMode = data?.mode || mode
  const cls = modeClass(tripMode)

  const link = buildTripLink({
    tripId,
    date,
    fromId: fromIdx >= 0 ? leg.fromId : null,
    toId: toIdx >= 0 ? leg.toId : null
  })
  const shareText = tripShareText({
    routeShortName: route,
    headsign: title,
    mode: tripMode,
    from: fromIdx >= 0 ? stops[fromIdx] : null,
    to: toIdx >= 0 ? endStop : null,
    t,
    locale
  })

  // Jakaminen alkaa pysäkiltä, jolta vuoro avattiin; jääpoispysäkki
  // valitaan Aikataulu-välilehdeltä.
  function startSharing() {
    setLeg({ fromId: stopId, toId: null })
    setSharing(true)
    setTab('timetable')
  }

  function stopSharing() {
    setLeg({ fromId: null, toId: null })
    setSharing(false)
  }

  return (
    <div className="modal-overlay" onClick={onClose}>
      <div className="modal modal--map" onClick={(e) => e.stopPropagation()}>
        <div className="modal__header">
          <h2 className="trip-map__title">
            <span className={`route-badge route-${cls}`}>{route}</span>
            <span className="trip-map__headsign">{title}</span>
          </h2>
          <button className="modal__close" onClick={onClose} aria-label={t('common.close')}>
            ✕
          </button>
        </div>
        <div className="modal__content modal__content--map">
          {!loaded && <p className="trip-map__msg">{t('trip.loading')}</p>}
          {loaded && !data && (
            <p className="trip-map__msg">
              {error
                ? t('trip.loadError', [error.message || String(error)])
                : t('trip.notFound')}
            </p>
          )}
          {data && (
            <>
              <div className="trip-summary">
                <div className="trip-summary__times">
                  {departStop?.departure && (
                    <span>
                      {t('trip.summary.departure', [
                        <strong>{departStop.name}</strong>,
                        formatClock(departStop.departure, locale)
                      ])}
                    </span>
                  )}
                  {endStop?.arrival && (
                    <span>
                      {t(toIdx >= 0 ? 'trip.summary.arrival' : 'trip.summary.terminus', [
                        <strong>{endStop.name}</strong>,
                        formatClock(endStop.arrival, locale)
                      ])}
                    </span>
                  )}
                </div>
                <TripShare
                  active={sharing}
                  onStart={startSharing}
                  onStop={stopSharing}
                  url={link}
                  text={shareText}
                />
              </div>
              <div className="controls__tabs trip-modal__tabs" role="tablist" aria-label={t('trip.tabsLabel')}>
                {[
                  ['map', '🗺️', t('trip.tab.map')],
                  ['timetable', '🕒', t('trip.tab.timetable')]
                ].map(([id, icon, label]) => (
                  <button
                    key={id}
                    type="button"
                    role="tab"
                    aria-selected={tab === id}
                    className={`controls__tab${tab === id ? ' controls__tab--active' : ''}`}
                    onClick={() => setTab(id)}
                  >
                    <span aria-hidden="true">{icon}</span> {label}
                  </button>
                ))}
              </div>
              {tab === 'map' ? (
                <TripMap
                  geometry={geometry}
                  stops={stops}
                  progress={progress}
                  mode={tripMode}
                  fromIdx={fromIdx}
                  toIdx={toIdx}
                  stopIdx={stopIdx}
                />
              ) : (
                <TripTimetable
                  stops={stops}
                  now={now}
                  sharing={sharing}
                  fromIdx={fromIdx}
                  toIdx={toIdx}
                  stopIdx={stopIdx}
                  onSelect={(idx) => setLeg(selectLegStop(stops, idx, fromIdx, toIdx))}
                />
              )}
            </>
          )}
        </div>
      </div>
    </div>
  )
}
