# az-lang-detect

[![tests](https://github.com/ultratechai/az-lang-detect/actions/workflows/ci.yml/badge.svg)](https://github.com/ultratechai/az-lang-detect/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg)](LICENSE)

Tiny, dependency-free JavaScript language guesser for **short chat messages** (WhatsApp, Instagram DM, support chat),
built for one hard case: **Azerbaijani typed on a Latin keyboard without ə / ğ / ı** (`fealiyyet göstermir`,
`salam qiymet ne qederdir`) and telling it apart from **Turkish**.

Languages: `az` `tr` `ru` `uk` `kk` `uz` `ka` `en` `pt` `es` `fr` `de` `it`. ESM + CommonJS, TypeScript types, ~12 KB, Node 18+ and browsers.

We extracted it from the reply-language logic of our own chat assistant (UltraTechAI OÜ, Estonia),
used for salon bookings on [BeautyBooks](https://beautybooks.net/?utm_source=github&utm_medium=readme&utm_campaign=az-lang-detect).

## Install

```bash
npm install github:ultratechai/az-lang-detect
```

npm: coming (not published to the npm registry yet).

## Use

```js
import { detect, detectAll, langOfPhone, pickLang } from 'az-lang-detect'   // or: const { detect } = require('az-lang-detect')

detect('fealiyyet göstermir')          // 'az'
detect('Merhaba, fiyat nedir?')        // 'tr'
detect('Сәлеметсіз бе, бағасы қанша?') // 'kk'
detect('Assalomu alaykum, narxi qancha?') // 'uz'
detect('გამარჯობა')                    // 'ka'
detect('👍')                           // ''  (unsure -> empty string, never a wild guess)

detectAll('salam qiymet nedir')        // [{ lang: 'az', score: 2.5 }]
detect('çay', { turkicHint: true })    // 'tr?'  Turkic letters, but az/tr is a tie
detect('olá quanto custa', { only: ['es', 'it'] })

langOfPhone('+994 50 000 00 00')       // 'az'  (country code -> likely language, a weak hint)

// reply language for a conversation:
// last message -> all their messages -> lead language -> our own last messages -> phone code -> fallback
pickLang([{ mine: false, text: 'Olá' }], 'quanto custa?', { pn: '351910000000', fallback: 'en' })   // 'pt'
```

`pickLang` never forces `az` on a foreign number just because *we* wrote to that person in Azerbaijani before.

## How it works

Rules, not a model: script checks (Georgian, Kazakh/Ukrainian/Uzbek Cyrillic letters, `ə`, `o'`/`g'`, `ñ`, `ã`, `ß`…),
short word lists of frequent chat words per language, and word endings that differ between Azerbaijani and Turkish
(`-mır/-mir` *göstərmir* vs `-ıyor` *göstermiyor*, `-ıram/-irəm` *edirəm*, `q`/`x` which Turkish does not use).
When the top two languages tie, it returns `''` instead of guessing.

## Accuracy (honest version)

Measured **only** on the small synthetic test set in [`test/samples.json`](test/samples.json) (sentences written by us,
not real customer messages). `dev` was used while writing the rules; `holdout` was written before the first run and
not used to change the rules. Run it yourself: `npm run accuracy`.

| set | sentences | correct |
|---|---|---|
| dev | 60 | 60 (100 %) — tuned on it, so this number says little |
| holdout | 40 | 39 (97.5 %) — missed one Turkish sentence (returned `''`) |

40 sentences is a small sample: expect lower accuracy on real traffic, especially for mixed-language messages,
one-word replies (`ok`, `yes`, `salam` is used in several languages) and languages outside the list (they return `''` or a near neighbour).

For context only: [franc](https://github.com/wooorm/franc) 6.2.0 with default settings (all languages, min length 10)
got 24/60 (dev) and 15/40 (holdout) on the same sentences, 4/24 for Azerbaijani. That is not a fair benchmark —
franc is a general n-gram detector for 180+ languages and longer texts, and much better than this package outside short chats.

## How it differs from other detectors

- [franc](https://github.com/wooorm/franc), [tinyld](https://github.com/komodojp/tinyld), [ELD](https://github.com/nitotm/efficient-language-detector-js),
  [lingua](https://github.com/pemistahl/lingua-rs) cover many languages with statistical models. az-lang-detect covers 13,
  aimed at chat replies in the Caucasus / Central Asia / Turkey region, and handles ASCII-typed Azerbaijani with explicit rules.
- It returns `''` when unsure, and adds `langOfPhone` + `pickLang` to choose a reply language from a whole conversation.
- Tiny and readable: one file, no data downloads.

## Test

```bash
node --test
npm run accuracy
```

## License

MIT © 2026 UltraTechAI OÜ.

---
*AZ:* Qısa mesajların dilini təyin edir; ə/ğ/ı olmadan yazılmış azərbaycanca da daxil. ·
*RU:* Определяет язык коротких сообщений, включая азербайджанский без ə/ğ/ı.
