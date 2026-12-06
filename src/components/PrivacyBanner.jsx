import { useLocalStorage } from '../hooks/useLocalStorage.js'
import { useText } from '../i18n/texts.jsx'

const PRIVACY_KEY = 'paikallis.privacy.v1'

// Ilmoituksen sisällön versio. Nosta tätä aina, kun tietosuojailmoituksen
// sisältö muuttuu (esim. selaimeen tallennetaan uutta tietoa tai selain ottaa
// yhteyttä uuteen palveluun): ilmoitus näytetään silloin uudelleen myös niille,
// jotka kuittasivat vanhan version. Tallennettu arvo on kuitatun version
// numero; ennen versiota 2 tallennettiin `true`, joten se ei enää riitä.
const PRIVACY_NOTICE_VERSION = 2

export default function PrivacyBanner() {
  const t = useText()
  const [accepted, setAccepted] = useLocalStorage(PRIVACY_KEY, 0)

  if (accepted === PRIVACY_NOTICE_VERSION) return null

  return (
    <div className="privacy-banner">
      <div className="privacy-banner__content">
        <p className="privacy-banner__title">{t('privacy.title')}</p>
        <p className="privacy-banner__text">
          {t('privacy.text', [<code>localStorage</code>])}
        </p>
        <button
          className="privacy-banner__btn"
          onClick={() => setAccepted(PRIVACY_NOTICE_VERSION)}
        >
          {t('privacy.accept')}
        </button>
      </div>
    </div>
  )
}
