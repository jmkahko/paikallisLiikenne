# CLAUDE.md

Tämä tiedosto on muistilappu tekoälylle (ja kehittäjälle), joka työskentelee
tämän projektin parissa. Lue tämä **ennen** kuin teet muutoksia.

## Yleiskuvaus

Pieni React-sovellus, jolla seurataan Tampereen Nysse-pysäkkien
reaaliaikaisia bussi- ja raitiovaunulähtöjä. Käyttäjä voi lisätä enintään
6 pysäkkiä, jotka tallennetaan selaimen `localStorage`:een. Tiedot haetaan
Digitransit GraphQL-rajapinnasta (Waltti / Tampere) **palvelinpuolen
PHP-proxyn kautta**, jotta API-avain ei päädy selainbundleen.
Käyttöliittymän tekstit haetaan **MySQL-tietokannasta** (`/api/texts.php`).

Tuotanto-kohteena on tavallinen PHP- ja MySQL-tukeva web-hotelli.
Paikallisesti voi simuloida hostingia Dockerissa (`docker compose up`).

## Tekniikat

- **React 18** funktionaalisilla komponenteilla ja hookeilla.
- **Vite 5** dev-palvelin & build-työkalu.
- **Vanilla CSS** (`src/styles.css`). Ei Tailwindia, ei CSS-in-JS:ää.
- **Leaflet + react-leaflet** karttanäkymään (pysäkkien valinta kartalta).
  Karttalaatat **OpenStreetMapista** (julkiset, ei API-avainta) —
  attribuutio "© OpenStreetMap -tekijät" pakollinen. Pysäkit haetaan
  `stopsByBbox`-kyselyllä oman PHP-proxyn kautta, ei Digitransit-laattoja
  (jotta avain pysyy palvelimella).
- **Fetch + GraphQL POST** oman PHP-proxyn (`/api/digitransit.php`) kautta
  — selain ei kutsu Digitransitia suoraan, eikä avain ole bundlessa.
- **PHP-proxy** (`public/api/digitransit.php`, tuotannossa `public_html/api/digitransit.php`)
  lisää `digitransit-subscription-key`-headerin ja välittää GraphQL-pyynnön
  Digitransitiin. Asetukset (avain, endpoint, CORS-origin) luetaan
  ympäristömuuttujista tai fallbackina `config.php`-tiedostosta. Proxy etsii
  sen ensin web-rootin yläpuolelta (`dirname(__DIR__, 2)` →
  `/home/käyttäjä/config.php`, suositeltu) ja sitten omasta kansiostaan
  (`public_html/api/config.php`). Ympäristömuuttuja voittaa `config.php`:n.
- **Origin-tarkistus**: PHP-proxy hyväksyy vain pyynnöt, joiden `Origin`-header
  on `ALLOWED_ORIGIN`-listalla (pilkulla erotettu, esim. osoite sekä ilman
  `www.`:tä että sen kanssa; välilyönnit, loppukauttaviiva ja isot kirjaimet
  siivotaan, muuten vertailu on tarkka). `Access-Control-Allow-Origin`
  palauttaa täsmänneen originin + `Vary: Origin`. Estää toisten sivustojen selain-JS:ää
  käyttämästä proxya. **Ei ole pääsynhallinta**: selaimen ulkopuolelta (cURL)
  `Origin`-headerin voi väärentää. Tyhjä arvo kytkee tarkistuksen pois.
- **localStorage** pysäkkivalintojen tallennukseen (`useLocalStorage`-hook).
- **Page Visibility API** (`visibilitychange`) pollingin pysäyttämiseen
  kun välilehti on piilossa.
- **Docker** (multi-stage: `node:20-alpine`-build → `php:8.2-apache`-runtime,
  `pdo_mysql` asennettuna, sekä erilliset palvelut `db` (`mysql:8.4`) ja
  `phpmyadmin` (`phpmyadmin:5.2`, vain `127.0.0.1:8081`))
  simuloi web-hotelliympäristöä paikallisesti. Ympäristömuuttujat
  välitetään runtime-enveinä (`environment:` docker-composessa, arvot
  `.env`-tiedostosta), ei build-argeina.
- **MySQL** käyttöliittymän teksteille (`public/api/texts.php`, PDO,
  `utf8mb4`). Taulut `ui_language`, `ui_text_key`, `ui_text` (`db/*.sql`).
  Kielet ovat rivejä, eivät sarakkeita. Komponentit hakevat tekstit
  `useText()`-hookilla: `t('ryhmä.avain', [arvo0, arvo1])`, jossa `{0}`, `{1}`
  korvataan arvoilla (luku, teksti tai React-elementti, esim. linkki).
  Puuttuva käännös → suomi; puuttuva avain → avain näkyy sellaisenaan.
  Kieli: oma valinta (`localStorage`) → selaimen kielet (`navigator.languages`)
  → suomi. Selain lähettää listan, palvelin valitsee ensimmäisen käytössä
  olevan — käytössä olevia kieliä ei kovakoodata selaimeen.
  Ilman tietokantaa sovellus näyttää vain vikailmoituksen (`TextProvider`).
- Ei TypeScriptiä. Ei testikirjastoa. Ei lintteriä konfiguroituna.
- **CI: GitHub Actions** (`.github/workflows/ci.yml`) jokaiselle PR:lle ja
  mainin pushille: `npm ci` + `npm run build`, `npm run check:texts`
  (tekstiavaimet), `php -l public/api/*.php` (`php:8.2-cli`) ja `mysql:8.4`,
  johon `db/0*.sql` ajetaan kahdesti (tiedosto voittaa, `enabled` säilyy,
  ääkköset). Julkaisu web-hotelliin ei kuulu CI:hin.

Riippuvuudet näkyvät `package.json`:ssa. Pidä riippuvuusmäärä minimissä —
älä lisää kirjastoja ilman selkeää tarvetta.

## Hakemistorakenne

```
.
├── index.html               # Vite entry HTML (+ tallennetun teeman asetus ennen piirtoa)
├── vite.config.js           # Vite-asetukset (portti 5173, dev-proxy)
├── package.json             # npm-skriptit & dependencies
├── .env.example             # Malli .env:stä (API_KEY, ALLOWED_ORIGIN, ENDPOINT)
├── Dockerfile               # Multi-stage build → php:8.2-apache
├── docker-compose.yml       # `docker compose up` käynnistys
├── .dockerignore            # node_modules, dist, .env, config.php pois imageen
├── .gitignore               # .env*, config.php (sekä juuressa että public/api/), dist
├── .github/
│   └── workflows/
│       └── ci.yml           # CI: build, tekstiavaimet, php -l, MySQL 8.4 (db/0*.sql kahdesti)
├── scripts/
│   └── check-text-keys.mjs  # Koodin t('ryhmä.avain') löytyy db/02- ja 03-tiedostoista (npm run check:texts)
├── db/
│   ├── 01-schema.sql        # Taulut ui_language, ui_text_key, ui_text (utf8mb4) + kielet fi/en
│   ├── 02-texts-fi.sql      # Suomenkieliset tekstit + avainten selitteet; tiedosto voittaa (uudelleenajo päivittää kannan)
│   └── 03-texts-en.sql      # Englanninkieliset käännökset; tiedosto voittaa kuten 02
├── README.md                # Käyttäjäohjeet (asennus, API-avain, julkaisu, vianetsintä)
├── CHANGELOG.md             # Muutosloki (Keep a Changelog), kanoninen versiohistoria
├── CLAUDE.md                # Tämä tiedosto
├── public/
│   └── api/
│       ├── digitransit.php      # Tuotannon PHP-proxy
│       ├── texts.php            # Käyttöliittymän tekstit MySQL:stä (GET ?lang=sv,en,fi → 1. käytössä oleva, ETag)
│       ├── config-loader.php    # setting(): env-muuttuja tai config.php (yhteinen molemmille)
│       ├── config.example.php   # Malli; käyttäjä luo config.php web-rootin yläpuolelle
│       └── .htaccess            # Estää config.php:n, config-loaderin ja mallin latauksen (Apache 2.2 + 2.4)
└── src/
    ├── main.jsx             # React-juuren bootstrap
    ├── App.jsx              # Sovelluksen päärakenne, tila, layout
    ├── styles.css           # Kaikki tyylit (CSS-muuttujat juuressa)
    ├── changelog.js         # Versiotiedot About-modaaliin (versio, julkaisupäivä, CHANGELOG-linkki)
    ├── api/
    │   ├── digitransit.js   # GraphQL-kutsut omaan /api/digitransit.php:hen
    │   └── texts.js         # Käyttöliittymän tekstit omasta /api/texts.php:stä
    ├── i18n/
    │   └── texts.jsx        # TextProvider (lataus/vikailmoitus, kielen valinta), useText(), useLanguage(), formatText({0}, {1}…)
    ├── hooks/
    │   ├── useLocalStorage.js   # Yleinen localStorage-hook
    │   ├── useDepartures.js     # Pollaa pysäkin lähtöjä, näkyvyystietoinen
    │   ├── useAlerts.js         # Pollaa häiriötiedotteita (60 s) valitulla kielellä, näkyvyystietoinen
    │   ├── useStopRoutes.js     # Hakee valittujen pysäkkien reitit (tiedotekohdistus)
    │   ├── useTheme.js          # Teemavalinta (auto/vaalea/tumma), <html data-theme>, localStorage
    │   └── useTrip.js           # Pollaa vuoron reittiä ja pysäkkiaikoja (30 s), näkyvyystietoinen
    └── components/
        ├── StopSearch.jsx     # Pysäkkihaku (debounce 350 ms)
        ├── StopMap.jsx        # Pysäkkien valinta kartalta (Leaflet + OSM-laatat), ikkunassa seuraavat lähdöt
        ├── DepartureList.jsx  # Lähtörivit (linja, määränpää, min-laskuri), StopCard + StopMap
        ├── TripModal.jsx      # Vuoronäkymä (aikataulurivi tai jaettu linkki → modaali): yhteenveto, välilehdet; selailu tai jaettava matka
        ├── TripMap.jsx        # Vuoron reittiviiva + pysäkit + arvioitu sijainti (Kartta-välilehti)
        ├── TripTimetable.jsx  # Vuoron pysäkit ja ajat (Aikataulu-välilehti); jaettaessa nousu- ja jääpoispysäkin valinta
        ├── TripShare.jsx      # Jaa matka -painike; jaettaessa Jaa (jakovalikko → leikepöytä → käsin kopioitava kenttä) + Poista valinnat
        ├── tripLink.js        # Jaettavan vuorolinkin (?trip=&date=&from=&to=) muodostus, luku ja viestiteksti
        ├── tripProgress.js    # Vuoron arvioitu eteneminen pysäkkien aikatauluajoista (ei GPS) + aika-apurit
        ├── mapShared.js       # Jaetut karttatyökalut (OSM-laatat, divIcon-ikonit)
        ├── StopCard.jsx       # Yhden pysäkin kortti + lähdöt
        ├── Alerts.jsx         # Häiriötiedotteet: avattava paneeli + "kaikki"-modaali
        ├── HeaderMenu.jsx     # Otsikkorivin ☰-valikko: teema, kieli, Tietoja (Esc / ulkopuoli sulkee)
        ├── LanguageSwitch.jsx # Valikon kielivalinta (FI Suomi, EN English; näkyy, kun käytössä on useampi kieli)
        ├── ThemeSwitch.jsx    # Valikon teemavalinta: laitteen mukaan | vaalea | tumma
        ├── PrivacyBanner.jsx  # Tietosuojailmoitus; näytetään uudelleen, kun PRIVACY_NOTICE_VERSION nousee
        └── About.jsx          # About-modale (tiedot, lisenssi, vastuuvapautus)
```

**Web-hotellissa:**

```
/home/käyttäjä/
├── config.php               ← asetukset (web-rootin yläpuolella, turvassa; luodaan käsin)
└── public_html/             ← web-root = dist/:n sisältö
    ├── index.html
    ├── assets/
    └── api/
        ├── digitransit.php      ← PHP-proxy
        ├── texts.php            ← tekstit MySQL:stä
        ├── config-loader.php    ← asetusten luku
        ├── config.example.php   ← malli
        └── .htaccess            ← estää config.php:n, config-loaderin ja mallin latauksen
```

Vaihtoehtoisesti `config.php` voi olla `public_html/api/`-kansiossa, jos
hosting ei salli tiedostoja web-rootin yläpuolella.

## Yleiset komennot

```bash
npm install        # asenna riippuvuudet
npm run dev        # dev-palvelin http://localhost:5173 (Vite-proxy hoitaa /api;
                   # tekstit Dockerista → `docker compose up -d` oltava käynnissä)
npm run build      # tuotantokäännös → dist/ (sis. dist/api/digitransit.php)
npm run preview    # esikatselu http://localhost:4173 — /api Vite-proxyn kautta, EI aja PHP:tä
npm run check:texts  # koodin tekstiavaimet löytyvät db/02-texts-fi.sql:stä ja db/03-texts-en.sql:stä

# Web-hotelli-simulaatio (Apache + PHP 8):
docker compose up --build   # http://localhost:8080, phpMyAdmin http://localhost:8081
docker compose down         # sammuta
docker compose down -v      # sammuta ja nollaa MySQL (db/*.sql ajetaan uudelleen)
```

**Dev:** Asetukset syötetään tiedostoon `.env` (EI `VITE_`-prefixiä →
ei selainbundleen). Vite-dev-palvelin lukee ne `loadEnv`:llä.

**Ympäristömuuttujat:**

| Muuttuja | Pakollinen | Kuvaus |
| -------- | ---------- | ------ |
| `DIGITRANSIT_API_KEY` | Kyllä | Digitransit-rajapinnan subscription key |
| `ALLOWED_ORIGIN` | Tuotannossa kyllä | Sallitut originit pilkulla erotettuina (esim. `http://localhost:8080` tai `https://oma-domain.fi,https://www.oma-domain.fi`). Tyhjä = tarkistus pois. Dev (Vite-proxy) ei käytä. |
| `DIGITRANSIT_ENDPOINT` | Kyllä | GraphQL-endpointin URL (esim. `https://api.digitransit.fi/routing/v2/waltti/gtfs/v1/`). Devissä ilman tätä Vite ei luo proxya. |
| `DB_HOST` | Kyllä (ei `.env`:ssä) | MySQL-palvelin. Dockerissa kiinteästi `db` (`docker-compose.yml`), web-hotellissa yleensä `localhost`. |
| `DB_NAME`, `DB_USER`, `DB_PASSWORD` | Kyllä | Tekstitietokanta. Docker luo kannan ja käyttäjän näillä ensimmäisellä käynnistyksellä. Tuotannossa käyttäjälle riittää SELECT. |

**Tuotanto (Docker):** `.env`-arvot annetaan containerille `environment:`-
kentän kautta `docker-compose.yml`:ssa. Apache lukee ne `PassEnv`:llä ja
PHP saa ne `getenv()`:lla. Oletusarvoja ei ole — kaikki luetaan `.env`:stä.

**Tuotanto (web-hotelli):** Joko ympäristömuuttujat (jos hosting tukee) tai
`config.php` luotu web-hotellin juureen (`/home/käyttäjä/config.php`, eli
`public_html`:n yläpuolelle) tai `public_html/api/`-kansioon. Proxy etsii
molemmista automaattisesti — `digitransit.php`:tä ei muokata käsin. Tiedosto
luodaan käsin palvelimella, eikä se päädy git-repoon (`.gitignore`).
Yläpuolella sijainti suojaa API-avaimen myös, jos `.htaccess` ei toimisi.

`.env`, `.env.local` ja `config.php` (repon juuressa ja `public/api/`:ssa)
ovat kaikki gitignoroituja.

## Konventiot

- Käyttöliittymäteksti on tietokannassa (myös virheilmoitukset ja tooltipit);
  pääkieli **suomi**, englanti käännöksenä.
- Tiedosto- ja muuttujanimet **englanniksi** (`stop`, `departures`).
- Tila päämäärässään lähimmässä järkevässä paikassa: globaalia storea ei ole.
  `App.jsx` omistaa pysäkkilistan, `StopCard` hoitaa oman pysäkkinsä haut.
- **Käyttöliittymätekstejä ei kovakoodata**: lisää ne `db/02-texts-fi.sql`:ään
  (`ui_text_key` + `ui_text`, paikanpitimet selitetään `note`-sarakkeessa) ja
  käytä koodissa `t('ryhmä.avain')`. Tiedosto on suomen tekstien virallinen
  lähde: korjaus tehdään suoraan riviin (ei erillisiä UPDATE-lauseita), ja
  uudelleenajo (`ON DUPLICATE KEY UPDATE … VALUES()`) päivittää kannan.
  Ryhmä on näkymä (`app`, `stopCard`, `trip`…) tai yhteinen `common`. Linkkien osoitteet pysyvät koodissa,
  vain linkkiteksti on kannassa. Ainoa poikkeus on `TextProvider`in
  vikailmoitus (fi + en), koska se näytetään juuri kun kanta ei vastaa.
  Lisää uudelle tekstille käännös myös `db/03-texts-en.sql`:ään (muuten
  englanniksi näkyy suomi). `npm run check:texts` (ja CI) tunnistaa avaimen,
  kun se on koodissa kokonaisena literaalina (`'ryhmä.avain'`, myös taulukossa
  tai ehtolausekkeessa) tai etuliitteellisenä template-literaalina
  `` t(`ryhmä.osa.${x}`) `` — älä rakenna avainta katenoimalla.
  Kellonajat ja päivämäärät muotoillaan
  `useLanguage().locale`-arvolla — älä kovakoodaa `'fi-FI'`:tä. Tiedostot,
  jotka eivät ole komponentteja (esim. `tripLink.js`), saavat `t`:n ja
  `locale`n parametreina.
- Verkkokutsut keskitettävä `src/api/`-kansioon (`digitransit.js`,
  `texts.js`). Älä tee `fetch`:iä
  komponenteista suoraan.
- Selain kutsuu Digitransit-tietoja varten **vain** omaa
  `/api/digitransit.php`-proxya, ei koskaan Digitransitia suoraan. Tämä koskee
  sekä tuotantoa että devia. Älä lisää `VITE_DIGITRANSIT_API_KEY`-tyyppisiä
  muuttujia takaisin. Ainoa muu ulkoinen palvelu, johon selain ottaa yhteyttä,
  on OpenStreetMapin laattapalvelin (mainittu tietosuojateksteissä).
- 30 sekunnin polling-väli on oletus. Jos sitä muutetaan, päivitä myös README.
- CSS-muuttujat määritellään kolmessa lohkossa: tumma `:root`:issa, vaalea
  sekä `:root[data-theme='light']`-lohkossa (käyttäjän valinta) että
  `prefers-color-scheme: light` -mediakyselyn `:root:not([data-theme='dark'])`
  -lohkossa (laitteen asetus). Vaaleat lohkot pidetään samoina. Käytä
  muuttujia uusissa tyyleissä `--bg`, `--text`, jne. — älä kirjoita omia
  `prefers-color-scheme`-kyselyitä, koska ne eivät huomioi käyttäjän valintaa.
- Ei kirjastoja UI:hin (date-fns, lodash, MUI) ilman vahvaa perustelua.
- Pidetään yhden komponentin tai hookin pituus alle ~200 riviä. Poikkeuksia
  ovat `src/styles.css` (kaikki tyylit yhdessä) ja `src/api/digitransit.js`
  (kaikki GraphQL-kyselyt yhdessä) — pidä ne silti jäsenneltyinä.

## Mitä päivittää, kun jotain muuttuu

Tämä on tärkein osa: pidä nämä tiedostot synkassa.

| Muutoksen tyyppi | Päivitä myös |
| ---------------- | ------------ |
| Uusi npm-riippuvuus tai version nosto | `package.json`, `package-lock.json` (auto), README-kohta "Tekninen yhteenveto" jos relevantti |
| Uusi ympäristömuuttuja | `.env.example`, README:n "Asennus"- ja "Julkaisu"-osiot, `docker-compose.yml` (`environment:`), `Dockerfile` (jos lisättävä `PassEnv`). **Älä koskaan lisää avaimia `VITE_`-prefixillä** — paljastuu selaimeen. |
| Uusi käyttäjälle näkyvä toiminto | README:n "Ominaisuudet"-lista; tarvittaessa "Pysäkkien lisääminen" |
| Polling-välin tai näkyvyyslogiikan muutos | README:n "Ominaisuudet" + "Tekninen yhteenveto", teksti `about.data.source` (mainitsee 30 s) `db/02-texts-fi.sql`:ssä ja `db/03-texts-en.sql`:ssä |
| Selain ottaa yhteyttä uuteen ulkoiseen palveluun (laatat, fontit, CDN…) | Tietosuojatekstit `privacy.text` ja `about.privacy.*` (`db/02-texts-fi.sql`, `db/03-texts-en.sql`), README:n "Tietosuoja ja tietoturva" ja nosta `PRIVACY_NOTICE_VERSION` (`PrivacyBanner.jsx`) |
| Selaimeen tallennetaan uutta tietoa (uusi `localStorage`-avain) | Aloitussivun tietosuojailmoitus `privacy.text` **ja** `about.privacy.storage` (`db/02-texts-fi.sql`, `db/03-texts-en.sql`), README:n "Tietosuoja ja tietoturva", avainlista alla (`localStorage`-rivi) ja nosta `PRIVACY_NOTICE_VERSION` (`PrivacyBanner.jsx`), jotta ilmoitus näytetään uudelleen jo kuitanneille. |
| Proxyyn uusi virheilmoitus tai asetus | README:n "Vianetsintä"-taulukko |
| Uusi komponentti tai tiedosto | Tämän CLAUDE.md:n "Hakemistorakenne" |
| About-sivu tai modal-sisältö muuttuu | Tekstit `about.*` (`db/02-texts-fi.sql`, `db/03-texts-en.sql`), rakenne ja linkit `src/components/About.jsx`, `src/styles.css` (modal-tyylit), README:n "Ominaisuudet" jos relevantti |
| Uusi julkaisu / versionnosto | `CHANGELOG.md` (kanoninen muutosloki), `src/changelog.js` (`APP_VERSION` + `APP_RELEASE_DATE`), `package.json` `version`. Pidä versionumero samana kaikissa kolmessa ja luo vastaava git-tagi (`vX.Y.Z`). |
| Digitransit-päätepisteen URL muuttuu | `.env` (`DIGITRANSIT_ENDPOINT`), `config.example.php`. Ei kovakoodattu PHP:ssä, Vitessä tai docker-composessa. |
| Selainpuolen ENDPOINT muuttuu | `src/api/digitransit.js` (`ENDPOINT`-vakio), `vite.config.js`-proxy-polun avain ja PHP-tiedoston sijainti (`public/api/digitransit.php`) pysyvät synkassa. |
| PHP-proxy lisää uusia kenttiä/headeria | Päivitä sekä `public/api/digitransit.php` **että** `vite.config.js`:n dev-proxy `headers`. |
| Maksimi pysäkkimäärä muuttuu | `App.jsx` (`MAX_STOPS`), README, tämä taulukko |
| `localStorage`-avaimen rikkova muutos | Nosta avaimen versionumeroa (esim. `paikallis.stops.v1` → `v2`). Avaimet: `paikallis.stops.v1` ja `paikallis.departureCount.v1` (`App.jsx`: `STORAGE_KEY`, `DEPARTURE_COUNT_KEY`), `paikallis.privacy.v1` (`PrivacyBanner.jsx`: `PRIVACY_KEY`, arvona kuitatun ilmoituksen versio `PRIVACY_NOTICE_VERSION`), `paikallis.lang.v1` (`src/i18n/texts.jsx`: `LANG_KEY`, raakamerkkijono, tallennetaan vain käyttäjän valitessa kielen), `paikallis.theme.v1` (`src/hooks/useTheme.js`: `THEME_KEY`, raakamerkkijono `light`/`dark`, tallennetaan vain käyttäjän valitessa teeman; sama avain myös `index.html`:n skriptissä). Mainitse README:ssä. |
| Uusi npm-skripti `package.json`:iin | README:n komennot, tämän tiedoston "Yleiset komennot" |
| Tyylimuutokset `:root`-muuttujiin | `src/styles.css` kaikki kolme lohkoa (tumma `:root`, vaalea `[data-theme='light']` + light-media) |
| Uusi tai muuttuva käyttöliittymäteksti | `db/02-texts-fi.sql` (avain `ui_text_key` + teksti `ui_text`, `note` paikanpitimille), käännös `db/03-texts-en.sql`, koodissa `t('ryhmä.avain')`. Ei kovakoodattuja tekstejä. Web-hotellin kantaan ajo mainitaan julkaisussa. |
| Tietokantaskeema muuttuu | `db/01-schema.sql` (`CREATE TABLE IF NOT EXISTS`), README "Julkaisu"-osio (miten olemassa olevaa kantaa päivitetään), `texts.php` |
| Uusi tiedosto `public/api/`:in | `.htaccess`-suojaus tarvittaessa, README "Julkaisu"-osio jos käyttäjän pitää tehdä jotain palvelimella |
| Docker-imageen tarvittava lisätyökalu | `Dockerfile` (apt-get install) **ja** README "Web-hotelli-simulaatio (Docker)" -osio |
| Node-, PHP- tai MySQL-version muutos (`Dockerfile`, `docker-compose.yml`) | Sama versio `.github/workflows/ci.yml`:ään (`node-version`, `php:X-cli`, `mysql:X`) |
| CI-tarkistus lisätään tai muuttuu | `.github/workflows/ci.yml`, README "Tarkistukset (CI)" -taulukko, tämän tiedoston "Tekniikat"-kohta |

## Julkaisukäytäntö

Versio tehdään **useammasta korjauksesta/issuesta kerralla** — älä luo omaa
versiota jokaisesta yksittäisestä issuesta. Kerää valmiit muutokset
`CHANGELOG.md`:n `[Ei julkaistu]`-osioon, ja kun kasassa on mielekäs kokonaisuus,
nosta versio. Yksittäiset issuet voi mainita versiomerkinnän kohdalla
(esim. `([#7])`), mutta ne eivät kukin ansaitse omaa julkaisuaan.
Poikkeus: kiireellinen bugi- tai tietoturvakorjaus saa julkaista heti omana
patch-versionaan.

**Versionumero X.Y.Z** (semver sovellettuna; "rajapinta" on se, mihin
ylläpitäjä ja käyttäjä luottavat):

| Nosto | Milloin |
| ----- | ------- |
| **Major** X | Päivitys vaatii muutakin kuin tiedostojen kopioinnin ja `db/02`–`03`:n uudelleenajon, tai jokin vanha lakkaa toimimasta: asetus (`config.php`/env) poistuu tai muuttuu, uusi pakollinen palvelinkomponentti, skeemamuutos joka vaatii migraation, vanhat jakolinkit (`?trip=…`) tai `localStorage`-tiedot (pysäkit) eivät enää toimi. Esim. #15 (useampi paikkakunta), jos `tampere:`-tunnisteet muuttuvat. |
| **Minor** Y | Uusia käyttäjälle näkyviä toimintoja tai uusia valinnaisia asetuksia; vanha toimii ennallaan. |
| **Patch** Z | Pelkkiä korjauksia, ei uusia toimintoja. |

Tagit ja GitHub Releaset ovat täydessä muodossa `vX.Y.Z` (versiosta 1.6.0
alkaen; vanhat `v1.0`–`v1.5` jäävät ennalleen). Milestoneja ei käytetä:
`[Ei julkaistu]` on seuraavan version sisältö.

**Versionnoston vaiheet** (omassa `release-vX.Y.Z`-haarassa + PR, squash-merge):

1. Siirrä `CHANGELOG.md`:n `[Ei julkaistu]` → `[X.Y.Z] - PVM` ja päivitä
   compare-linkit. Jätä tyhjä `[Ei julkaistu]` tulevalle. Kirjoita version
   alkuun `### Päivittäminen`: mitä web-hotellissa tehdään (tiedostot,
   `db/*.sql`:n ajo, `config.php`-muutokset) ja mikä ei muutu.
2. Päivitä `src/changelog.js` (`APP_VERSION` + `APP_RELEASE_DATE`) ja
   `package.json` `version`.
3. Mergen jälkeen: luo annotoitu git-tagi `vX.Y.Z` mainiin ja pushaa se.
4. Tee GitHub Release tagista:
   `gh release create vX.Y.Z --verify-tag --title "vX.Y.Z" --notes <CHANGELOG-osio>`
   (osion `[#N]`-linkkien määritelmät mukaan notesin loppuun).

Git-haarat poistetaan mergen jälkeen (squash-PR, `--delete-branch`).

## Yleisiä sudenkuoppia

- **GraphQL-skeema**: Digitransit v2 ei tue kaikkia v1:n argumentteja
  (esim. `stops(maxResults: ...)` ei toimi). Validoi kenttä-argumentit
  Digitransit-portaalin GraphiQL:llä ennen julkaisua. `Trip.stoptimesForDate`
  on vanhentunut — vuoron ajat haetaan `trip.onServiceDate(date: "YYYY-MM-DD")
  { stopCalls … }`, joka palauttaa ISO-aikaleimat (aikataulu + reaaliaika).
- **Service day -aikalaskenta**: `stoptimesWithoutPatterns` palauttaa ajat
  sekunteina `serviceDay`:n päälle. Älä unohda kertoa 1000:lla muunnoksessa
  `Date`-objektiksi (`(serviceDay + secs) * 1000`).
- **localStorage SSR**: Tätä sovellusta ei renderöidä palvelimella, joten
  suora `window.localStorage` on ok. Jos siirrytään SSR:ään, lisää `typeof
  window` -tarkistus.
- **API-avaimen vuotaminen**: Vite paistaa kaikki `VITE_`-alkuiset
  ympäristömuuttujat selainbundleen. Siksi tässä projektissa avain
  käyttää muuttujanimeä `DIGITRANSIT_API_KEY` (ilman prefixiä) ja
  Vite-dev-palvelin lukee sen `loadEnv`:lla. **Älä koskaan käytä
  `VITE_DIGITRANSIT_API_KEY`-nimeä** — se paljastaisi avaimen.
- **PHP-proxyn testaus paikallisesti**: kumpikaan `npm run dev` tai
  `npm run preview` ei aja PHP:tä — molemmat käyttävät Vite-proxya (`preview.proxy` perii
  `server.proxy`:n), joten `digitransit.php`:n muutokset ja origin-tarkistus
  jäävät niissä testaamatta. Käytä `docker compose up --build` (8080) tai
  `php -S 0.0.0.0:8080 -t dist` (jälkimmäinen tarvitsee env-muuttujat tai
  repon juureen `config.php`:n, koska proxy etsii sen `dist/`:n yläpuolelta).
  Origin-listan (www / ilman www:tä) voi testata Dockerissa osoitteilla
  `localhost:8080` ja `127.0.0.1:8080`, jotka ovat selaimelle eri originit
  (`ALLOWED_ORIGIN='http://localhost:8080, http://127.0.0.1:8080' docker compose up -d --build`,
  ks. README:n Docker-osio).
- **`config.php` ei git-repoon**: tarkista `.gitignore` ennen committia
  että `config.php` ei näy `git status`:ssa. Web-hotellissa se luodaan
  palvelimella web-rootin yläpuolelle (`/home/käyttäjä/config.php`).
- **Docker getenv()**: Apache+PHP ei oletuksena välitä container-tason
  env-muuttujia PHP-prosessille. `Dockerfile`:ssa on `PassEnv`-direktiivit
  (`DIGITRANSIT_API_KEY`, `ALLOWED_ORIGIN`, `DIGITRANSIT_ENDPOINT`, `DB_*`) jotka
  mahdollistavat tämän. Jos lisäät uusia env-muuttujia, päivitä myös tuo lista.
- **MySQL init vain kerran**: Docker ajaa `db/*.sql`:t vain, kun
  `db-data`-volume on tyhjä; `up --build` ei päivitä tekstejä, vaan uudet
  näkyvät avaimina. Aja tiedostot uudelleen (README:n Docker-osion
  `for f in db/0*.sql …` -komento tai phpMyAdmin) tai `docker compose down -v`.
- **Ääkköset MySQL:ssä**: SQL-tiedostot alkavat `SET NAMES utf8mb4;` ja
  PDO-yhteydessä on `charset=utf8mb4`. Muokkaa mieluiten phpMyAdminilla
  (localhost:8081). Containerin `mysql`-komentorivi käyttää
  oletuksena `latin1`:tä — käytä `--default-character-set=utf8mb4`, muuten
  ääkköset tallentuvat kahdesti koodattuina (`Ã¤`).
- **Dev tarvitsee Dockerin**: `npm run dev`/`preview` ohjaa
  `/api/texts.php`:n `localhost:8080`:aan. Vanha, ennen tätä muutosta rakennettu
  container antaa 404 → `docker compose up --build`.
- **Suluiden tasapaino**: ilman lintteriä JSX-virheet huomataan vasta
  käännöksessä. Aja `npm run build` ja `npm run check:texts` ennen committia
  (CI ajaa molemmat PR:ssä, mutta paikallisesti virhe löytyy nopeammin).

## Tekijä

Sovellus on toteutettu Claude-tekoälyllä keskustelun kautta — lue README:n
"Tekijä"-osio.
