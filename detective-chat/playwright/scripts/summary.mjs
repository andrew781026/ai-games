// Builds a Markdown summary (with one screenshot per test) from Playwright's JSON report.
//
// Reads  playwright/results.json
// Writes playwright/summary-shots/<name>.png   (one screenshot per test)
//        playwright/summary.md                 (append this to $GITHUB_STEP_SUMMARY)
//
// Env:
//   IMAGE_BASE_URL  where summary-shots/ will be published, e.g.
//                   https://raw.githubusercontent.com/<owner>/<repo>/ci-screenshots/runs/<id>
//                   Leave empty when the images can't be published (e.g. a PR from a fork).
//   ARTIFACT_URL    optional link to the run's artifacts, shown in the footer.

import { copyFileSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { basename, dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = join(dirname(fileURLToPath(import.meta.url)), '..')
const resultsPath = join(root, 'results.json')
const shotsDir = join(root, 'summary-shots')
const summaryPath = join(root, 'summary.md')
const imageBase = (process.env.IMAGE_BASE_URL ?? '').replace(/\/$/, '')
const artifactUrl = process.env.ARTIFACT_URL ?? ''

rmSync(shotsDir, { recursive: true, force: true })
mkdirSync(shotsDir, { recursive: true })

if (!existsSync(resultsPath)) {
  writeFileSync(summaryPath, '## 🕵️ 偵探聊天室 · Playwright tests\n\nNo results found: the tests did not run.\n')
  console.log('No results.json; wrote an empty summary.')
  process.exit(0)
}

const report = JSON.parse(readFileSync(resultsPath, 'utf8'))

const ICONS = { expected: '✅', unexpected: '❌', flaky: '⚠️', skipped: '⏭️' }
const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 60)
const esc = (s) => s.replace(/\|/g, '\\|').replace(/</g, '&lt;').replace(/>/g, '&gt;')

/** Flatten nested suites into rows of { file, title, status, duration, screenshot }. */
function collect(suite, parents, rows) {
  const names = suite.title && !suite.title.endsWith('.ts') ? [...parents, suite.title] : parents
  for (const spec of suite.specs ?? []) {
    for (const test of spec.tests ?? []) {
      const last = test.results?.at(-1)
      const shot = last?.attachments?.find((a) => a.name === 'screenshot' && a.path)
      rows.push({
        file: basename(spec.file ?? suite.file ?? ''),
        title: [...names, spec.title].join(' › '),
        status: test.status,
        duration: last?.duration ?? 0,
        retries: (test.results?.length ?? 1) - 1,
        screenshot: shot?.path,
      })
    }
  }
  for (const child of suite.suites ?? []) collect(child, names, rows)
}

const rows = []
for (const s of report.suites ?? []) collect(s, [], rows)

// Copy screenshots under short, unique, URL-safe names.
const used = new Set()
for (const [i, r] of rows.entries()) {
  if (!r.screenshot || !existsSync(r.screenshot)) continue
  let name = `${String(i + 1).padStart(2, '0')}-${slug(r.file.replace(/\.spec\.ts$/, ''))}-${slug(r.title)}.png`
  while (used.has(name)) name = name.replace(/\.png$/, '-x.png')
  used.add(name)
  copyFileSync(r.screenshot, join(shotsDir, name))
  r.image = name
}

const count = (st) => rows.filter((r) => r.status === st).length
const passed = count('expected')
const failed = count('unexpected')
const flaky = count('flaky')
const skipped = count('skipped')
const seconds = ((report.stats?.duration ?? 0) / 1000).toFixed(1)

const lines = []
lines.push(`## ${failed ? '❌' : '✅'} 🕵️ 偵探聊天室 · Playwright tests`)
lines.push('')
lines.push(
  `**${passed} passed**` +
    (failed ? ` · **${failed} failed**` : '') +
    (flaky ? ` · ${flaky} flaky` : '') +
    (skipped ? ` · ${skipped} skipped` : '') +
    ` · ${rows.length} total · ${seconds}s`,
)
lines.push('')

// Group by spec file so each spec gets their own tables.
const files = [...new Set(rows.map((r) => r.file))]
for (const file of files) {
  lines.push(`### ${file}`)
  lines.push('')
  lines.push('| | Test | Time | Screenshot |')
  lines.push('|:-:|---|--:|:-:|')
  for (const r of rows.filter((x) => x.file === file)) {
    const icon = ICONS[r.status] ?? '❔'
    const time = `${(r.duration / 1000).toFixed(1)}s${r.retries ? ` (${r.retries} retr${r.retries > 1 ? 'ies' : 'y'})` : ''}`
    let img = '—'
    if (r.image && imageBase) {
      const url = `${imageBase}/${r.image}`
      img = `<a href="${url}"><img src="${url}" width="260" alt="${esc(r.title)}"></a>`
    } else if (r.image) {
      img = '_in artifact_'
    }
    lines.push(`| ${icon} | ${esc(r.title)} | ${time} | ${img} |`)
  }
  lines.push('')
}

if (!imageBase && used.size) {
  lines.push('> Screenshots couldn\'t be published for this run (for example, a pull request from a fork).')
  lines.push('> They are in the `playwright-report-detective-chat` artifact.')
  lines.push('')
}
if (artifactUrl) lines.push(`📦 Full HTML report and traces: [playwright-report-detective-chat artifact](${artifactUrl})`)

writeFileSync(summaryPath, lines.join('\n') + '\n')
console.log(`Summary: ${rows.length} tests, ${used.size} screenshots → ${summaryPath}`)
