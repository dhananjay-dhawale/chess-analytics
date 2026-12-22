import test from 'node:test'
import assert from 'node:assert/strict'
import handler from '../api/games.mjs'

async function lookup(query) {
  const response = {}
  await handler(
    { method: 'GET', url: '/api/games?' + query },
    {
      writeHead(status) {
        response.status = status
      },
      end(json) {
        response.body = JSON.parse(json)
      },
    },
  )
  return response
}
test('invalid names and cursors never reach an upstream', async (t) => {
  const f = t.mock.method(globalThis, 'fetch', () => {
    throw Error()
  })
  for (const q of [
    'site=Lichess&name=..',
    'site=Chess.com&name=me&cursor=https://example.org',
    'site=other&name=user',
  ])
    assert.equal((await lookup(q)).status, 400)
  assert.equal(f.mock.callCount(), 0)
})
test('chess month is selected from the public archive and result is player relative', async (t) => {
  const fixtures = [
    {
      archives: [
        'https://api.chess.com/pub/player/ana/games/2024/02',
        'https://api.chess.com/pub/player/ana/games/2025/03',
      ],
    },
    {
      games: [
        {
          url: 'https://www.chess.com/game/live/1',
          end_time: 1700000000,
          white: { username: 'Bob', result: 'win' },
          black: { username: 'Ana', result: 'resigned' },
          time_class: 'rapid',
        },
      ],
    },
  ]
  const f = t.mock.method(globalThis, 'fetch', async () =>
    Response.json(fixtures.shift()),
  )
  const { body } = await lookup('site=Chess.com&name=Ana')
  assert.equal(body.next, '2024/02')
  assert.equal(body.games[0].result, 'Loss')
  assert.equal(body.games[0].color, 'Black')
  assert.equal(
    f.mock.calls[1].arguments[0],
    'https://api.chess.com/pub/player/ana/games/2025/03',
  )
})
test('lichess pages use a non-overlapping time boundary', async (t) => {
  const rows = Array.from({ length: 201 }, (_, i) =>
    JSON.stringify({
      id: String(i),
      createdAt: 1700000000000 - i,
      players: {
        white: { user: { id: 'ana' } },
        black: { user: { name: 'Bob' } },
      },
      winner: 'white',
      speed: 'bullet',
    }),
  )
  t.mock.method(globalThis, 'fetch', async () => new Response(rows.join('\n')))
  const { body } = await lookup('site=Lichess&name=Ana')
  assert.equal(body.games.length, 200)
  assert.equal(body.games[0].result, 'Win')
  assert.equal(body.next, '1699999999800')
})
