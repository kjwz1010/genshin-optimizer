import { execFileSync, execSync } from 'node:child_process'
import { cpSync, mkdirSync, rmSync, writeFileSync } from 'node:fs'
import { dirname, join, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../..')
const dist = join(root, 'dist/apps/frontend')
const out = join(root, 'dist/portable/GenshinOptimizer')
const app = join(out, 'app')
const exe = join(out, 'GenshinOptimizer.exe')
const csc = 'C:/Windows/Microsoft.NET/Framework64/v4.0.30319/csc.exe'

rmSync(dist, { recursive: true, force: true })
execSync('npx nx build frontend', { cwd: root, stdio: 'inherit' })
rmSync(out, { recursive: true, force: true })
mkdirSync(out, { recursive: true })
cpSync(dist, app, { recursive: true })

execFileSync(
  csc,
  [
    '-nologo',
    '-target:winexe',
    '-codepage:65001',
    `-out:${exe}`,
    `-win32icon:${join(root, 'apps/frontend/public/favicon.ico')}`,
    '-r:System.Windows.Forms.dll',
    '-r:System.Drawing.dll',
    'Launcher.cs',
  ],
  { cwd: join(root, 'tools/portable'), stdio: 'inherit' }
)

rmSync(join(out, 'debug.log'), { force: true })

writeFileSync(
  join(out, '启动说明.txt'),
  [
    'Genshin Optimizer 便携版',
    '',
    '1. 双击 GenshinOptimizer.exe。',
    '2. 程序会在本机启动静态服务，并自动用默认浏览器打开页面。',
    '3. 关闭启动器窗口即停止本地服务。',
    '',
    '- 不需要 Node.js，也不需要联网启动。',
    '- 端口默认 4200，被占用时自动顺延到 4201–4300。',
    '- 数据保存在浏览器本地存储/IndexedDB；清理站点数据会清空游戏数据。',
    '',
  ].join('\r\n'),
  'utf8'
)

execFileSync('powershell.exe', [
  '-NoProfile',
  '-Command',
  `Compress-Archive -Path '${out}' -DestinationPath '${out}.zip' -Force`,
])
console.log(`Portable package: ${out}`)
console.log(`Archive: ${out}.zip`)
