// Checks the Oracle's wish reader (src/oracleWords.js). Run: node tools/check-oracle-words.mjs
import { readWish } from '../src/oracleWords.js'
const cases = [
  ['something soupy, a bit spicy, not too full, under 60k', { budget: 60000, categories: ['noodle-soup'], spicy: 1, fullness: 1 }],
  ['Phở hoặc cơm, không cay, đói lắm, 100 nghìn', { budget: 100000, categories: ['noodle-soup', 'rice'], spicy: 0, fullness: 3 }],
  ['hot pot with friends, 200.000đ', { budget: 200000, categories: ['hotpot-grill'], spicy: null, fullness: null }],
  ['very spicy street food', { budget: null, categories: ['street-snack'], spicy: 2, fullness: null }],
  ['an vat nhe nhe 30k', { budget: 30000, categories: ['street-snack'], spicy: null, fullness: 1 }],
  ['burger, starving, 5k', { budget: 20000, categories: ['fast-food'], spicy: null, fullness: 3 }],
  ['for 2 people, mild', { budget: null, categories: [], spicy: 1, fullness: null }],
  ['xyz', { budget: null, categories: [], spicy: null, fullness: null }],
  ['bánh mì cay', { budget: null, categories: ['fast-food'], spicy: 2, fullness: null }],
]
cases.push(['under 60.000 vnd, light', { budget: 60000, categories: [], spicy: null, fullness: 1 }], ['nước lẩu cay 150k', { budget: 150000, categories: ['hotpot-grill'], spicy: 2, fullness: null }])
let bad = 0
for (const [input, want] of cases) { const got = readWish(input); const ok = JSON.stringify(got) === JSON.stringify(want); if (!ok) bad++; console.log(ok ? 'ok  ' : 'FAIL', input, ok ? '' : JSON.stringify(got)) }
console.log(bad ? `${bad} failed` : 'all passed'); if (bad) process.exitCode = 1
