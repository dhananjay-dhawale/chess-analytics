import { key, merge, type Player, type Game } from './model.ts'

type Profile = Pick<Player, 'site' | 'name'>
type Batch = { games: Game[]; next?: string; remaining?: number }

export async function page(
  player: Profile,
  signal: AbortSignal,
  cursor?: string,
  since?: number,
): Promise<Batch> {
  const params = new URLSearchParams({
    site: player.site,
    name: player.name.toLowerCase(),
  })
  if (cursor) params.set('cursor', cursor)
  if (since) params.set('since', String(since))
  const res = await fetch('/api/games?' + params, {
    signal,
    cache: since ? 'no-store' : 'default',
  })
  if (!res.headers.get('content-type')?.includes('json'))
    throw Error('Game service unavailable. Please retry.')
  const body = await res.json()
  if (!res.ok) throw Error(body.error || 'Could not sync games.')
  if (
    !Array.isArray(body.games) ||
    (cursor &&
      body.next &&
      Number.isFinite(+cursor) &&
      +body.next >= +cursor) ||
    (cursor && player.site === 'Chess.com' && body.next >= cursor)
  )
    throw Error('Unexpected game page. Please retry.')
  return body
}

export async function sync(
  players: Player[],
  player: Player,
  mode: 'new' | 'older',
  signal: AbortSignal,
  persist: (updated: Player[]) => Promise<void>,
  progress: (pages: number, count: number) => void,
) {
  const newest = player.games[0]
  // Legacy backups have only UTC dates. Include the boundary and deduplicate by ID.
  const since =
    mode === 'new' ? (newest.at ?? Date.parse(newest.date)) : undefined
  let cursor = mode === 'older' ? player.next : undefined
  let pages = 0
  let library = players
  let added = 0
  const pending: Game[] = []
  do {
    signal.throwIfAborted()
    const batch = await page(player, signal, cursor, since)
    signal.throwIfAborted()
    cursor = batch.next
    pages++
    if (mode === 'new') {
      // Never move the high-water mark past a page that has not arrived yet.
      pending.push(...batch.games)
      progress(pages, pending.length)
      if (cursor) continue
      library = merge(library, { ...player, games: pending })
    } else {
      // Commit each older page and its continuation together, so a pause is resumable.
      library = merge(library, {
        ...player,
        ...batch,
        next: cursor,
        remaining: batch.remaining,
      })
    }
    added = library[0].games.length - player.games.length
    if (mode === 'older' || added) await persist(library)
    progress(pages, added)
  } while (cursor)
  return { added, pages, player: library.find((p) => key(p) === key(player))! }
}
