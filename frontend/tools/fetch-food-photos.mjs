// Downloads one free photo per dish: the main photo of the dish's Wikipedia article
// (Vietnamese Wikipedia first, then English). Those photos live on Wikimedia Commons under
// free licenses (mostly CC BY / CC BY-SA), so CREDITS.md lists author + license for each.
// No API key needed, and it asks Wikipedia for 50 dishes at a time, so it does not hit rate limits.
//
// Usage (PowerShell, inside frontend/):   node tools/fetch-food-photos.mjs
// Saves frontend/public/images/foods/<slug>.jpg. Existing files are skipped:
// delete a wrong photo and run again, or replace it by hand.
import { writeFile, mkdir, access, readFile } from 'node:fs/promises'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

// dish name in our database → [Vietnamese Wikipedia title, English Wikipedia title]
const ARTICLES = {
  'Pho Bo': ['Phở', 'Pho'], 'Pho Ga': ['Phở', 'Pho'], 'Bun Bo Hue': ['Bún bò Huế', 'Bún bò Huế'], 'Bun Rieu': ['Bún riêu', 'Bún riêu'],
  'Bun Thit Nuong': ['Bún thịt nướng', 'Bún thịt nướng'], 'Bun Cha': ['Bún chả', 'Bún chả'], 'Bun Mam': ['Bún mắm', 'Bún mắm'], 'Bun Ca': ['Bún cá', 'Rice vermicelli'],
  'Bun Dau Mam Tom': ['Bún đậu mắm tôm', 'Bún đậu mắm tôm'], 'Banh Canh Cua': ['Bánh canh', 'Bánh canh'], 'Banh Canh Ca Loc': ['Bánh canh', 'Bánh canh'],
  'Hu Tieu Nam Vang': ['Hủ tiếu Nam Vang', 'Hủ tiếu'], 'Hu Tieu Mi': ['Hủ tiếu', 'Hủ tiếu'], 'Mi Quang': ['Mì Quảng', 'Mì Quảng'], 'Cao Lau': ['Cao lầu', 'Cao lầu'],
  'Com Tam': ['Cơm tấm', 'Cơm tấm'], 'Com Ga Hoi An': ['Cơm gà Hội An', 'Hainanese chicken rice'], 'Com Chien Duong Chau': ['Cơm chiên Dương Châu', 'Yangzhou fried rice'],
  'Com Rang Dua Bo': ['Cơm chiên', 'Fried rice'], 'Com Nieu': ['Cơm niêu', 'Claypot rice'], 'Com Hen': ['Cơm hến', 'Cơm hến'], 'Com Suon': ['Cơm tấm', 'Cơm tấm'],
  'Banh Mi Thit': ['Bánh mì Việt Nam', 'Bánh mì'], 'Banh Mi Xiu Mai': ['Xíu mại', 'Bánh mì'], 'Banh Mi Cha Ca': ['Bánh mì Việt Nam', 'Bánh mì'],
  'Banh Xeo': ['Bánh xèo', 'Bánh xèo'], 'Banh Khot': ['Bánh khọt', 'Bánh khọt'], 'Banh Cuon': ['Bánh cuốn', 'Bánh cuốn'], 'Banh Uot': ['Bánh ướt', 'Bánh cuốn'],
  'Banh Beo': ['Bánh bèo', 'Bánh bèo'], 'Banh Nam': ['Bánh nậm', 'Bánh nậm'], 'Banh Bot Loc': ['Bánh bột lọc', 'Bánh bột lọc'], 'Banh Can': ['Bánh căn', 'Bánh căn'],
  'Banh Duc': ['Bánh đúc', 'Bánh đúc'], 'Goi Cuon': ['Gỏi cuốn', 'Gỏi cuốn'], 'Cha Gio': ['Chả giò', 'Chả giò'], 'Nem Nuong': ['Nem nướng', 'Nem nướng'],
  'Goi Ga': ['Gỏi gà', 'Gỏi'], 'Goi Ngo Sen': ['Gỏi ngó sen', 'Gỏi'], 'Thit Kho Trung': ['Thịt kho tàu', 'Thịt kho'], 'Ca Kho To': ['Cá kho tộ', 'Cá kho'],
  'Canh Chua Ca': ['Canh chua', 'Canh chua'], 'Ca Loc Nuong': ['Cá lóc nướng trui', 'Channa striata'], 'Ga Nuong': ['Gà nướng', 'Barbecue chicken'],
  'Ga Kho Gung': ['Gà kho gừng', 'Kho (cooking technique)'], 'Bo Luc Lac': ['Bò lúc lắc', 'Shaking beef'], 'Bo Kho': ['Bò kho', 'Bò kho'],
  'Cha Ca La Vong': ['Chả cá Lã Vọng', 'Chả cá'], 'Lau Thai': ['Lẩu Thái', 'Tom yum'], 'Lau Ca Keo': ['Lẩu cá kèo', 'Hot pot'],
  'Hamburger': [null, 'Hamburger'], 'Cheeseburger': [null, 'Cheeseburger'], 'Hot Dog': [null, 'Hot dog'], 'Fried Chicken': [null, 'Fried chicken'],
  'Buffalo Wings': [null, 'Buffalo wing'], 'Mac and Cheese': [null, 'Macaroni and cheese'], 'BBQ Ribs': [null, 'Spare ribs'], 'Clam Chowder': [null, 'Clam chowder'],
  'Pancakes': [null, 'Pancake'], 'Apple Pie': [null, 'Apple pie'], 'Croissant': [null, 'Croissant'], 'Baguette': [null, 'Baguette'], 'Ratatouille': [null, 'Ratatouille'],
  'Coq au Vin': [null, 'Coq au vin'], 'Beef Bourguignon': [null, 'Beef bourguignon'], 'Quiche Lorraine': [null, 'Quiche'], 'Crepe': [null, 'Crêpe'],
  'French Onion Soup': [null, 'French onion soup'], 'Escargots': [null, 'Escargot'], 'Duck Confit': [null, 'Duck confit'], 'Sushi': [null, 'Sushi'],
  'Sashimi': [null, 'Sashimi'], 'Ramen': [null, 'Ramen'], 'Udon': [null, 'Udon'], 'Soba': [null, 'Soba'], 'Tempura': [null, 'Tempura'], 'Tonkatsu': [null, 'Tonkatsu'],
  'Yakitori': [null, 'Yakitori'], 'Okonomiyaki': [null, 'Okonomiyaki'], 'Takoyaki': [null, 'Takoyaki'], 'Pizza Margherita': [null, 'Pizza Margherita'],
  'Spaghetti Carbonara': [null, 'Carbonara'], 'Lasagna': [null, 'Lasagna'], 'Risotto': [null, 'Risotto'], 'Ravioli': [null, 'Ravioli'], 'Gnocchi': [null, 'Gnocchi'],
  'Fettuccine Alfredo': [null, 'Fettuccine Alfredo'], 'Bruschetta': [null, 'Bruschetta'], 'Tiramisu': [null, 'Tiramisu'], 'Panna Cotta': [null, 'Panna cotta'],
  'Bibimbap': [null, 'Bibimbap'], 'Kimchi Fried Rice': [null, 'Kimchi fried rice'], 'Tteokbokki': [null, 'Tteok-bokki'], 'Korean Fried Chicken': [null, 'Korean fried chicken'],
  'Bulgogi': [null, 'Bulgogi'], 'Galbi': [null, 'Galbi'], 'Japchae': [null, 'Japchae'], 'Kimchi Jjigae': [null, 'Kimchi-jjigae'], 'Sundubu Jjigae': [null, 'Sundubu-jjigae'],
  'Kimbap': [null, 'Gimbap'],
  // street snacks added later
  'Banh Trang Tron': ['Bánh tráng trộn', 'Bánh tráng'], 'Banh Trang Nuong': ['Bánh tráng nướng', 'Bánh tráng'], 'Bot Chien': ['Bột chiên', 'Fried radish cake'],
  'Ca Vien Chien': ['Cá viên chiên', 'Fish ball'], 'Nem Chua Ran': ['Nem chua', 'Nem chua'], 'Bo Bia': ['Bò bía', 'Popiah'], 'Bap Xao': ['Bắp xào', 'Corn'],
  'Xoi Man': ['Xôi', 'Xôi'], 'Oc Xao Me': ['Ốc', 'Snail'], 'Che Ba Mau': ['Chè ba màu', 'Chè'], 'Banh Flan': ['Bánh flan', 'Crème caramel'],
  'Khoai Lang Nuong': ['Khoai lang nướng', 'Sweet potato'],
}

const here = dirname(fileURLToPath(import.meta.url))
const out = join(here, '..', 'public', 'images', 'foods')
const HEADERS = { 'User-Agent': 'FoodDecisionStudentProject/1.0 (UIT course project)' }
const slug = name => name.toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, '').replace(/đ/g, 'd').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
const exists = path => access(path).then(() => true, () => false)
const wait = ms => new Promise(resolve => setTimeout(resolve, ms))
const strip = html => String(html || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim()

// GET with polite retries when Wikimedia says "too many requests".
async function get(url, asJson = true) {
  for (let attempt = 0; attempt < 5; attempt++) {
    const res = await fetch(url, { headers: HEADERS })
    if (res.status === 429) { console.log('  (Wikimedia asks us to slow down, waiting 20 s…)'); await wait(20000); continue }
    if (!res.ok) throw new Error(`HTTP ${res.status}`)
    return asJson ? res.json() : Buffer.from(await res.arrayBuffer())
  }
  throw new Error('still rate-limited, try again in a few minutes')
}

// Ask one Wikipedia for the lead photo of up to 50 articles at once.
async function leadImages(lang, titles) {
  const found = new Map()
  const unique = [...new Set(titles.filter(Boolean))]
  for (let i = 0; i < unique.length; i += 50) {
    const batch = unique.slice(i, i + 50)
    const data = await get(`https://${lang}.wikipedia.org/w/api.php?action=query&format=json&redirects=1&prop=pageimages&piprop=thumbnail|name&pithumbsize=640&titles=${encodeURIComponent(batch.join('|'))}`)
    const alias = new Map()
    for (const r of [...(data.query?.normalized || []), ...(data.query?.redirects || [])]) alias.set(r.to, [...(alias.get(r.from) || [r.from]), r.from])
    for (const page of Object.values(data.query?.pages || {})) {
      if (!page.thumbnail) continue
      const info = { src: page.thumbnail.source, file: page.pageimage, article: `https://${lang}.wikipedia.org/wiki/${encodeURIComponent(page.title)}` }
      for (const t of [page.title, ...(alias.get(page.title) || [])]) found.set(t, info)
    }
    // a second pass maps chained normalised → redirected titles back to what we asked
    for (const t of batch) if (!found.has(t)) for (const [to, froms] of alias) if (froms.includes(t) && found.has(to)) found.set(t, found.get(to))
    await wait(500)
  }
  return found
}

// Author + license of each photo, from Commons (50 files per request).
async function credits(files) {
  const map = new Map()
  const unique = [...new Set(files)]
  for (let i = 0; i < unique.length; i += 50) {
    const batch = unique.slice(i, i + 50).map(f => `File:${f}`)
    const data = await get(`https://commons.wikimedia.org/w/api.php?action=query&format=json&prop=imageinfo&iiprop=extmetadata&titles=${encodeURIComponent(batch.join('|'))}`)
    for (const page of Object.values(data.query?.pages || {})) {
      const meta = page.imageinfo?.[0]?.extmetadata || {}
      map.set(page.title.replace(/^File:/, '').replace(/ /g, '_'), { author: strip(meta.Artist?.value) || 'unknown', license: strip(meta.LicenseShortName?.value) || 'see source' })
    }
    await wait(500)
  }
  return map
}

let names
try { names = (await (await fetch('http://localhost:3000/api/foods')).json()).data.map(f => f.name) }
catch { names = JSON.parse(await readFile(join(here, '..', '..', 'backend', 'src', 'data', 'food-metadata.json'), 'utf8')).map(f => f.name) }
console.log(`${names.length} dishes. Asking Wikipedia for photos…`)

const vi = await leadImages('vi', names.map(n => ARTICLES[n]?.[0]))
const en = await leadImages('en', names.map(n => ARTICLES[n]?.[1] ?? n))
await mkdir(out, { recursive: true })

const picked = []
const missing = []
for (const name of names) {
  const [viTitle, enTitle] = ARTICLES[name] || [null, name]
  const hit = (viTitle && vi.get(viTitle)) || en.get(enTitle ?? name)
  if (hit) picked.push({ name, ...hit }); else missing.push(name)
}
const who = await credits(picked.map(p => p.file))

let saved = 0, skipped = 0
const lines = []
for (const p of picked) {
  const file = join(out, `${slug(p.name)}.jpg`)
  if (await exists(file)) { skipped++; continue }
  try {
    await writeFile(file, await get(p.src, false))
    const c = who.get(p.file) || { author: 'unknown', license: 'see source' }
    lines.push(`| ${p.name} | ${c.author} | ${c.license} | [Commons](https://commons.wikimedia.org/wiki/File:${encodeURIComponent(p.file)}) |`)
    saved++
    console.log(`+ ${p.name} → ${slug(p.name)}.jpg`)
  } catch (error) { console.error(`! ${p.name}: ${error.message}`) }
  await wait(250)
}
if (lines.length) {
  const path = join(out, 'CREDITS.md')
  const head = (await exists(path)) ? '' : '# Dish photo credits\n\nLead photos of Wikipedia articles, hosted on Wikimedia Commons under the license shown.\n\n| Dish | Author | License | Source |\n| --- | --- | --- | --- |\n'
  await writeFile(path, head + lines.join('\n') + '\n', { flag: 'a' })
}
console.log(`\nDone: ${saved} saved, ${skipped} already there, ${missing.length} without a photo.`)
if (missing.length) console.log('Without a photo:', missing.join(', '))
console.log('Some dishes share a photo (e.g. Pho Bo and Pho Ga). Check the Library and replace any you dislike.')
