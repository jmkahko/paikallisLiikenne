import { useEffect, useRef, useState } from 'react'
import { useText } from '../i18n/texts.jsx'
import LanguageSwitch from './LanguageSwitch.jsx'
import ThemeSwitch from './ThemeSwitch.jsx'

const PANEL_ID = 'header-menu-panel'

/**
 * Otsikkorivin valikko: yksi ☰-painike avaa paneelin, jossa ovat
 * teema, kieli ja Tietoja sovelluksesta. Avattava paneeli (disclosure, ei
 * ARIA-menu), joten sisällä on tavallisia painikkeita ja Tab-navigointi.
 *
 * Paneeli pysyy DOMissa piilotettuna (hidden), jotta ThemeSwitchin useTheme
 * on aina käynnissä: se päivittää <meta theme-color> -värin myös silloin, kun
 * laitteen teema vaihtuu valikon ollessa kiinni.
 *
 * Sulkeutuu: painike uudelleen, Esc (fokus palaa painikkeeseen), napautus
 * valikon ulkopuolelle, fokuksen siirtyminen ulos ja Tietoja-kohdan valinta.
 * Teeman tai kielen valinta jättää valikon auki, jotta muutoksen näkee heti.
 */
export default function HeaderMenu({ onAbout }) {
  const t = useText()
  const [open, setOpen] = useState(false)
  const rootRef = useRef(null)
  const buttonRef = useRef(null)

  useEffect(() => {
    if (!open) return undefined
    function onPointerDown(e) {
      if (!rootRef.current?.contains(e.target)) setOpen(false)
    }
    function onKeyDown(e) {
      if (e.key !== 'Escape') return
      setOpen(false)
      buttonRef.current?.focus()
    }
    document.addEventListener('pointerdown', onPointerDown)
    document.addEventListener('keydown', onKeyDown)
    return () => {
      document.removeEventListener('pointerdown', onPointerDown)
      document.removeEventListener('keydown', onKeyDown)
    }
  }, [open])

  // Tab ulos valikosta sulkee sen. relatedTarget on null, kun napautetaan
  // valikon sisällä kohtaa, joka ei ota fokusta (esim. otsikko) — silloin ei
  // suljeta; ulkopuolinen napautus hoidetaan pointerdownilla.
  function onBlur(e) {
    if (e.relatedTarget && !rootRef.current?.contains(e.relatedTarget)) setOpen(false)
  }

  // Fokus painikkeeseen ennen piilotusta, jotta se ei katoa sivun alkuun
  // ja on tallessa, kun Tietoja-ikkuna suljetaan.
  function openAbout() {
    buttonRef.current?.focus()
    setOpen(false)
    onAbout()
  }

  return (
    <div className="header-menu" ref={rootRef} onBlur={onBlur}>
      <button
        ref={buttonRef}
        type="button"
        className={`header-menu__btn${open ? ' header-menu__btn--open' : ''}`}
        aria-expanded={open}
        aria-controls={PANEL_ID}
        aria-label={t('app.menu')}
        title={t('app.menu')}
        onClick={() => setOpen((o) => !o)}
      >
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" focusable="false">
          <path
            d="M4 7h16M4 12h16M4 17h16"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      </button>

      <div id={PANEL_ID} className="header-menu__panel" hidden={!open}>
        <ThemeSwitch />
        <LanguageSwitch />
        <div className="header-menu__section">
          <button type="button" className="header-menu__item" onClick={openAbout}>
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
              <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeWidth="2" />
              <path d="M12 11v6" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
              <circle cx="12" cy="7.5" r="1.25" fill="currentColor" />
            </svg>
            {t('app.aboutButton')}
          </button>
        </div>
      </div>
    </div>
  )
}
