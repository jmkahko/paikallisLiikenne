import { useEffect, useState } from 'react'

// Teema (issue #34): 'auto' seuraa laitteen asetusta, 'light'/'dark' on
// käyttäjän oma valinta. Valinta merkitään <html data-theme="light|dark">,
// ja styles.css valitsee muuttujat sen mukaan. 'auto' = ei attribuuttia,
// jolloin CSS:n prefers-color-scheme-mediakysely ratkaisee (myös kun laitteen
// asetus vaihtuu sivun ollessa auki).
//
// Avain luetaan myös index.html:n pienessä skriptissä, joka asettaa teeman
// ennen sivun piirtämistä (ei väärän teeman välähdystä). Pidä avain ja arvot
// siellä samoina.
export const THEME_KEY = 'paikallis.theme.v1' // tallennetaan vain, kun käyttäjä valitsee teeman
export const THEMES = ['auto', 'light', 'dark']
const LIGHT_QUERY = '(prefers-color-scheme: light)'

function storedTheme() {
  try {
    const value = window.localStorage.getItem(THEME_KEY)
    return value === 'light' || value === 'dark' ? value : 'auto'
  } catch {
    return 'auto' // localStorage estetty
  }
}

// Selaimen yläpalkin väri (<meta name="theme-color">) sivun taustan mukaan.
function updateThemeColor() {
  const bg = getComputedStyle(document.documentElement).getPropertyValue('--bg').trim()
  if (!bg) return
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => {
    meta.setAttribute('content', bg)
  })
}

/** @returns {[theme: 'auto' | 'light' | 'dark', setTheme: (theme: string) => void]} */
export function useTheme() {
  const [theme, setThemeState] = useState(storedTheme)

  useEffect(() => {
    const root = document.documentElement
    if (theme === 'auto') delete root.dataset.theme
    else root.dataset.theme = theme
    updateThemeColor()

    // Ilman omaa valintaa laitteen asetuksen muutos vaihtaa myös yläpalkin värin.
    if (theme !== 'auto') return undefined
    const media = window.matchMedia(LIGHT_QUERY)
    media.addEventListener('change', updateThemeColor)
    return () => media.removeEventListener('change', updateThemeColor)
  }, [theme])

  function setTheme(next) {
    try {
      if (next === 'auto') window.localStorage.removeItem(THEME_KEY)
      else window.localStorage.setItem(THEME_KEY, next)
    } catch {
      // ei tallennusta → valinta pätee tämän sivulatauksen ajan
    }
    setThemeState(next)
  }

  return [theme, setTheme]
}
