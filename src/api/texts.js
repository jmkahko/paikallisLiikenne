// Käyttöliittymän tekstit – MySQL-tietokannasta (issue #29)
//
// Selain kutsuu oman palvelimen /api/texts.php:tä, joka lukee tekstit
// tietokannasta. Dev-tilassa Vite-server ohjaa saman polun Docker-containerin
// PHP:lle (localhost:8080), joten `docker compose up` pitää olla käynnissä.

const ENDPOINT = '/api/texts.php'

/**
 * @param {string[]} langs kielet toivejärjestyksessä (esim. ['sv', 'en']).
 *   Palvelin valitsee ensimmäisen käytössä olevan, muuten suomen.
 * @returns {Promise<{lang: string, locale: string,
 *   languages: Array<{code: string, name: string, locale: string}>,
 *   texts: Record<string, string>}>}
 */
export async function getTexts(langs, { signal } = {}) {
  const query = langs.map(encodeURIComponent).join(',')
  const res = await fetch(`${ENDPOINT}?lang=${query}`, { signal })

  let json = null
  try {
    json = await res.json()
  } catch {
    // Ei JSONia: esim. Viten proxy ei saa yhteyttä Dockeriin
  }
  if (!res.ok || !json?.texts) {
    throw new Error(`HTTP ${res.status}: ${json?.error || res.statusText}`)
  }
  return json
}
