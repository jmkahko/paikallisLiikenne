import { useEffect, useRef, useState, useCallback } from 'react'
import { getStopDepartures } from '../api/digitransit.js'

/**
 * Hakee annetun pysäkin lähdöt ja päivittää annetulla intervallilla.
 * Polling pysäytetään automaattisesti kun välilehti ei ole näkyvissä
 * (Page Visibility API) ja jatketaan kun välilehti palaa näkyviin.
 * Tyhjällä stopId:llä ei haeta eikä pollata (esim. kartan pysäkki-ikkuna kiinni).
 * Jos pysäkki vaihtuu kesken haun, vain uusimman pyynnön tulos jää voimaan.
 *
 * @param {string|null} stopId
 * @param {number} intervalMs
 * @param {number} numberOfDepartures
 */
export function useDepartures(stopId, intervalMs = 30_000, numberOfDepartures = 5) {
  const [data, setData] = useState(null)
  const [error, setError] = useState(null)
  const [loading, setLoading] = useState(false)
  const [lastUpdated, setLastUpdated] = useState(null)
  const timerRef = useRef(null)
  const cancelledRef = useRef(false)
  const requestRef = useRef(0)
  const prevStopIdRef = useRef(stopId)

  const fetchNow = useCallback(async () => {
    if (!stopId) return
    const request = ++requestRef.current
    // Vanhentunut: hook purettu tai uudempi haku (esim. toinen pysäkki) lähtenyt.
    const stale = () => cancelledRef.current || request !== requestRef.current
    setLoading(true)
    try {
      const result = await getStopDepartures(stopId, numberOfDepartures)
      if (stale()) return
      setData(result)
      setError(null)
      setLastUpdated(new Date())
    } catch (e) {
      if (stale()) return
      setError(e)
    } finally {
      if (!stale()) setLoading(false)
    }
  }, [stopId, numberOfDepartures])

  useEffect(() => {
    cancelledRef.current = false
    // Pysäkki vaihtui (kartan pysäkki-ikkuna) → edellisen pysäkin tiedot ja
    // kesken oleva haku pois.
    if (prevStopIdRef.current !== stopId) {
      prevStopIdRef.current = stopId
      requestRef.current++
      setLoading(false)
      setData(null)
      setError(null)
      setLastUpdated(null)
    }
    if (!stopId) return undefined

    const isVisible = () =>
      typeof document === 'undefined' || document.visibilityState !== 'hidden'

    function clearTimer() {
      if (timerRef.current) {
        window.clearInterval(timerRef.current)
        timerRef.current = null
      }
    }

    function startPolling() {
      clearTimer()
      timerRef.current = window.setInterval(() => {
        // Varmistus: jos välilehti piiloutuu juuri ennen tikitystä, älä kutsu.
        if (isVisible()) fetchNow()
      }, intervalMs)
    }

    function handleVisibilityChange() {
      if (isVisible()) {
        // Välilehti palasi näkyviin — päivitä heti ja jatka polingia.
        fetchNow()
        startPolling()
      } else {
        // Välilehti piilossa — pysäytä taustakutsut.
        clearTimer()
      }
    }

    // Ensimmäinen haku heti, sitten käynnistä poling jos välilehti on näkyvissä.
    if (isVisible()) {
      fetchNow()
      startPolling()
    }
    document.addEventListener('visibilitychange', handleVisibilityChange)

    return () => {
      cancelledRef.current = true
      clearTimer()
      document.removeEventListener('visibilitychange', handleVisibilityChange)
    }
  }, [stopId, fetchNow, intervalMs])

  return { data, error, loading, lastUpdated, refresh: fetchNow }
}
