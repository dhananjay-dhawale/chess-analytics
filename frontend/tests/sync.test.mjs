import test from 'node:test'
import assert from 'node:assert/strict'
import { sync } from '../src/studio/sync.ts'

const game = (id, date = '2024-01-01') => ({ id, date })
const player = {
  name: 'Ana',
  site: 'Lichess',
  games: [game('saved')],
  next: '1704000000000',
}
function run(t, mode, batches, persist, controller = new AbortController()) {
  t.mock.method(globalThis, 'fetch', async () => {
    const batch = batches.shift()
    if (!batch) throw Error('interrupted')
    return Response.json(batch)
  })
  return sync([player], player, mode, controller.signal, persist, () => {})
}
test('multi-page catch-up preserves older cursor and ignores duplicates from legacy saves', async (t) => {
  let writes = 0
  const result = await run(
    t,
    'new',
    [
      { games: [game('two', '2024-01-03')], next: '1704200000000' },
      { games: [game('one', '2024-01-02'), game('saved')] },
    ],
    async () => writes++,
  )
  assert.equal(result.added, 2)
  assert.equal(result.player.next, player.next)
  assert.equal(writes, 1)
  assert.deepEqual(
    result.player.games.map((g) => g.id),
    ['two', 'one', 'saved'],
  )
})
test('failed catch-up never commits a gap', async (t) => {
  let writes = 0
  await assert.rejects(
    run(
      t,
      'new',
      [{ games: [game('two')], next: '1704200000000' }],
      async () => writes++,
    ),
    /interrupted/,
  )
  assert.equal(writes, 0)
})
test('pausing history saves the completed batch and next cursor', async (t) => {
  const controller = new AbortController()
  let saved
  await assert.rejects(
    run(
      t,
      'older',
      [{ games: [game('old', '2023-01-01')], next: '1670000000000' }],
      async (library) => {
        saved = library[0]
        controller.abort()
      },
      controller,
    ),
    { name: 'AbortError' },
  )
  assert.equal(saved.games.length, 2)
  assert.equal(saved.next, '1670000000000')
})
