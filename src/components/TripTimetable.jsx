import { formatClock, legStopAction } from './tripProgress.js'
import { useLanguage, useText } from '../i18n/texts.jsx'

// Poikkeama aikataulusta minuutteina ("+2 min" / "−1 min"), null jos ajallaan.
function delayText(actual, scheduled) {
  if (actual == null || scheduled == null) return null
  const min = Math.round((actual - scheduled) / 60000)
  if (min === 0) return null
  return min > 0 ? `+${min} min` : `−${-min} min`
}

const ACTION_TITLE = {
  selectFrom: 'trip.timetable.selectFrom',
  selectTo: 'trip.timetable.selectTo',
  unselect: 'trip.timetable.unselect'
}

/**
 * Vuoron pysäkit aikoineen (issuet #24 ja #45). Selaillessa pysäkki, jolta
 * vuoro avattiin (stopIdx), on korostettu. Matkaa jaettaessa (sharing)
 * pysäkkiä napauttamalla valitaan nousu- ja jääpoispysäkki, jotka tulevat
 * mukaan jaettavaan linkkiin. Nousupysäkiltä näytetään lähtöaika, muilta
 * saapumisaika.
 */
export default function TripTimetable({ stops, now, sharing, fromIdx, toIdx, stopIdx, onSelect }) {
  const t = useText()
  const { locale } = useLanguage()
  return (
    <div className="trip-timetable">
      {sharing && <p className="trip-timetable__hint">{t('trip.timetable.hint')}</p>}
      <ol className="trip-timetable__list">
        {stops.map((s, idx) => {
          const isFrom = idx === fromIdx
          const isTo = idx === toIdx
          const time = isFrom ? s.departure : s.arrival ?? s.departure
          const sched = isFrom ? s.scheduledDeparture : s.scheduledArrival ?? s.scheduledDeparture
          const delay = s.realtime ? delayText(time, sched) : null
          const passed = typeof s.departure === 'number' && s.departure < now
          const cls = [
            'trip-stop',
            passed && 'trip-stop--passed',
            (isFrom || isTo || idx === stopIdx) && 'trip-stop--marked'
          ]
            .filter(Boolean)
            .join(' ')
          const content = (
            <>
              <span className="trip-stop__time">
                {time ? formatClock(time, locale) : '–'}
                {s.realtime && <span className="rt-dot" title={t('common.realtime')} />}
              </span>
              <span className="trip-stop__name">
                {s.name}
                {s.code && <span className="trip-stop__code">#{s.code}</span>}
              </span>
              {delay && <span className="trip-stop__delay">{delay}</span>}
              {isFrom && <span className="trip-stop__role">{t('trip.timetable.boarding')}</span>}
              {isTo && <span className="trip-stop__role">{t('trip.timetable.alighting')}</span>}
            </>
          )
          return (
            <li
              key={`${s.gtfsId}-${idx}`}
              className={cls}
              aria-current={idx === stopIdx ? 'location' : undefined}
            >
              {sharing ? (
                <button
                  type="button"
                  className="trip-stop__row"
                  aria-pressed={isFrom || isTo}
                  onClick={() => onSelect(idx)}
                  title={t(ACTION_TITLE[legStopAction(idx, fromIdx, toIdx)])}
                >
                  {content}
                </button>
              ) : (
                <div className="trip-stop__row">{content}</div>
              )}
            </li>
          )
        })}
      </ol>
    </div>
  )
}
