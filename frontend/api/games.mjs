// Read-only relay. Resolve only known public endpoints, never a caller-supplied URL.
const agent =
  'ChessAnalytics/1.0 (personal project; contact: github.com/dhananjay-dhawale/chess-analytics)'
async function request(url, accept = 'application/json') {
  const response = await fetch(url, {
    headers: { 'User-Agent': agent, Accept: accept },
    signal: AbortSignal.timeout(22000),
    redirect: 'error',
  })
  if (!response.ok) throw new Error(String(response.status))
  return response
}
const day = (seconds) => new Date(seconds * 1000).toISOString().slice(0, 10)
async function chess(name, cursor, since) {
  const firstMonth = since
    ? day(since / 1000)
        .slice(0, 7)
        .replace('-', '/')
    : ''
  const base = 'https://api.chess.com/pub/player/' + name + '/games/'
  const { archives } = await (await request(base + 'archives')).json()
  const months = archives
    .map((url) => url.slice(-7))
    .filter((m) => /^\d{4}\/\d{2}$/.test(m))
    .sort()
    .reverse()
    .filter((m) => m >= firstMonth)
  const index = cursor ? months.indexOf(cursor) : 0
  if (index < 0) throw new Error('400')
  if (!months.length) return { games: [] }
  const { games } = await (await request(base + months[index])).json()
  return {
    next: months[index + 1],
    remaining: months.length - index - 1,
    games: games
      .filter((g) => g.end_time * 1000 >= since)
      .map((g) => {
        const white = g.white.username.toLowerCase() === name
        const [me, other] = white ? [g.white, g.black] : [g.black, g.white]
        return {
          id: g.url,
          at: g.end_time * 1000,
          date: day(g.end_time),
          color: white ? 'White' : 'Black',
          opponent: other.username,
          result:
            me.result === 'win'
              ? 'Win'
              : other.result === 'win'
                ? 'Loss'
                : 'Draw',
          speed: g.time_class,
        }
      }),
  }
}
async function lichess(name, cursor, since) {
  // The anonymous stream is paced. Only wait for a small sample on first lookup.
  const limit = cursor || since ? 200 : 25
  const url =
    'https://lichess.org/api/games/user/' +
    name +
    '?max=' +
    (limit + 1) +
    '&moves=false' +
    (since ? '&since=' + since : '') +
    (cursor ? '&until=' + cursor : '')
  const text = await (await request(url, 'application/x-ndjson')).text()
  const rows = text
    .split('\n')
    .filter((line) => line.trim())
    .map((line) => JSON.parse(line))
  const games = rows
    .slice(0, limit)
    .filter((g) => !['aborted', 'started', 'noStart'].includes(g.status))
    .map((g) => {
      const white = g.players.white.user?.id === name
      const other = white ? g.players.black : g.players.white
      return {
        id: 'https://lichess.org/' + g.id,
        at: g.createdAt,
        date: day(g.createdAt / 1000),
        color: white ? 'White' : 'Black',
        opponent: other.user?.name ?? 'Anonymous',
        speed: g.speed,
        result: !g.winner
          ? 'Draw'
          : g.winner === (white ? 'white' : 'black')
            ? 'Win'
            : 'Loss',
      }
    })
  return {
    games,
    next:
      rows.length > limit ? String(rows[limit - 1].createdAt - 1) : undefined,
  }
}
export default async function handler(req, res) {
  const params = new URL(req.url, 'http://localhost').searchParams
  const from = params.get('since')
  const send = (code, body) => {
    res.writeHead(code, {
      'Content-Type': 'application/json',
      'Cache-Control':
        code === 200 && !from ? 'public, max-age=60, s-maxage=300' : 'no-store',
    })
    res.end(JSON.stringify(body))
  }
  try {
    const name = (params.get('name') || '').toLowerCase()
    const site = params.get('site')
    const cursor = params.get('cursor')
    if (
      req.method !== 'GET' ||
      (from !== null &&
        (!/^\d{12,13}$/.test(from) || Number(from) > Date.now() + 86400000)) ||
      !['Chess.com', 'Lichess'].includes(site) ||
      !/^\w[\w-]{0,39}$/.test(name) ||
      (cursor &&
        !(site === 'Lichess' ? /^\d{1,14}$/ : /^\d{4}\/\d{2}$/).test(cursor))
    )
      throw new Error('400')
    send(
      200,
      await (site === 'Lichess' ? lichess : chess)(name, cursor, Number(from)),
    )
  } catch (e) {
    const messages = {
      400: 'Check the username and try again.',
      404: 'Player not found. Check the platform and spelling.',
      429: 'The platform is busy. Wait a minute before retrying.',
    }
    const code = Object.hasOwn(messages, e.message) ? Number(e.message) : 502
    send(code, {
      error:
        messages[code] ||
        'Could not reach the chess platform. Try again later or import a PGN.',
    })
  }
}
