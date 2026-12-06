# Muutosloki

Kaikki projektin merkittävät muutokset dokumentoidaan tässä tiedostossa.

Muoto perustuu [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
-käytäntöön ja projekti noudattaa [semanttista versiointia](https://semver.org/).
Versionumerossa X.Y.Z **X** nousee, kun päivitys vaatii ylläpitäjältä muutakin
kuin tiedostojen kopioinnin ja tekstien uudelleenajon tai kun jokin vanha
lakkaa toimimasta (asetukset, jaetut linkit, selaimeen tallennetut pysäkit),
**Y** uusista toiminnoista ja **Z** pelkistä korjauksista. Versiosta 1.6.0
alkaen version alussa oleva *Päivittäminen*-kohta kertoo, mitä web-hotellissa
pitää tehdä.

Käyttäjälle näkyvä versiohistoria löytyy myös sovelluksen Tietoja-ikkunasta
(☰-valikko oikeassa yläkulmassa → Tietoja sovelluksesta). Avoimet kehitysideat ja havainnot ovat
[GitHubin Issues-välilehdellä](https://github.com/jmkahko/paikallisLiikenne/issues).

## [Ei julkaistu]

## [1.6.0] - 2026-12-06

### Päivittäminen
- Käännä sovellus (`npm run build`) ja lataa `dist/`:n sisältö
  `public_html`:iin `api/`-kansio mukaan lukien: `api/digitransit.php` on
  muuttunut. ([#42])
- Aja `db/02-texts-fi.sql` ja `db/03-texts-en.sql` kantaan uudelleen
  (phpMyAdmin). Niissä on uusia ja muuttuneita tekstejä. ([#43], [#44], [#45])
- Jos sivustolle pääsee sekä `www.`-osoitteella että ilman, lisää
  `allowed_origin`-asetukseen molemmat pilkulla erotettuina, esim.
  `https://oma-domain.fi,https://www.oma-domain.fi`. Vanha yhden osoitteen
  arvo toimii sellaisenaan. ([#42])
- Tietokannan rakenne (`db/01-schema.sql`) ja muut `config.php`:n asetukset
  eivät muutu.

### Lisätty
- CI-tarkistukset GitHub Actionsiin: jokainen PR ja mainiin tehty push
  tarkistetaan automaattisesti. Tarkistukset: `npm ci` + `npm run build`
  (JSX-virheet), `php -l` tiedostoille `public/api/*.php` (PHP 8.2), MySQL 8.4
  -kanta, johon `db/0*.sql` ajetaan kahdesti (skeema toimii ja uudelleenajo
  palauttaa käsin muutetut tekstit tiedostojen mukaisiksi, ääkköset
  tallentuvat oikein), sekä tekstiavaimet: jokaisen koodissa käytetyn
  `t('ryhmä.avain')`-avaimen pitää löytyä tiedostoista `db/02-texts-fi.sql` ja
  `db/03-texts-en.sql`. Avaintarkistuksen voi ajaa myös itse:
  `npm run check:texts`. ([#33])

### Muutettu
- Teema, kieli ja Tietoja sovelluksesta on koottu otsikkorivin
  ☰-valikkoon. Puhelimessa ne veivät aiemmin oman rivinsä otsikon alla, eikä
  kuvakkeille (◐ ☀ ☾) ollut selitteitä kosketusnäytöllä. Valikossa jokainen
  valinta näkyy tekstinä, valittu on merkitty ✓:llä, ja Haku/Kartta-välilehdet
  nousevat ylemmäs. Valikko sulkeutuu Esc-näppäimellä, napauttamalla sen
  ulkopuolelle tai kun fokus siirtyy pois. Tietosuojailmoitus neuvoo nyt
  lisätiedot valikon kohdasta Tietoja sovelluksesta. ([#44])
- Ohjeet varoittavat nyt tietokannan salasanan erikoismerkeistä. Hallintapaneeli
  hyväksyy salasanan, mutta `config.php`:ssä `'`-merkki rikkoo koko tiedoston
  (sivu näyttää pelkän `HTTP 500` -virheen) ja kenoviiva voi muuttaa
  salasanaa. README:n julkaisuohjeessa ja `config.example.php`:ssä neuvotaan
  escapointi (`\'`, `\\`), ja Vianetsintään on lisätty selittämätön
  `HTTP 500`. Dockerin `.env.example` kertoo, että `$`- ja `#`-merkkejä
  sisältävä arvo laitetaan heittomerkkeihin. ([#40])

### Korjattu
- Pysäkkien haku ja lisääminen antoivat virheen `HTTP 403: Kielletty: väärä
  origin.`, kun sivu avattiin eri osoitteella kuin `ALLOWED_ORIGIN`:iin oli
  kirjoitettu (esim. ilman `www.`:tä). `ALLOWED_ORIGIN` (`config.php`:ssä
  `allowed_origin`) hyväksyy nyt useita osoitteita pilkulla erotettuina, esim.
  `https://oma-domain.fi,https://www.oma-domain.fi`. Välilyönnit,
  loppukauttaviiva ja isot kirjaimet eivät enää kaada vertailua. Vanha yhden
  osoitteen arvo toimii kuten ennenkin. Web-hotelliin päivitetään
  `api/digitransit.php` ja lisätään puuttuva osoite asetukseen. README:n
  Docker-osio neuvoo, miten tarkistuksen voi testata paikallisesti
  (`localhost` ja `127.0.0.1` vastaavat www- ja ei-www-osoitetta). ([#42])
- Aloitussivun tietosuojailmoitus kertoi vain pysäkkien tallentamisesta.
  Nyt se kertoo kaikesta, mitä selaimeen tallennetaan: pysäkit, näytettävien
  lähtöjen määrä, itse valittu kieli ja teema sekä ilmoituksen kuittaus.
  Ilmoitus näytetään uudelleen myös vanhan version jo kuitanneille, ja
  jatkossa aina, kun sen sisältö muuttuu (`PRIVACY_NOTICE_VERSION`
  `PrivacyBanner.jsx`:ssä). Päivitetty `privacy.text` on
  `db/02-texts-fi.sql`- ja `db/03-texts-en.sql`-tiedostoissa, jotka ajetaan
  web-hotellin kantaan uudelleen. ([#43])
- Vuoron aikataulun selaaminen ei enää merkitse pysäkkiä nousupysäkiksi.
  Aiemmin pysäkki, jolta vuoronäkymä avattiin, näkyi aina "Nousu"-merkinnällä
  ja tuli mukaan jaettavaan linkkiin, vaikka aikataulua vain selasi. Nyt
  pysäkki on selaillessa vain korostettu (kartalla "Valitsemasi pysäkki"), ja
  matkan jakaminen on oma toimintonsa: "Jaa matka" -painike siirtää
  valitsemaan nousu- ja jääpoispysäkin Aikataulu-välilehdeltä (nousuksi
  ehdotetaan pysäkkiä, jolta vuoro avattiin), "Jaa" jakaa linkin ja "Poista
  valinnat" palaa selaamaan. Jaettu linkki, jossa pysäkit ovat, avautuu
  suoraan merkintöineen. Uudet ja muuttuneet tekstit ovat
  `db/02-texts-fi.sql`- ja `db/03-texts-en.sql`-tiedostoissa, jotka ajetaan
  web-hotellin kantaan uudelleen. ([#45])

## [1.5.0] - 2026-12-05

### Lisätty
- Tumma ja vaalea teema: sovellus seuraa oletuksena laitteen teemaa, myös kun
  asetus vaihtuu sivun ollessa auki. Otsikkorivin teemavalinnasta (laitteen
  mukaan | vaalea | tumma) voi valita teeman itse; valinta tallennetaan
  selaimeen (`paikallis.theme.v1`) ja asetetaan ennen sivun piirtämistä, joten
  väärä teema ei välähdä. Selaimen omat osat (valintalistat, vierityspalkit) ja
  yläpalkin väri seuraavat teemaa. Uudet tekstit (`app.theme.*`) ja päivitetty
  `about.privacy.storage` on lisätty `db/02-texts-fi.sql`- ja
  `db/03-texts-en.sql`-tiedostoihin, jotka ajetaan web-hotellin kantaan
  uudelleen. ([#34])
- Kieli valitaan selaimen kieliasetuksen mukaan, jos käyttäjä ei ole
  valinnut kieltä: selaimen kielijärjestyksestä (`navigator.languages`)
  valitaan ensimmäinen käytössä oleva kieli pääkielen mukaan (`en-GB` →
  `en`), muuten suomi. Käyttäjän oma valinta voittaa selaimen kielen ja
  säilyy sivulatausten välillä; tunnistettua kieltä ei tallenneta.
  `api/texts.php` ottaa nyt `lang`-parametrissa kielilistan (esim.
  `?lang=sv,en`). ([#35])
- Kartalta valitun pysäkin seuraavat lähdöt: pysäkin ponnahdusikkunassa
  näkyvät nyt "Lisää pysäkki" -painikkeen lisäksi pysäkin seuraavat lähdöt
  (määrä "Näytettävät lähdöt" -valinnan mukaan). Lähdöt päivittyvät 30
  sekunnin välein, kun ikkuna on auki, ja lähtöriviä klikkaamalla avautuu
  vuoronäkymä kuten pysäkkikortilla. Kartan ponnahdusikkunat noudattavat nyt
  sovelluksen tummaa ja vaaleaa teemaa. Uudet tekstit (`stopMap.loading`,
  `stopMap.empty`) on lisätty `db/02-texts-fi.sql`- ja `db/03-texts-en.sql`
  -tiedostoihin, jotka ajetaan web-hotellin kantaan uudelleen. ([#27])
- Käyttöliittymän tekstit haetaan MySQL-tietokannasta (`api/texts.php`), mikä
  mahdollistaa tekstien muokkaamisen ilman uutta käännöstä ja useamman kielen.
  Kielet ovat tietokantarivejä: uuden kielen voi lisätä ilman koodimuutoksia,
  ja puuttuva käännös näytetään suomeksi. Tekstit ryhmitellään näkymittäin, ja
  muuttuvat kohdat (luvut, linkit) merkitään `{0}`, `{1}`… Kaikki
  käyttöliittymän tekstit on siirretty tietokantaan. Kielinä ovat suomi ja
  englanti: otsikkoriville tulee kielivalinta FI | EN (valittu lihavoituna),
  ja oma valinta muistetaan. Kellonajat ja päivämäärät
  muotoillaan valitun kielen mukaan, ja häiriötiedotteet sekä niiden
  lisätietolinkit haetaan Digitransitista valitulla kielellä. Jos tietokanta
  ei vastaa, sovellus näyttää vikailmoituksen ja "Yritä uudelleen"
  -painikkeen.
  Docker-simulaatioon lisättiin MySQL 8.4 -container ja phpMyAdmin
  (<http://localhost:8081>), ja web-hotellissa
  tietokanta luodaan `db/*.sql`-tiedostoilla (ks. README). ([#29])
- Vuoron jakaminen linkkinä: vuoronäkymän "Jaa"-painike jakaa linkin juuri
  tiettyyn bussi- tai raitiovaunuvuoroon (järjestelmän jakovalikko,
  leikepöytä tai käsin kopioitava kenttä). Linkki avaa vuoronäkymän suoraan
  myös käyttäjälle, jolla ei ole pysäkkejä valittuna. ([#24])
- Vuoronäkymään "Aikataulu"-välilehti: vuoron kaikki pysäkit
  saapumisaikoineen, reaaliaikamerkki ja viive. Pysäkin, jolla jää pois, voi
  valita — sen arvioitu saapumisaika näkyy yläreunassa ja pysäkki tulee
  mukaan jaettavaan linkkiin. ([#24])

### Muutettu
- Vuoronäkymä päivittyy nyt 30 sekunnin välein (arvioitu sijainti ja
  reaaliaika-ajat), ja vuoron tiedot haetaan tietylle palvelupäivälle
  Digitransitin `onServiceDate`-kentällä vanhentuneen `stoptimesForDate`-kentän
  sijaan. ([#24])
- PHP-proxy etsii `config.php`:n nyt automaattisesti ensin web-rootin
  yläpuolelta (`/home/käyttäjä/config.php`) ja sitten omasta kansiostaan
  (`public_html/api/config.php`). Aiemmin dokumentaatio ohjeisti sijoittamaan
  tiedoston web-rootin yläpuolelle, mutta proxy luki sen vain `api/`-kansiosta,
  ja `digitransit.php`:tä piti muokata käsin. ([#25])
- Tietosuojailmoitus ja Tietoja-ikkuna kertovat nyt, että kartan avaaminen
  lataa karttakuvat suoraan OpenStreetMap Foundationin palvelimelta, joka näkee
  käyttäjän IP-osoitteen, selaimen tiedot ja katsotun kartta-alueen (linkki
  OSMF:n tietosuojakäytäntöön). Tietoja-ikkunassa mainitaan myös palvelinlokit,
  se ettei Digitransit näe käyttäjän IP-osoitetta, sekä ylläpitäjän
  yhteydenottokanava. ([#25])
- Dokumentaatio (README, CLAUDE.md, `.env.example`, `config.example.php`)
  päivitetty vastaamaan koodia: `npm run preview` toimii Vite-proxyn kautta
  (ei PHP:tä), origin-tarkistuksen rajoitukset kuvattu rehellisesti,
  julkaisun tarkistuslista ja `.htaccess`-ohje korjattu, lisätty
  vianetsintäosio ja sisällysluettelo, Node.js 20+. ([#25])

### Korjattu
- Vuoron kartalla arvioidun sijainnin merkki näytti aina "Vaunun arvioitu
  sijainti", myös bussille. Nyt teksti on kulkumuodon mukaan "Bussin arvioitu
  sijainti" tai "Raitiovaunun arvioitu sijainti". Samalla käyttöliittymä,
  jaettavan vuorolinkin viesti ja dokumentaatio puhuvat johdonmukaisesti
  bussista ja raitiovaunusta ("vaunu", "ajoneuvo" ja "ratikka" poistettu).
  ([#28])

## [1.4.0] - 2026-06-20

### Lisätty
- Vuoron reitti kartalla: aikatauluriviä klikkaamalla avautuu kartta, jossa
  näkyy kyseisen linjan reittiviiva, pysäkit, lähtö- ja määränpääpysäkki sekä
  ajosuunta (suuntanuolet). Oma pysäkki on korostettu. Jos vuoro on jo matkalla,
  näytetään sen **arvioitu sijainti** (vaunumerkki nykyisen pysäkkivälin
  kohdalla, ohitetut pysäkit himmennettyinä ja kuljettu/jäljellä oleva osuus eri
  tyyleillä). Sijainti on **pelkkä arvio aikataulun perusteella** (miltä
  pysäkiltä vuoro on viimeksi lähtenyt ja milloin) — se **ei perustu ajoneuvon
  GPS-sijaintiin**, eikä sitä tule käyttää luotettavana tietona vaunun
  todellisesta sijainnista. ([#9])
- Pysäkkien valinta kartalta: pysäkin lisäyksessä on nyt kaksi välilehteä,
  "Haku" ja "Kartta". Karttavälilehdellä (OpenStreetMap-laatat) näkyvälle
  alueelle ladataan pysäkit ja yksittäisen voi lisätä klikkaamalla markkeria.
  Bussi- ja raitiovaunupysäkit erottuvat väreillä. ([#5])

### Korjattu
- Häiriötiedotteiden kohdistus valittuihin pysäkkeihin osui aiemmin vain
  pysäkkikohtaisiin tiedotteisiin. Reittikohtaiset tiedotteet (esim.
  "raitiovaunu 1") ja koko verkkoa koskevat tiedotteet jäivät virheellisesti
  pois "valittuja pysäkkejä koskevat" -näkymästä, vaikka linja pysähtyi
  valitulla pysäkillä. Nyt tiedote tunnistetaan relevantiksi myös reitin
  perusteella, ja tiedotteessa näytetään sitä koskevat linjat. Tiedotteet
  myös järjestetään vakavimmasta lievimpään (saman vakavuuden sisällä tuorein
  ensin), joten Vakava-tiedote ei jää listan loppuun. ([#19])
- CHANGELOG.md:n johdannon linkit Keep a Changelog- ja semanttinen versiointi
  -sivuihin osoittivat olemattomiin suomenkielisiin käännöksiin (404).
  Vaihdettu toimiviin kanonisiin sivuihin. ([#16])

## [1.3.0] - 2026-06-14

### Lisätty
- Muutosloki (`CHANGELOG.md`) ja versiotieto Tietoja-ikkunaan (käytössä oleva
  versio, julkaisupäivä ja linkki täyteen versiohistoriaan).
- Mahdollisuus valita näytettävien lähtöjen määrä (1–5) per pysäkki —
  parantaa käyttökokemusta kapealla puhelimen näytöllä. Valinta tallennetaan
  selaimeen. ([#4])
- Häiriötiedotteet: avattava paneeli näyttää valittuihin pysäkkeihin
  vaikuttavat häiriöt, ja modaalista näkee kaikki Tampereen tiedotteet.
  Päivittyy automaattisesti. ([#8])

### Korjattu
- Pysäkkihaku: lyhyellä hakusanalla ei enää jäänyt tuloksetta. Tampereen
  pysäkit suodatetaan nyt ennen 15 tuloksen rajausta (aiemmin muiden
  Waltti-kaupunkien osumat söivät kiintiön). ([#7])
- Pysäkin haku koodilla toimii nyt (esim. `0001`) — numerohaku tehdään
  suoraan pysäkki-id:llä, koska nimihaku ei täsmää koodiin. ([#7])
- Haku kertoo montako merkkiä pitää vähintään syöttää ja ilmoittaa
  selkeästi, jos haulla ei löydy pysäkkejä. ([#7])

## [1.2.0] - 2026-05-09

### Lisätty
- Tietoja-ikkuna (About-modaali): tietosuoja, reaaliaikainen data, lähdekoodi
  ja lisenssit. Avataan ℹ️-napilla oikeassa yläkulmassa. ([#6])

### Muutettu
- Pysäkkihaku näyttää vain Tampereen pysäkit (rajapinta palauttaa muitakin).
- README:n tuotantokäännös-ohjeet selkeytetty; `npm run preview` ei aja PHP:tä. ([#1])

## [1.1.0] - 2026-05-09

### Muutettu
- Selkeytetty dokumentaatiota sovelluksen viemisestä PHP-tukevaan web-hotelliin.

### Korjattu
- Web-hotellin `config.php`-tiedoston sijainti ja ohjeistus: avain luetaan
  web-rootin yläpuolelta turvallisuuden vuoksi. ([#3])

## [1.0.0] - 2026-05-08

### Lisätty
- Ensimmäinen julkaisu: Tampereen Nysse-pysäkkien reaaliaikainen seuranta.
- Pysäkkihaku ja enintään 6 pysäkin tallennus selaimen `localStorage`:een.
- Reaaliaikaiset bussi- ja raitiovaunulähdöt 30 sekunnin pollingilla;
  polling pysähtyy kun välilehti ei ole näkyvissä (Page Visibility API).
- PHP-proxy Digitransit-rajapintaan — API-avain ei päädy selainbundleen.
- CORS-suojaus (`ALLOWED_ORIGIN`) ja ympäristömuuttuja-pohjainen konfiguraatio.
- Tietosuojailmoitus-banneri ja vaalea/tumma teema järjestelmäasetuksen mukaan.
- Docker-pohjainen web-hotellisimulaatio (`docker compose up`).

[Ei julkaistu]: https://github.com/jmkahko/paikallisLiikenne/compare/v1.6.0...HEAD
[1.6.0]: https://github.com/jmkahko/paikallisLiikenne/compare/v1.5...v1.6.0
[1.5.0]: https://github.com/jmkahko/paikallisLiikenne/compare/v1.4...v1.5
[1.4.0]: https://github.com/jmkahko/paikallisLiikenne/compare/v1.3...v1.4
[1.3.0]: https://github.com/jmkahko/paikallisLiikenne/compare/v1.2...v1.3
[1.2.0]: https://github.com/jmkahko/paikallisLiikenne/compare/v1.1...v1.2
[1.1.0]: https://github.com/jmkahko/paikallisLiikenne/compare/v1.0...v1.1
[1.0.0]: https://github.com/jmkahko/paikallisLiikenne/releases/tag/v1.0
[#1]: https://github.com/jmkahko/paikallisLiikenne/issues/1
[#4]: https://github.com/jmkahko/paikallisLiikenne/issues/4
[#5]: https://github.com/jmkahko/paikallisLiikenne/issues/5
[#9]: https://github.com/jmkahko/paikallisLiikenne/issues/9
[#7]: https://github.com/jmkahko/paikallisLiikenne/issues/7
[#8]: https://github.com/jmkahko/paikallisLiikenne/issues/8
[#3]: https://github.com/jmkahko/paikallisLiikenne/issues/3
[#6]: https://github.com/jmkahko/paikallisLiikenne/issues/6
[#16]: https://github.com/jmkahko/paikallisLiikenne/issues/16
[#19]: https://github.com/jmkahko/paikallisLiikenne/issues/19
[#24]: https://github.com/jmkahko/paikallisLiikenne/issues/24
[#25]: https://github.com/jmkahko/paikallisLiikenne/issues/25
[#27]: https://github.com/jmkahko/paikallisLiikenne/issues/27
[#28]: https://github.com/jmkahko/paikallisLiikenne/issues/28
[#29]: https://github.com/jmkahko/paikallisLiikenne/issues/29
[#33]: https://github.com/jmkahko/paikallisLiikenne/issues/33
[#34]: https://github.com/jmkahko/paikallisLiikenne/issues/34
[#35]: https://github.com/jmkahko/paikallisLiikenne/issues/35
[#40]: https://github.com/jmkahko/paikallisLiikenne/issues/40
[#42]: https://github.com/jmkahko/paikallisLiikenne/issues/42
[#43]: https://github.com/jmkahko/paikallisLiikenne/issues/43
[#44]: https://github.com/jmkahko/paikallisLiikenne/issues/44
[#45]: https://github.com/jmkahko/paikallisLiikenne/issues/45
