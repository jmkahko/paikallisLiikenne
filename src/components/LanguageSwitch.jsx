import { useId } from 'react'
import { useLanguage, useText } from '../i18n/texts.jsx'

/**
 * Kielivalinta valikossa: kielikoodi ja nimi
 * (FI Suomi, EN English). Kielet tulevat tietokannasta (ui_language,
 * enabled = 1); valinta näytetään vasta, kun kieliä on useampi.
 */
export default function LanguageSwitch() {
  const t = useText()
  const { lang, languages, setLang } = useLanguage()
  const headingId = useId()

  if (languages.length < 2) return null

  return (
    <div className="header-menu__section" role="group" aria-labelledby={headingId}>
      <p className="header-menu__heading" id={headingId}>
        {t('app.language')}
      </p>
      {languages.map((l) => {
        const active = l.code === lang
        return (
          <button
            key={l.code}
            type="button"
            className={`header-menu__item${active ? ' header-menu__item--active' : ''}`}
            aria-pressed={active}
            lang={l.code}
            onClick={() => setLang(l.code)}
          >
            <span className="header-menu__code" aria-hidden="true">
              {l.code.toUpperCase()}
            </span>
            {l.name}
          </button>
        )
      })}
    </div>
  )
}
