import type { Game } from './model'
self.onmessage = async ({ data }: { data: { file: File; name: string } }) => {
  try {
    const text = await data.file.text()
    const name = data.name.toLowerCase()
    const games: Game[] = []
    for (const block of text.split(/(?=^\[Event ")/m)) {
      const tags = Object.fromEntries(
        Array.from(block.matchAll(/^\[(\w+)\s+"(.*)"\]/gm), (m) => [
          m[1],
          m[2],
        ]),
      )
      const white = tags.White?.toLowerCase() === name
      if (!white && tags.Black?.toLowerCase() !== name) continue
      const date = (tags.UTCDate || tags.Date || '').split('.').join('-')
      if (
        !/^\d{4}-\d\d-\d\d$/.test(date) ||
        isNaN(Date.parse(date)) ||
        !['1-0', '0-1', '1/2-1/2'].includes(tags.Result)
      )
        continue
      const [base, inc = 0] = (tags.TimeControl || '').split('+').map(Number)
      const t = base + 40 * inc
      const speed = tags.TimeControl?.includes('/')
        ? 'correspondence'
        : !t
          ? 'other'
          : t < 30
            ? 'ultrabullet'
            : t < 180
              ? 'bullet'
              : t < 600
                ? 'blitz'
                : t < 1800
                  ? 'rapid'
                  : 'classical'
      const moves = block
        .replace(/^\[.*$/gm, '')
        .trim()
        .replace(/\s+/g, ' ')
      let hash = 0
      for (let i = 0; i < moves.length; i++)
        hash = (Math.imul(hash, 31) + moves.charCodeAt(i)) | 0
      const link = tags.Link || tags.Site
      const id =
        /^https:\/\/(?:www\.chess\.com\/game\/|lichess\.org\/\w{8})/.test(link)
          ? link
          : [
              date,
              tags.UTCTime,
              tags.White,
              tags.Black,
              tags.Result,
              hash,
            ].join('|')
      games.push({
        id,
        date,
        speed,
        color: white ? 'White' : 'Black',
        opponent: (white ? tags.Black : tags.White) || 'Unknown',
        result:
          tags.Result === '1/2-1/2'
            ? 'Draw'
            : white === (tags.Result === '1-0')
              ? 'Win'
              : 'Loss',
      })
    }
    self.postMessage({ games })
  } catch {
    self.postMessage({ error: 'Could not read this PGN.' })
  }
}
