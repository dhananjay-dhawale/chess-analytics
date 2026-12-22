import { useState, useMemo, useRef, useEffect } from 'react'
import {
  ArrowUpRight,
  CalendarDays,
  ChevronDown,
  Trophy,
  Target,
  Swords,
  Flame,
} from 'lucide-react'
import { Game, n, iso, dateLabel, pct } from './model'
const months = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
]
function Calendar({ year, games }: { year: number; games: Game[] }) {
  const scroll = useRef<HTMLDivElement>(null)
  const latest = games[0]?.date
  useEffect(() => {
    const el = scroll.current
    if (el && latest) {
      const fraction =
        (Date.parse(latest) - Date.UTC(year, 0, 1)) / (366 * 86400000)
      el.scrollLeft = Math.max(
        0,
        el.scrollWidth * fraction - el.clientWidth + 42,
      )
    }
  }, [year, latest])
  const [focus, highlight] = useState('')
  const days = useMemo(() => {
    const map = new Map<string, Game[]>()
    for (const g of games) {
      if (!map.has(g.date)) map.set(g.date, [])
      map.get(g.date)!.push(g)
    }
    const start = Date.UTC(year, 0, 1)
    const offset = (new Date(start).getUTCDay() + 6) % 7
    const count = (Date.UTC(year + 1, 0, 1) - start) / 86400000
    return Array.from({ length: count }, (_, i) => {
      const date = new Date(start + i * 86400000),
        id = iso(date)
      const num = map.get(id)?.length || 0
      return {
        id,
        num,
        col: 1 + Math.floor((i + offset) / 7),
        row: 2 + ((i + offset) % 7),
        month: date.getUTCDate() === 1 ? months[date.getUTCMonth()] : null,
      }
    })
  }, [games, year])
  const active = days.find((d) => d.id === focus)
  return (
    <div className="calendar" id="activity">
      <div className="row">
        <h3>Activity</h3>
        <span className="muted">
          {new Set(games.map((g) => g.date)).size} active days
        </span>
      </div>
      <div className="scroll" ref={scroll}>
        <div
          className="grid"
          style={{
            gridTemplateColumns:
              'repeat(' + days[days.length - 1].col + ',minmax(0,1fr))',
          }}
        >
          {days.map(({ id, col, row, num, month }) => (
            <div key={id} style={{ display: 'contents' }}>
              {month && (
                <span style={{ gridColumn: col, gridRow: 1 }}>{month}</span>
              )}
              <button
                aria-label={dateLabel(id) + ', ' + num + ' games'}
                onFocus={() => highlight(id)}
                onBlur={() => highlight('')}
                onMouseEnter={() => highlight(id)}
                onMouseLeave={() => highlight('')}
                onClick={() => highlight(id)}
                style={{ gridColumn: col, gridRow: row }}
                className={
                  'cell l' +
                  (num === 0
                    ? 0
                    : num <= 2
                      ? 1
                      : num <= 5
                        ? 2
                        : num <= 10
                          ? 3
                          : 4)
                }
              />
            </div>
          ))}
        </div>
      </div>
      <div className="row foot">
        <span aria-live="polite">
          {active
            ? dateLabel(active.id) + ' · ' + n(active.num) + ' games'
            : 'Games per day'}
        </span>
        <div className="legend">
          Less{' '}
          {[0, 1, 2, 3, 4].map((v) => (
            <i key={v} className={'l' + v} />
          ))}{' '}
          More
        </div>
      </div>
    </div>
  )
}
export function Dashboard({ games }: { games: Game[] }) {
  const years = useMemo(
    () =>
      Array.from(new Set(games.map((g) => +g.date.slice(0, 4)))).sort(
        (a, b) => b - a,
      ),
    [games],
  )
  const [year, setYear] = useState(years[0])
  const [speed, filter] = useState('all')
  const [color, side] = useState('all')
  const [limit, more] = useState(8)
  const shown = useMemo(
    () =>
      games.filter(
        (g) =>
          g.date.startsWith(String(year)) &&
          (speed === 'all' || g.speed === speed) &&
          (color === 'all' || color === g.color),
      ),
    [year, games, speed, color],
  )
  const wins = shown.filter((g) => g.result === 'Win').length
  const draws = shown.filter((g) => g.result === 'Draw').length
  const losses = shown.length - wins - draws
  let streak = 0,
    best = 0,
    shownDate = 0
  for (const date of new Set(shown.map((g) => g.date))) {
    streak = shownDate === Date.parse(date) + 86400000 ? streak + 1 : 1
    best = Math.max(best, streak)
    shownDate = Date.parse(date)
  }
  return (
    <>
      <div className="filters">
        <label>
          <CalendarDays size={15} />
          <select
            aria-label="Year"
            value={year}
            onChange={(e) => setYear(+e.target.value)}
          >
            {years.map((y) => (
              <option key={y}>{y}</option>
            ))}
          </select>
          <ChevronDown />
        </label>
        <label>
          <select
            aria-label="Time control"
            value={speed}
            onChange={(e) => filter(e.target.value)}
          >
            <option value="all">All formats</option>
            {[...new Set(games.map((g) => g.speed))].map((s) => (
              <option value={s} key={s}>
                {s[0].toUpperCase() + s.slice(1)}
              </option>
            ))}
          </select>
          <ChevronDown />
        </label>
        <label>
          <select
            aria-label="Piece color"
            value={color}
            onChange={(e) => side(e.target.value)}
          >
            <option value="all">Both colors</option>
            <option>White</option>
            <option>Black</option>
          </select>
          <ChevronDown />
        </label>
      </div>
      <div className="sheet">
        <div className="numbers">
          {(
            [
              [Swords, 'Games', n(shown.length)],
              [Trophy, 'Wins', n(wins)],
              [Target, 'Win rate', pct(wins, shown.length)],
              [Flame, 'Best streak', best + (best === 1 ? ' day' : ' days')],
            ] as const
          ).map(([Icon, label, value]) => (
            <div key={String(label)}>
              <span>
                <Icon size={17} />
                {String(label)}
              </span>
              <strong>{String(value)}</strong>
            </div>
          ))}
        </div>
        <Calendar games={shown} year={year} />
      </div>
      <section id="games">
        <div className="row">
          <h2>Game history</h2>
          <span className="muted">
            {n(wins)} wins · {n(losses)} losses · {n(draws)} draws
          </span>
        </div>
        <div className="sheet list">
          {!shown.length && <p>No games match these filters.</p>}
          {shown.slice(0, limit).map((g, i) => (
            <div key={i} className="game">
              <span>
                <b className={g.color} /> {g.opponent}
              </span>
              <span>{g.speed}</span>
              <span className={g.result}>{g.result}</span>
              <time>{dateLabel(g.date)}</time>
              {/^https:\/\/(?:www\.chess\.com\/game\/|lichess\.org\/)/.test(
                g.id,
              ) ? (
                <a
                  href={g.id}
                  target="_blank"
                  rel="noreferrer"
                  aria-label="Open game"
                >
                  <ArrowUpRight size={16} />
                </a>
              ) : (
                <i />
              )}
            </div>
          ))}
          {shown.length > limit && (
            <button className="more" onClick={() => more(limit + 30)}>
              Show more games
            </button>
          )}
        </div>
      </section>
    </>
  )
}
