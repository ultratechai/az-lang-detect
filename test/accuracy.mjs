// node test/accuracy.mjs  -> accuracy on the synthetic test set (dev / holdout), per language
import { readFileSync } from 'node:fs'
import { detect } from '../index.mjs'
const data = JSON.parse(readFileSync(new URL('./samples.json', import.meta.url)))
for (const set of ['dev', 'holdout']) {
  const per = {}; let ok = 0; const miss = []
  for (const [want, text] of data[set]) {
    const got = detect(text)
    per[want] ??= [0, 0]; per[want][1]++
    if (got === want) { ok++; per[want][0]++ } else miss.push(`${want} -> ${got || '(none)'}: ${text}`)
  }
  console.log(`\n${set}: ${ok}/${data[set].length} = ${(100 * ok / data[set].length).toFixed(1)}%`)
  console.log(Object.entries(per).map(([l, [a, b]]) => `${l} ${a}/${b}`).join('  '))
  if (miss.length) console.log('misses:\n  ' + miss.join('\n  '))
}
