import { useState } from 'react'
import { useDepartures } from '../hooks/useDepartures.js'
import TripModal from './TripModal.jsx'
import DepartureList from './DepartureList.jsx'
import { formatClock } from './tripProgress.js'
import { useLanguage, useText } from '../i18n/texts.jsx'

// Kulkumuodot, joille on teksti tietokannassa (common.mode.*).
const MODES = ['bus', 'tram', 'rail', 'ferry', 'subway']

export default function StopCard({ stop, departureCount = 5, onRemove, onMove, isFirst, isLast }) {
  const t = useText()
  const { locale } = useLanguage()
  const { data, error, loading, lastUpdated, refresh } = useDepartures(
    stop.gtfsId,
    30_000,
    departureCount
  )
  const [activeTrip, setActiveTrip] = useState(null)

  const departures = data?.departures ?? []
  const mode = (data?.stop?.vehicleMode || stop.vehicleMode || 'BUS').toUpperCase()
  const modeKey = mode.toLowerCase()

  return (
    <>
    <article className={`stop-card stop-card--${mode.toLowerCase()}`}>
      <header className="stop-card__header">
        <div className="stop-card__title">
          <span className={`mode-dot mode-${mode.toLowerCase()}`} aria-hidden="true" />
          <div>
            <h2 className="stop-card__name">{stop.name}</h2>
            <p className="stop-card__meta">
              {stop.code && <span>#{stop.code}</span>}
              <span>{MODES.includes(modeKey) ? t(`common.mode.${modeKey}`) : mode}</span>
            </p>
          </div>
        </div>
        <div className="stop-card__actions">
          <button
            type="button"
            className="icon-btn"
            onClick={() => onMove(-1)}
            disabled={isFirst}
            title={t('stopCard.moveUp')}
            aria-label={t('stopCard.moveUp')}
          >
            ↑
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={() => onMove(1)}
            disabled={isLast}
            title={t('stopCard.moveDown')}
            aria-label={t('stopCard.moveDown')}
          >
            ↓
          </button>
          <button
            type="button"
            className="icon-btn"
            onClick={refresh}
            title={t('stopCard.refresh')}
            aria-label={t('stopCard.refresh')}
          >
            ↻
          </button>
          <button
            type="button"
            className="icon-btn icon-btn--danger"
            onClick={onRemove}
            title={t('stopCard.remove')}
            aria-label={t('stopCard.remove')}
          >
            ✕
          </button>
        </div>
      </header>

      <div className="stop-card__body">
        {error && (
          <p className="stop-card__error">
            {t('common.error', [error.message || String(error)])}
          </p>
        )}
        {!error && departures.length === 0 && !loading && (
          <p className="stop-card__empty">{t('stopCard.empty')}</p>
        )}
        {departures.length > 0 && (
          <DepartureList departures={departures} onSelectTrip={setActiveTrip} />
        )}
      </div>

      <footer className="stop-card__footer">
        {loading && <span className="stop-card__loading">{t('stopCard.updating')}</span>}
        {!loading && lastUpdated && (
          <span className="stop-card__updated">
            {t('stopCard.updated', [formatClock(lastUpdated.getTime(), locale)])}
          </span>
        )}
      </footer>
    </article>
    {activeTrip && (
      <TripModal
        tripId={activeTrip.tripId}
        date={activeTrip.date}
        fromId={stop.gtfsId}
        routeShortName={activeTrip.routeShortName}
        headsign={activeTrip.headsign}
        mode={activeTrip.mode}
        onClose={() => setActiveTrip(null)}
      />
    )}
    </>
  )
}
