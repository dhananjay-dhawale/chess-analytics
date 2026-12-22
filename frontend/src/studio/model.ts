export type Site = 'Lichess' | 'Chess.com' | 'PGN'
export type Game = {
  id: string
  at?: number
  date: string
  color: 'White' | 'Black'
  opponent: string
  speed: string
  result: 'Win' | 'Draw' | 'Loss'
}
export type Player = {
  name: string
  site: Site
  games: Game[]
  next?: string
  remaining?: number
}
export const key = (p: Pick<Player, 'name' | 'site'>) =>
  p.site + ' / ' + p.name.toLowerCase()
export const iso = (d: Date) => d.toISOString().slice(0, 10)
export const n = (value: number) => value.toLocaleString('en-US')
export const pct = (wins: number, total: number) =>
  total ? ((100 * wins) / total).toFixed(1) + '%' : '—'
export const dateLabel = (date: string) =>
  new Date(date).toLocaleDateString('en-US', {
    timeZone: 'UTC',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
export function merge(players: Player[], incoming: Player) {
  const old = players.find((p) => key(p) === key(incoming))
  const games = new Map(old?.games.map((g) => [g.id, g]))
  for (const g of incoming.games) games.set(g.id, g)
  return [
    {
      ...incoming,
      games: Array.from(games.values()).sort(
        (a, b) => b.date.localeCompare(a.date) || (b.at ?? 0) - (a.at ?? 0),
      ),
    },
    ...players.filter((p) => p !== old),
  ]
}
export function restore(text: string): Player[] {
  const data = JSON.parse(text)
  const str = (s: unknown) => typeof s === 'string' && !!s && s.length <= 512
  if (
    !Array.isArray(data) ||
    !data.length ||
    !data.every(
      (p) =>
        p &&
        str(p.name) &&
        ['Lichess', 'Chess.com', 'PGN'].includes(p.site) &&
        (!p.next || str(p.next)) &&
        (p.remaining === undefined ||
          (Number.isSafeInteger(p.remaining) && p.remaining >= 0)) &&
        Array.isArray(p.games) &&
        p.games.length &&
        p.games.every(
          (g: Game) =>
            g &&
            (g.at === undefined ||
              (Number.isSafeInteger(g.at) &&
                g.at >= 0 &&
                iso(new Date(g.at)) === g.date)) &&
            str(g.id) &&
            str(g.opponent) &&
            str(g.speed) &&
            ['White', 'Black'].includes(g.color) &&
            ['Win', 'Loss', 'Draw'].includes(g.result) &&
            str(g.date) &&
            /^\d{4}-\d\d-\d\d$/.test(g.date) &&
            iso(new Date(g.date)) === g.date,
        ),
    )
  )
    throw Error('Invalid backup')
  return data
}
export function sample(): Game[] {
  let seed = 71
  const random = () => (seed = (seed * 16807) % 2147483647) / 2147483647
  const games: Game[] = []
  const start = Date.UTC(new Date().getUTCFullYear(), 0, 1)
  const opponents = [
    'QuietKnight',
    'e4ever',
    'RookPilot',
    'TheFianchetto',
    'Mira64',
    'TempoKing',
    'castlelong',
  ]
  for (let d = start; d <= Date.now(); d += 86400000) {
    const count = random() < 0.23 ? 0 : Math.ceil(random() ** 2 * 14)
    for (let i = 0; i < count; i++)
      games.push({
        id: String(games.length),
        date: iso(new Date(d)),
        color: random() < 0.5 ? 'White' : 'Black',
        opponent: opponents[Math.floor(random() * opponents.length)],
        speed: random() < 0.6 ? 'blitz' : random() < 0.6 ? 'rapid' : 'bullet',
        result: random() < 0.53 ? 'Win' : random() < 0.12 ? 'Draw' : 'Loss',
      })
  }
  return games.reverse()
}
