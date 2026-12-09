#!/usr/bin/env node
/**
 * Deterministic checks for the panel's search, run against the shipped
 * `client.js` source text: no bundler, no DOM, no browser.
 *
 * The data block and the three search helpers are evaluated on their own, so a
 * regression in ranking, term splitting, or word boundaries fails here instead
 * of showing up as an empty panel in the running app.
 */
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const here = dirname(fileURLToPath(import.meta.url))
const source = readFileSync(join(here, '..', 'client.js'), 'utf8')

const start = source.indexOf('const en = {')
const end = source.indexOf('const STYLE = `')
assert.ok(start > 0, 'client.js no longer starts the dictionary block with "const en = {"')
assert.ok(end > start, 'client.js no longer ends the data block with "const STYLE = `"')

const block = source.slice(start, end)
const { METHODS, SEARCH_INDEX, queryTerms, termHits } = new Function(
  block + '; return { METHODS, SEARCH_INDEX, queryTerms, termHits }',
)()

const search = (raw, stage = 'all') => {
  const terms = queryTerms(raw)
  return SEARCH_INDEX
    .filter(entry => stage === 'all' || entry.method.stage === stage)
    .map(entry => ({
      id: entry.method.id,
      score: terms.length === 0
        ? 0
        : terms.reduce((total, term) => total
          + (termHits(entry.label, term) ? 2 : 0)
          + (termHits(entry.body, term) ? 1 : 0), 0),
    }))
    .filter(entry => terms.length === 0 || entry.score > 0)
    .sort((left, right) => terms.length === 0 ? 0 : right.score - left.score)
    .map(entry => entry.id)
}

/** [query, stage, assertion, description] */
const CASES = [
  ['它说做完了但我没法确认', 'all', hit => hit[0] === 'p10', 'a whole situation sentence ranks the evidence prompt first'],
  ['我想让它别敷衍', 'all', hit => hit.includes('p01'), 'another situation phrase still finds something'],
  ['性能', 'all', hit => hit.length === 1 && hit[0] === 'p06', 'a single topic word returns its own card only'],
  ['benchmark', 'all', hit => hit.includes('p06'), 'a Latin word inside a Chinese prompt matches'],
  ['验收', 'all', hit => hit.length === 4 && ['p10', 'p11', 'p12'].every(id => hit.includes(id)), 'the stage label finds its group'],
  ['沉淀', 'all', hit => hit[0] === 'p13', 'a stage word with two members ranks the title hit first'],
  ['review', 'all', hit => hit.includes('p11') && hit.includes('p14'), 'English hits the English prompts'],
  ['测试', 'all', hit => hit[0] === 'p08', 'title hits outrank body mentions'],
  ['快', 'all', hit => hit.length === 1 && hit[0] === 'p06', 'a single CJK character still searches'],
  ['', 'all', hit => hit.length === METHODS.length, 'an empty query lists every method'],
  ['！？', 'all', hit => hit.length === METHODS.length, 'punctuation-only input is not a filter'],
  ['zzzqqq', 'all', hit => hit.length === 0, 'nonsense returns nothing instead of everything'],
  ['', 'verify', hit => hit.length === 3, 'the verify stage holds three methods'],
  ['not', 'all', hit => hit.length > 0, 'a common English word still matches its prompts'],
]

let failed = 0
for (const [query, stage, check, description] of CASES) {
  const hit = search(query, stage)
  const ok = check(hit)
  if (!ok) failed += 1
  console.log(`${ok ? 'ok  ' : 'FAIL'} ${description} :: ${JSON.stringify(query)}/${stage} -> ${hit.slice(0, 4).join(' ')}`)
}

/** Structural invariants the UI relies on. */
assert.equal(METHODS.length, 17, 'the panel ships 17 methods')
assert.equal(new Set(METHODS.map(method => method.id)).size, 17, 'method ids are unique')
assert.equal(new Set(METHODS.map(method => method.no)).size, 17, 'method numbers are unique')
for (const method of METHODS) {
  assert.ok(method.zh && method.en, `${method.id} needs both locales`)
  for (const locale of ['zh', 'en']) {
    const body = method[locale]
    assert.ok(body.title.length > 0, `${method.id}.${locale}.title is empty`)
    assert.ok(body.when.length > 0, `${method.id}.${locale}.when is empty`)
    assert.ok(body.text.length > 20, `${method.id}.${locale}.text looks too short to use`)
  }
}

assert.equal(termHits('i know nothing', 'no'), false, 'a Latin term must sit on word boundaries')
assert.equal(termHits('i know nothing', 'not'), false, 'no prefix hits inside a longer word')
assert.equal(termHits('i know nothing', 'know'), true, 'a whole word matches')

console.log(`\n${CASES.length - failed}/${CASES.length} search cases, ${METHODS.length} methods, structure ok`)
if (failed > 0) process.exitCode = 1
