import { useText } from '../i18n/texts.jsx'
import { THEMES, useTheme } from '../hooks/useTheme.js'

// Kuvakkeet piirretään tekstin värillä (currentColor), jotta valittu ja
// valitsematon erottuvat samoin kuin kielivalinnassa.
const ICONS = {
  auto: (
    <>
      <circle cx="12" cy="12" r="8" fill="none" stroke="currentColor" strokeWidth="2" />
      <path d="M12 4a8 8 0 0 1 0 16z" fill="currentColor" />
    </>
  ),
  light: (
    <>
      <circle cx="12" cy="12" r="4" fill="none" stroke="currentColor" strokeWidth="2" />
      <path
        d="M12 2v3M12 19v3M2 12h3M19 12h3M4.9 4.9l2.1 2.1M17 17l2.1 2.1M4.9 19.1L7 17M17 7l2.1-2.1"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </>
  ),
  dark: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" fill="currentColor" />,
}

/**
 * Teemavalinta otsikkoriville (issue #34): laitteen mukaan | vaalea | tumma.
 * Valittu teema tallennetaan localStorageen (useTheme), "laitteen mukaan"
 * poistaa tallennetun valinnan.
 */
export default function ThemeSwitch() {
  const t = useText()
  const [theme, setTheme] = useTheme()

  return (
    <div className="theme-switch" role="group" aria-label={t('app.theme')}>
      {THEMES.map((value) => {
        const active = value === theme
        const label = t(`app.theme.${value}`)
        return (
          <button
            key={value}
            type="button"
            className={`theme-switch__btn${active ? ' theme-switch__btn--active' : ''}`}
            aria-pressed={active}
            aria-label={label}
            title={label}
            onClick={() => setTheme(value)}
          >
            <svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true" focusable="false">
              {ICONS[value]}
            </svg>
          </button>
        )
      })}
    </div>
  )
}
