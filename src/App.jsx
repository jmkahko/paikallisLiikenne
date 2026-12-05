import { useState } from 'react'
import StopSearch from './components/StopSearch.jsx'
import StopMap from './components/StopMap.jsx'
import StopCard from './components/StopCard.jsx'
import PrivacyBanner from './components/PrivacyBanner.jsx'
import About from './components/About.jsx'
import Alerts from './components/Alerts.jsx'
import TripModal from './components/TripModal.jsx'
import LanguageSwitch from './components/LanguageSwitch.jsx'
import ThemeSwitch from './components/ThemeSwitch.jsx'
import { parseTripLink, clearTripLink } from './components/tripLink.js'
import { useLocalStorage } from './hooks/useLocalStorage.js'
import { useAlerts } from './hooks/useAlerts.js'
import { useStopRoutes } from './hooks/useStopRoutes.js'
import { useLanguage, useText } from './i18n/texts.jsx'

const MAX_STOPS = 6
const STORAGE_KEY = 'paikallis.stops.v1'
const DEPARTURE_COUNT_KEY = 'paikallis.departureCount.v1'
const DEFAULT_DEPARTURE_COUNT = 5
const DEPARTURE_COUNT_OPTIONS = [1, 2, 3, 4, 5]

export default function App() {
  const t = useText()
  const { lang } = useLanguage()
  const [stops, setStops] = useLocalStorage(STORAGE_KEY, [])
  const [departureCount, setDepartureCount] = useLocalStorage(
    DEPARTURE_COUNT_KEY,
    DEFAULT_DEPARTURE_COUNT
  )
  const [aboutOpen, setAboutOpen] = useState(false)
  const [addMode, setAddMode] = useState('search') // 'search' | 'map'
  const [sharedTrip, setSharedTrip] = useState(() => parseTripLink())
  const { alerts, error: alertsError, loading: alertsLoading } = useAlerts(lang)
  const stopIds = stops.map((s) => s.gtfsId)
  const selectedStopIds = new Set(stopIds)
  const { routeNames: selectedRouteNames } = useStopRoutes(stopIds)

  function addStop(stop) {
    setStops((prev) => {
      if (prev.length >= MAX_STOPS) return prev
      if (prev.some((s) => s.gtfsId === stop.gtfsId)) return prev
      return [
        ...prev,
        {
          gtfsId: stop.gtfsId,
          name: stop.name,
          code: stop.code,
          vehicleMode: stop.vehicleMode
        }
      ]
    })
  }

  function removeStop(gtfsId) {
    setStops((prev) => prev.filter((s) => s.gtfsId !== gtfsId))
  }

  function moveStop(gtfsId, delta) {
    setStops((prev) => {
      const i = prev.findIndex((s) => s.gtfsId === gtfsId)
      if (i < 0) return prev
      const j = i + delta
      if (j < 0 || j >= prev.length) return prev
      const copy = [...prev]
      const [item] = copy.splice(i, 1)
      copy.splice(j, 0, item)
      return copy
    })
  }

  const isFull = stops.length >= MAX_STOPS

  return (
    <div className="app">
      <header className="app__header">
        <div className="app__header-content">
          <div>
            <h1>
              <span aria-hidden="true">🚋</span> {t('app.heading')}
            </h1>
            <p className="app__subtitle">{t('app.subtitle', [MAX_STOPS])}</p>
          </div>
          <div className="app__header-actions">
            <ThemeSwitch />
            <LanguageSwitch />
            <button
              className="app__about-btn"
              onClick={() => setAboutOpen(true)}
              aria-label={t('app.aboutButton')}
              title={t('app.aboutButton')}
            >
              ℹ️
            </button>
          </div>
        </div>
      </header>

      <section className="controls">
        <div className="controls__tabs" role="tablist" aria-label={t('app.addModeLabel')}>
          <button
            type="button"
            role="tab"
            aria-selected={addMode === 'search'}
            className={`controls__tab${addMode === 'search' ? ' controls__tab--active' : ''}`}
            onClick={() => setAddMode('search')}
          >
            <span aria-hidden="true">🔍</span> {t('app.tab.search')}
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={addMode === 'map'}
            className={`controls__tab${addMode === 'map' ? ' controls__tab--active' : ''}`}
            onClick={() => setAddMode('map')}
          >
            <span aria-hidden="true">🗺️</span> {t('app.tab.map')}
          </button>
        </div>

        {addMode === 'search' ? (
          <StopSearch
            onSelect={addStop}
            disabled={isFull}
            disabledReason={isFull ? t('app.stopsFull', [MAX_STOPS]) : null}
          />
        ) : (
          <StopMap
            onSelect={addStop}
            selectedStopIds={selectedStopIds}
            isFull={isFull}
            departureCount={departureCount}
          />
        )}

        <div className="controls__row">
          <p className="controls__count">
            {t('app.stopCount', [stops.length, MAX_STOPS])}
          </p>
          <div className="controls__departures">
            <label htmlFor="departure-count">{t('app.departureCount')}</label>
            <select
              id="departure-count"
              value={departureCount}
              onChange={(e) => setDepartureCount(Number(e.target.value))}
            >
              {DEPARTURE_COUNT_OPTIONS.map((n) => (
                <option key={n} value={n}>
                  {n}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      <Alerts
        alerts={alerts}
        loading={alertsLoading}
        error={alertsError}
        selectedStopIds={selectedStopIds}
        selectedRouteNames={selectedRouteNames}
      />

      {stops.length === 0 ? (
        <div className="empty-state">
          <p>{t('app.empty.title')}</p>
          <p>{t('app.empty.hint')}</p>
        </div>
      ) : (
        <div className="stop-grid">
          {stops.map((stop, idx) => (
            <StopCard
              key={stop.gtfsId}
              stop={stop}
              departureCount={departureCount}
              isFirst={idx === 0}
              isLast={idx === stops.length - 1}
              onRemove={() => removeStop(stop.gtfsId)}
              onMove={(delta) => moveStop(stop.gtfsId, delta)}
            />
          ))}
        </div>
      )}

      <PrivacyBanner />
      <About isOpen={aboutOpen} onClose={() => setAboutOpen(false)} />
      {sharedTrip && (
        <TripModal
          {...sharedTrip}
          onClose={() => {
            clearTripLink()
            setSharedTrip(null)
          }}
        />
      )}

      <footer className="app__footer">
        <p>
          {t('app.footer', [
            <a href="https://digitransit.fi/" target="_blank" rel="noreferrer">
              Digitransit
            </a>,
            new Date().getFullYear(),
            <a href="https://www.nysse.fi/" target="_blank" rel="noreferrer">
              Nysse (Tampere)
            </a>,
            <a
              href="https://creativecommons.org/licenses/by/4.0/"
              target="_blank"
              rel="noreferrer"
            >
              CC BY 4.0
            </a>
          ])}
        </p>
      </footer>
    </div>
  )
}
