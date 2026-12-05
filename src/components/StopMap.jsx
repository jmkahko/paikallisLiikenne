import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { MapContainer, TileLayer, Marker, Popup, useMapEvents } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import { getStopsByBbox } from '../api/digitransit.js'
import { useDepartures } from '../hooks/useDepartures.js'
import DepartureList from './DepartureList.jsx'
import TripModal from './TripModal.jsx'
import { OSM_TILE_URL, osmAttribution, ICONS, modeClass } from './mapShared.js'
import { useText } from '../i18n/texts.jsx'

// Tampereen keskusta (Keskustori). Kartta avautuu tähän.
const TAMPERE_CENTER = [61.4978, 23.761]
const DEFAULT_ZOOM = 14
// Alle tämän zoomin pysäkkejä ei haeta — alue olisi liian iso (liikaa
// tuloksia + OSM-laattojen reilu käyttö). Käyttäjälle näytetään vihje.
const MIN_FETCH_ZOOM = 13
const FETCH_DEBOUNCE_MS = 400
// Pysäkki-ikkunan leveys (px): lähtörivit mahtuvat myös puhelimen kartalle.
const POPUP_WIDTH = 270

// Avoimen pysäkki-ikkunan lähdöt: virhe, lataus, tyhjä tai lista.
function PopupDepartures({ data, error, onSelectTrip }) {
  const t = useText()
  return (
    <>
      {error && (
        <p className="stop-popup__status stop-popup__status--error">
          {t('common.error', [error.message || String(error)])}
        </p>
      )}
      {!data && !error && <p className="stop-popup__status">{t('stopMap.loading')}</p>}
      {data?.departures.length === 0 && (
        <p className="stop-popup__status">{t('stopMap.empty')}</p>
      )}
      {data?.departures.length > 0 && (
        <DepartureList
          className="stop-popup__departures"
          departures={data.departures}
          onSelectTrip={onSelectTrip}
        />
      )}
    </>
  )
}

// Yksi pysäkkimarkkeri ikkunoineen. Lähdöt renderöidään vain avoimeen
// ikkunaan: react-leaflet jättää suljetun ikkunan sisällön elämään.
function StopMarker({ stop, isOpen, data, error, added, isFull, onOpenChange, onAdd, onSelectTrip }) {
  const t = useText()
  const eventHandlers = useMemo(
    () => ({
      popupopen: () => onOpenChange(stop.gtfsId, true),
      popupclose: () => onOpenChange(stop.gtfsId, false)
    }),
    [stop.gtfsId, onOpenChange]
  )

  return (
    <Marker
      position={[stop.lat, stop.lon]}
      icon={ICONS[modeClass(stop.vehicleMode)]}
      eventHandlers={eventHandlers}
    >
      <Popup minWidth={POPUP_WIDTH} maxWidth={POPUP_WIDTH}>
        <div className="stop-popup">
          <strong className="stop-popup__name">{stop.name}</strong>
          {stop.code && <span className="stop-popup__code">#{stop.code}</span>}
          {isOpen && (
            <PopupDepartures
              data={data}
              error={error}
              onSelectTrip={(trip) => onSelectTrip({ ...trip, fromId: stop.gtfsId })}
            />
          )}
          <button
            type="button"
            className="stop-popup__add"
            disabled={added || isFull}
            onClick={() => onAdd(stop)}
          >
            {t(added ? 'stopMap.added' : isFull ? 'stopMap.full' : 'stopMap.add')}
          </button>
        </div>
      </Popup>
    </Marker>
  )
}

// Karttatason sisäkomponentti: kuuntelee kartan liikkeitä ja hakee pysäkit
// näkyvälle alueelle. Pitää oltava MapContainerin sisällä (käyttää karttaa).
// Avoimen pysäkki-ikkunan lähdöt haetaan täällä yhdellä hookilla, jotta
// ikkunan sisältö muuttuu propsina ja react-leaflet asemoi ikkunan uudelleen.
function StopsLayer({ onSelect, selectedStopIds, isFull, departureCount, onSelectTrip, onTooFarChange }) {
  const [stops, setStops] = useState([])
  const [openStopId, setOpenStopId] = useState(null)
  const timerRef = useRef(null)

  // Lähtöjä haetaan vain kartalla olevalle pysäkille (markkeri voi poistua
  // ikkunan ollessa auki, kun aluetta vaihdetaan).
  const activeStopId = stops.some((s) => s.gtfsId === openStopId) ? openStopId : null
  const { data, error } = useDepartures(activeStopId, 30_000, departureCount)
  // Hook voi hetken pitää edellisen pysäkin tietoja → näytä vain avoimen.
  const openData = data?.stop?.gtfsId === activeStopId ? data : null

  const handleOpenChange = useCallback((stopId, open) => {
    setOpenStopId((prev) => (open ? stopId : prev === stopId ? null : prev))
  }, [])

  const load = useCallback(
    (map) => {
      if (map.getZoom() < MIN_FETCH_ZOOM) {
        setStops([])
        onTooFarChange(true)
        return
      }
      onTooFarChange(false)
      const b = map.getBounds()
      getStopsByBbox({
        minLat: b.getSouth(),
        minLon: b.getWest(),
        maxLat: b.getNorth(),
        maxLon: b.getEast()
      })
        .then(setStops)
        .catch(() => setStops([]))
    },
    [onTooFarChange]
  )

  const map = useMapEvents({
    moveend: () => schedule(),
    zoomend: () => schedule()
  })

  function schedule() {
    clearTimeout(timerRef.current)
    timerRef.current = setTimeout(() => load(map), FETCH_DEBOUNCE_MS)
  }

  useEffect(() => {
    load(map)
    return () => clearTimeout(timerRef.current)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  function handleAdd(stop) {
    onSelect(stop)
    map.closePopup()
  }

  return stops.map((s) => {
    const isOpen = s.gtfsId === activeStopId
    return (
      <StopMarker
        key={s.gtfsId}
        stop={s}
        isOpen={isOpen}
        data={isOpen ? openData : null}
        error={isOpen ? error : null}
        added={selectedStopIds.has(s.gtfsId)}
        isFull={isFull}
        onOpenChange={handleOpenChange}
        onAdd={handleAdd}
        onSelectTrip={onSelectTrip}
      />
    )
  })
}

export default function StopMap({ onSelect, selectedStopIds, isFull, departureCount }) {
  const t = useText()
  const [tooFar, setTooFar] = useState(false)
  // Vuoronäkymä avataan kartan ulkopuolelle: Leafletin paneelien sisällä
  // position: fixed ei asettuisi ruudun päälle.
  const [activeTrip, setActiveTrip] = useState(null)
  const attribution = osmAttribution(t('common.osmContributors'))

  return (
    <div className="stop-map-panel">
      {tooFar && (
        <p className="stop-map__hint">{t('stopMap.zoomHint')}</p>
      )}
      <MapContainer
        center={TAMPERE_CENTER}
        zoom={DEFAULT_ZOOM}
        className="stop-map"
        scrollWheelZoom
      >
        {/* key: attribuutio päivittyy vain luomalla taso uudelleen (kielen vaihto) */}
        <TileLayer key={attribution} attribution={attribution} url={OSM_TILE_URL} />
        <StopsLayer
          onSelect={onSelect}
          selectedStopIds={selectedStopIds}
          isFull={isFull}
          departureCount={departureCount}
          onSelectTrip={setActiveTrip}
          onTooFarChange={setTooFar}
        />
      </MapContainer>
      {activeTrip && <TripModal {...activeTrip} onClose={() => setActiveTrip(null)} />}
    </div>
  )
}
