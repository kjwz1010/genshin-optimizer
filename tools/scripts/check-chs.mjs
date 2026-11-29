import fs from 'node:fs'
import path from 'node:path'

// Reports missing simplified-chinese (chs) translation keys after pulling upstream.
// Usage: node tools/scripts/check-chs.mjs

const roots = [
  ['gi', 'libs/gi/localization/assets/locales'],
  ['common', 'libs/common/localization/assets/locales'],
]

function leafKeys(obj, prefix = '', out = []) {
  for (const key in obj) {
    const value = obj[key]
    const fullKey = prefix ? `${prefix}.${key}` : key
    if (value && typeof value === 'object') leafKeys(value, fullKey, out)
    else out.push(fullKey)
  }
  return out
}

function readJson(file) {
  return JSON.parse(fs.readFileSync(file, 'utf8'))
}

const report = { gi: [], common: [] }

for (const [label, root] of roots) {
  const enDir = path.join(root, 'en')
  const chsDir = path.join(root, 'chs')
  if (!fs.existsSync(enDir)) continue
  for (const file of fs
    .readdirSync(enDir)
    .filter((f) => f.endsWith('.json'))
    .sort()) {
    const en = readJson(path.join(enDir, file))
    let chs = null
    try {
      chs = readJson(path.join(chsDir, file))
    } catch {
      chs = null
    }
    const chsKeys = new Set(chs ? leafKeys(chs) : [])
    const missing = leafKeys(en).filter((k) => !chsKeys.has(k))
    if (missing.length) report[label].push({ file, missing })
  }
}

function summarize(label) {
  const items = report[label]
  if (!items.length) {
    console.log(`[${label}] OK`)
    return 0
  }
  const total = items.reduce((sum, item) => sum + item.missing.length, 0)
  const newFiles = items.filter((item) => item.missing.length > 0 && !item.file.startsWith('char_') && !item.file.startsWith('weapon_'))
  const chars = items.filter((item) => item.file.startsWith('char_'))
  const weapons = items.filter((item) => item.file.startsWith('weapon_'))
  console.log(`[${label}] ${items.length} 个文件缺 ${total} 个中文键`)
  if (newFiles.length)
    console.log(
      `  界面文案: ${newFiles.map((i) => `${i.file}(${i.missing.length})`).join(', ')}`
    )
  if (chars.length) console.log(`  角色: ${chars.map((i) => i.file).join(', ')}`)
  if (weapons.length) console.log(`  武器: ${weapons.map((i) => i.file).join(', ')}`)
  return total
}

console.log('== 简体中文语言包检查 ==')
const total = roots.reduce((sum, [label]) => sum + summarize(label), 0)

if (total) {
  const tmpDir = 'tmp'
  fs.mkdirSync(tmpDir, { recursive: true })
  const outFile = path.join(tmpDir, 'chs-missing.json')
  fs.writeFileSync(outFile, JSON.stringify(report, null, 2) + '\n')
  console.log(`\n共缺 ${total} 个键，明细已写入 ${outFile}`)
  console.log('把该文件交给助手即可补齐翻译。')
  process.exitCode = 2
} else {
  console.log('\n中文语言包完整。')
}
