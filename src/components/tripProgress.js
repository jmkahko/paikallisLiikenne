// Vuoron arvioitu eteneminen pysäkkien aikatauluajoista (ei GPS:ää).
// Käytetään TripMap-kartassa: mitkä pysäkit on jo ohitettu ja missä reitin
// välissä bussi tai raitiovaunu on juuri nyt. Lisäksi vuoronäkymän yhteiset
// aika-apurit.

// locale tulee tietokannasta valitun kielen mukaan (useLanguage().locale).
export function formatClock(ms, locale) {
  return new Date(ms).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit' })
}

// Nousu- ja jääpoispysäkin indeksit vuoron pysäkkilistalla (-1, jos ei valittu
// tai ei reitillä). Jääpoispysäkkiä haetaan vasta nousun jälkeen, jotta
// silmukkareitillä kahdesti esiintyvä pysäkki osuu oikeaan kohtaan.
export function findLegIndexes(stops, fromId, toId) {
  const fromIdx = fromId ? stops.findIndex((s) => s.gtfsId === fromId) : -1
  const toIdx = toId ? stops.findIndex((s, i) => i > fromIdx && s.gtfsId === toId) : -1
  return { fromIdx, toIdx }
}

// Aikataulurivin napautus jaettavaa matkaa valitessa (issue #45). Valitun
// pysäkin napautus poistaa valinnan. Muuten pysäkki on nousupysäkki, jos
// nousua ei ole valittu tai pysäkki on ennen sitä, ja jääpoispysäkki, jos se
// on nousun jälkeen. Palauttaa uudet tunnisteet {fromId, toId}.
export function selectLegStop(stops, idx, fromIdx, toIdx) {
  const id = stops[idx].gtfsId
  const fromId = fromIdx >= 0 ? stops[fromIdx].gtfsId : null
  const toId = toIdx >= 0 ? stops[toIdx].gtfsId : null
  if (idx === fromIdx) return { fromId: null, toId }
  if (idx === toIdx) return { fromId, toId: null }
  if (fromIdx < 0 || idx < fromIdx) return { fromId: id, toId: toIdx > idx ? toId : null }
  return { fromId, toId: id }
}

// Mitä aikataulurivin napautus tekee (sama sääntö kuin selectLegStop).
export function legStopAction(idx, fromIdx, toIdx) {
  if (idx === fromIdx || idx === toIdx) return 'unselect'
  return fromIdx < 0 || idx < fromIdx ? 'selectFrom' : 'selectTo'
}

// Lähin geometriapiste annettuun koordinaattiin (neliöetäisyys riittää).
export function nearestIndex(geometry, lat, lon) {
  let best = 0
  let bestD = Infinity
  for (let i = 0; i < geometry.length; i++) {
    const dLat = geometry[i][0] - lat
    const dLon = geometry[i][1] - lon
    const d = dLat * dLat + dLon * dLon
    if (d < bestD) {
      bestD = d
      best = i
    }
  }
  return best
}

/**
 * @param {Array} stops - [{gtfsId, lat, lon, departure(ms|null)}], reittijärjestyksessä
 * @param {Array<[number,number]>} geometry
 * @param {number} now - epoch-ms
 * @returns {{
 *   state: 'before'|'enroute'|'done',
 *   passedIds: Set<string>,
 *   vehicle: [number,number]|null,
 *   traveled: Array, current: Array, remaining: Array
 * }}
 */
export function computeTripProgress(stops, geometry, now = Date.now()) {
  const result = {
    state: 'before',
    passedIds: new Set(),
    vehicle: null,
    fromStop: null,
    traveled: [],
    current: [],
    remaining: geometry
  }
  if (geometry.length < 2 || stops.length === 0) return result

  const hasTimes = stops.some((s) => typeof s.departure === 'number')
  if (!hasTimes) return result // ei reaaliaikatietoa → näytetään koko reitti

  let passed = 0
  for (const s of stops) {
    if (typeof s.departure === 'number' && s.departure < now) {
      passed++
      result.passedIds.add(s.gtfsId)
    }
  }

  if (passed === 0) return result // ei vielä lähtenyt (bussi / raitiovaunu edellisellä vuorollaan)
  if (passed >= stops.length) {
    return { ...result, state: 'done', traveled: geometry, remaining: [] }
  }

  result.state = 'enroute'
  const last = stops[passed - 1]
  const next = stops[passed]

  const ia = nearestIndex(geometry, last.lat, last.lon)
  const ib = nearestIndex(geometry, next.lat, next.lon)
  const a = Math.min(ia, ib)
  const b = Math.max(ia, ib)
  result.traveled = geometry.slice(0, a + 1)
  result.current = geometry.slice(a, b + 1)
  result.remaining = geometry.slice(b)

  // Kuvake ei "liiku" pysäkkien välissä: sijoitetaan se nykyisen välin
  // keskelle ("tässä välissä menossa"), ei aikainterpolointia.
  const midIdx = Math.floor((a + b) / 2)
  result.vehicle = geometry[midIdx] || [(last.lat + next.lat) / 2, (last.lon + next.lon) / 2]
  result.fromStop = { name: last.name, departure: last.departure }
  return result
}
