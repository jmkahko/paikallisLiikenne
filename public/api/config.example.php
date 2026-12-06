<?php
/**
 * Web-hotelli-julkaisua varten:
 *   1) Kopioi tämä tiedosto nimellä `config.php` palvelimelle
 *      web-rootin yläpuolelle (esim. `/home/käyttäjä/config.php`, eli
 *      `public_html`:n viereen). Tämä on suositeltu paikka: tiedostoa ei
 *      voi ladata selaimella edes palvelimen väärien asetusten vuoksi.
 *      Jos hosting ei salli tätä, sijoita se samaan kansioon kuin
 *      digitransit.php (`public_html/api/config.php`) — silloin `.htaccess`
 *      estää sen suoran latauksen.
 *   2) Korvaa alla olevat arvot omillasi.
 *
 * `config.php` on `.gitignore`:ssa eikä saa päätyä git-versionhallintaan.
 *
 * Vaihtoehtoinen tapa (suositeltu Dockerille tai modernille hostingille):
 * aseta ympäristömuuttujat DIGITRANSIT_API_KEY, DIGITRANSIT_ENDPOINT,
 * ALLOWED_ORIGIN, DB_HOST, DB_NAME, DB_USER ja DB_PASSWORD palvelimelle.
 * Ympäristömuuttuja voittaa config.php:n arvon.
 */
return [
    'digitransit_api_key' => 'aseta-oikea-avain-tahan',

    // Sallittu origin (CORS): sivustosi osoite protokollan kanssa (https://).
    // www-osoite on eri origin kuin osoite ilman www:tä — jos sivusto avautuu
    // molemmilla, luettele molemmat pilkulla erotettuina.
    // Esim. 'https://minunsivuni.fi,https://www.minunsivuni.fi'
    // Aseta aina tuotannossa. Tyhjä arvo kytkee origin-tarkistuksen pois.
    'allowed_origin' => '',

    // Digitransitin GraphQL-rajapinnan osoite (Waltti/Tampere).
    // Muuta vain jos käytät eri endpointtia.
    'digitransit_endpoint' => 'https://api.digitransit.fi/routing/v2/waltti/gtfs/v1/',

    // MySQL-tietokanta käyttöliittymän teksteille (api/texts.php).
    // Luo tietokanta ja käyttäjä hostingin hallintapaneelissa ja tuo
    // db/01-schema.sql, db/02-texts-fi.sql ja db/03-texts-en.sql
    // phpMyAdminilla. Käyttäjälle riittää SELECT-oikeus. Palvelin on
    // web-hotellissa yleensä 'localhost'.
    'db_host'     => 'localhost',
    'db_name'     => 'aseta-tietokannan-nimi',
    'db_user'     => 'aseta-kayttajatunnus',
    // Salasanan jokainen ' kirjoitetaan muodossa \' ja jokainen \ muodossa \\
    // (esim. ab'c\d → 'ab\'c\\d'). Muuten tiedosto rikkoutuu (HTTP 500) tai
    // kannalle lähtee väärä salasana. Helpointa on valita salasana ilman niitä.
    'db_password' => 'aseta-salasana',
];
