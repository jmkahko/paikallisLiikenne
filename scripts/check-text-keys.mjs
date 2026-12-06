#!/usr/bin/env node
// Tarkistaa, että jokainen koodissa käytetty tekstiavain löytyy tietokannan
// tekstitiedostoista (issue #33). Muuten sovelluksessa näkyy avain tekstin
// sijaan (esim. stopCard.remove). Avaimen pitää löytyä:
//   - db/02-texts-fi.sql: avain (ui_text_key) ja suomenkielinen teksti (ui_text, 'fi')
//   - db/03-texts-en.sql: englanninkielinen käännös (ui_text, 'en')
//
// Avaimet etsitään src/-kansion merkkijonoliteraaleista (kommentit ohitetaan),
// joten myös epäsuorat käytöt löytyvät: SEVERITY_KEY-taulukot ja
// t(ehto ? 'a.b' : 'a.c'). Avaimeksi tulkitaan literaali muotoa ryhmä.avain,
// jonka ryhmä on tunnettu (SQL-tiedostoissa tai jossain suorassa t('…')-
// kutsussa). Dynaamisesta avaimesta t(`common.mode.${x}`) tarkistetaan, että
// etuliitteellä (common.mode.) löytyy avaimia ja jokaisella on avain, suomi ja
// englanti. Koodin arvolistaa (esim. MODES) ei verrata tiedostoihin.
//
// Ajo: npm run check:texts. Ei riippuvuuksia. GitHub Actionsissa virheet
// näkyvät myös PR:n tiedostonäkymässä (::error-annotaatiot).

import { readFileSync, readdirSync } from 'node:fs'
import { join, relative } from 'node:path'
import { fileURLToPath } from 'node:url'

const ROOT = fileURLToPath(new URL('..', import.meta.url))
const SRC_DIR = join(ROOT, 'src')
const FI_SQL = 'db/02-texts-fi.sql'
const EN_SQL = 'db/03-texts-en.sql'
const SOURCE_EXT = /\.(jsx?|mjs)$/

// Literaali, joka näyttää tekstiavaimelta: 'ryhmä.avain' tai 'ryhmä.osa.avain'.
const KEY_LITERAL_RE = /(['"`])([a-z][A-Za-z0-9]*(?:\.[\w-]+)+)\1/g
// Suora kutsu t('…') (myös ilman pistettä, jotta virheellinen avain huomataan).
const DIRECT_CALL_RE = /\bt\(\s*(['"`])([^'"`$\n]+)\1/g
// Dynaaminen kutsu t(`etuliite${…}`).
const DYNAMIC_CALL_RE = /\bt\(\s*`([^`$]*)\$\{/g

// SQL-rivit ovat muotoa ('common', 'close', …) taulussa ui_text_key ja
// ('fi', 'common', 'close', …) taulussa ui_text. Taulun kertoo edeltävä
// INSERT INTO -lause. Jokainen rivi alkaa omalta riviltään.
function readSql(file) {
  const keys = new Set()
  const texts = {} // kieli → Set('ryhmä.avain')
  let table = null
  for (const line of readFileSync(join(ROOT, file), 'utf8').split('\n')) {
    const insert = line.match(/^\s*INSERT\s+INTO\s+(\w+)/i)
    if (insert) {
      table = insert[1]
      continue
    }
    if (table === 'ui_text_key') {
      const row = line.match(/^\s*\(\s*'([^']+)'\s*,\s*'([^']+)'/)
      if (row) keys.add(`${row[1]}.${row[2]}`)
    } else if (table === 'ui_text') {
      const row = line.match(/^\s*\(\s*'([^']+)'\s*,\s*'([^']+)'\s*,\s*'([^']+)'/)
      if (row) (texts[row[1]] ??= new Set()).add(`${row[2]}.${row[3]}`)
    }
  }
  return { keys, texts }
}

function sourceFiles(dir) {
  return readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name)
    if (entry.isDirectory()) return sourceFiles(path)
    return SOURCE_EXT.test(entry.name) ? [path] : []
  })
}

// Poistaa kommentit niin, että rivinumerot säilyvät. Rivikommentiksi ei
// tulkita osoitteen // -merkkejä (https://).
function stripComments(code) {
  return code
    .replace(/\/\*[\s\S]*?\*\//g, (block) => block.replace(/[^\n]/g, ' '))
    .replace(/(^|[^:\\])\/\/.*$/gm, '$1')
}

function lineAt(code, index) {
  return code.slice(0, index).split('\n').length
}

// Kerää koodista kaikki avainehdokkaat sijainteineen.
function scanSources() {
  const literals = [] // { key, file, line, direct }
  const dynamics = [] // { prefix, file, line }
  for (const path of sourceFiles(SRC_DIR)) {
    const file = relative(ROOT, path)
    const code = stripComments(readFileSync(path, 'utf8'))
    for (const m of code.matchAll(DIRECT_CALL_RE)) {
      literals.push({ key: m[2], file, line: lineAt(code, m.index), direct: true })
    }
    for (const m of code.matchAll(KEY_LITERAL_RE)) {
      literals.push({ key: m[2], file, line: lineAt(code, m.index), direct: false })
    }
    for (const m of code.matchAll(DYNAMIC_CALL_RE)) {
      dynamics.push({ prefix: m[1], file, line: lineAt(code, m.index) })
    }
  }
  return { literals, dynamics }
}

const fi = readSql(FI_SQL)
const en = readSql(EN_SQL)
const sources = [
  { name: `${FI_SQL}: ui_text_key`, keys: fi.keys },
  { name: `${FI_SQL}: ui_text 'fi'`, keys: fi.texts.fi ?? new Set() },
  { name: `${EN_SQL}: ui_text 'en'`, keys: en.texts.en ?? new Set() },
]

const { literals, dynamics } = scanSources()
const groups = new Set([...fi.keys].map((key) => key.split('.')[0]))
for (const { key, direct } of literals) if (direct) groups.add(key.split('.')[0])

const errors = []
const seen = new Set()
const checked = new Set()
for (const { key, file, line, direct } of literals) {
  if (!direct && !groups.has(key.split('.')[0])) continue // ei tekstiavain
  const where = `${file}:${line}:${key}`
  if (seen.has(where)) continue // sama kohta sekä suorana että literaalina
  seen.add(where)
  checked.add(key)
  if (!key.includes('.')) {
    errors.push({ file, line, message: `Avain '${key}' ei ole muotoa ryhmä.avain` })
    continue
  }
  const missing = sources.filter((s) => !s.keys.has(key)).map((s) => s.name)
  if (missing.length) {
    errors.push({ file, line, message: `Avain '${key}' puuttuu: ${missing.join(', ')}` })
  }
}
// Dynaamisen avaimen koko perhe (kaikki etuliitteen avaimet) pitää löytyä
// jokaisesta lähteestä, koska koodista ei näe, mitkä niistä käytetään.
for (const { prefix, file, line } of dynamics) {
  const family = new Set(sources.flatMap((s) => [...s.keys].filter((key) => key.startsWith(prefix))))
  if (!family.size) {
    errors.push({ file, line, message: `Ei yhtään avainta etuliitteellä '${prefix}'` })
    continue
  }
  for (const key of family) {
    const missing = sources.filter((s) => !s.keys.has(key)).map((s) => s.name)
    if (missing.length) {
      errors.push({ file, line, message: `Avain '${key}' (t(\`${prefix}…\`)) puuttuu: ${missing.join(', ')}` })
    }
  }
}

const inActions = process.env.GITHUB_ACTIONS === 'true'
for (const { file, line, message } of errors) {
  console.error(`${file}:${line}: ${message}`)
  if (inActions) console.log(`::error file=${file},line=${line},title=Tekstiavain::${message}`)
}

const dynamicNote = dynamics.length
  ? `, ${dynamics.length} dynaamista (etuliitteen mukaan: ${[...new Set(dynamics.map((d) => d.prefix + '…'))].join(', ')})`
  : ''
if (errors.length) {
  console.error(`\n${errors.length} virhettä. Lisää avain ja teksti tiedostoon ${FI_SQL} ja käännös tiedostoon ${EN_SQL}.`)
  process.exit(1)
}
console.log(`Tekstiavaimet kunnossa: ${checked.size} avainta${dynamicNote}.`)
