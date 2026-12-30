import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { createRequire } from 'node:module'
import { detect, detectAll, langOfPhone, pickLang, LANGS } from '../index.mjs'

const data = JSON.parse(readFileSync(new URL('./samples.json', import.meta.url)))
const acc = set => data[set].filter(([want, t]) => detect(t) === want).length / data[set].length

test('ESM and CJS builds export the same functions', () => {
  const cjs = createRequire(import.meta.url)('../index.cjs')
  assert.equal(cjs.detect, detect)
  assert.deepEqual(cjs.LANGS, LANGS)
})

test('Azerbaijani typed without ə ğ ı', () => {
  for (const t of ['fealiyyet göstermir', 'salam qiymet ne qederdir', 'sagolun bilmirem', 'zehmet olmasa unvani yazin'])
    assert.equal(detect(t), 'az', t)
})

test('Azerbaijani vs Turkish', () => {
  assert.equal(detect('Fəaliyyət göstərmirik'), 'az')
  assert.equal(detect('Merhaba, fiyat nedir?'), 'tr')
  assert.equal(detect('Randevu almak istiyorum'), 'tr')
  assert.equal(detect('yox, maraqlanmiram'), 'az')
})

test('scripts: Georgian, Kazakh, Ukrainian, Uzbek Cyrillic, Russian', () => {
  assert.equal(detect('გამარჯობა'), 'ka')
  assert.equal(detect('Сәлеметсіз бе, бағасы қанша?'), 'kk')
  assert.equal(detect('Дякую, будь ласка'), 'uk')
  assert.equal(detect('Манзилни юборинг, раҳмат'), 'uz')
  assert.equal(detect('Спасибо, не интересно'), 'ru')
})

test('unknown / empty input returns empty string', () => {
  assert.equal(detect(''), '')
  assert.equal(detect('   '), '')
  assert.equal(detect('👍'), '')
  assert.equal(detect('https://example.com'), '')
  assert.deepEqual(detectAll(''), [])
})

test('only option restricts candidates', () => {
  assert.equal(detect('olá quanto custa', { only: ['es', 'it'] }), 'it')
})

test('turkicHint flags an az/tr tie', () => {
  assert.equal(detect('çay', { turkicHint: true }), 'tr?')
  assert.equal(detect('çay'), '')
})

test('langOfPhone', () => {
  assert.equal(langOfPhone('994500000000'), 'az')
  assert.equal(langOfPhone('+90 532 000 00 00'), 'tr')
  assert.equal(langOfPhone('995555000000@s.whatsapp.net'), 'ka')
  assert.equal(langOfPhone('998900000000'), 'uz')
  assert.equal(langOfPhone('351910000000'), 'pt')
  assert.equal(langOfPhone('4915100000000'), 'de')
  assert.equal(langOfPhone('14155550100'), 'en')
  assert.equal(langOfPhone(''), '')
})

test('pickLang: message first, then history, lead, ours, phone, fallback', () => {
  assert.equal(pickLang([], 'Olá, quanto custa?', { pn: '994500000000' }), 'pt')   // text beats phone
  assert.equal(pickLang([{ text: 'Merhaba, fiyat nedir?' }], 'ok'), 'tr')         // history
  assert.equal(pickLang([], 'ok', { leadLang: 'de-DE' }), 'de')
  assert.equal(pickLang([], 'ok', { ours: ['Salam, necəsiniz?'], pn: '994500000000' }), 'az')
  assert.equal(pickLang([], 'ok', { ours: ['Salam, necəsiniz?'], pn: '4915100000000' }), 'de')   // our az text never forces az on a foreign number
  assert.equal(pickLang([], '👍', { pn: '998900000000' }), 'uz')
  assert.equal(pickLang([], '👍'), 'en')
  assert.equal(pickLang([], '👍', { fallback: 'az' }), 'az')
  assert.equal(pickLang([], 'çay', { pn: '905320000000' }), 'tr')                 // az/tr tie resolved by phone
  assert.equal(pickLang([], 'çay', { pn: '994500000000' }), 'az')
})

test('accuracy on the synthetic test set', () => {
  assert.equal(acc('dev'), 1)
  assert.ok(acc('holdout') >= 0.9, `holdout ${acc('holdout')}`)
})
