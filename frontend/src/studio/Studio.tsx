import { useState, useEffect, useRef, useMemo, FormEvent } from 'react'
import { get, set } from 'idb-keyval'
import {
  ArrowRight,
  Sun,
  Moon,
  FolderOpen,
  FileUp,
  Download,
  Trash2,
  X,
  ChevronDown,
  RefreshCw,
  Plus,
  Search,
  ChessKnight,
} from 'lucide-react'
import { Game, Player, Site, key, n, merge, restore, sample } from './model'
import { page, sync } from './sync'
import { Dashboard } from './Dashboard'
import { Knight } from './Knight'
import '@fontsource-variable/manrope'
import '@fontsource/instrument-serif/latin-400.css'
import '@fontsource/instrument-serif/latin-400-italic.css'
import './studio.css'

const db = 'chess-library-v1'
function parse(file: File, name: string): Promise<Game[]> {
  return new Promise((resolve, reject) => {
    const worker = new Worker(new URL('./pgn.worker.ts', import.meta.url), {
      type: 'module',
    })
    worker.onmessage = ({ data }) => {
      worker.terminate()
      data.error ? reject(Error(data.error)) : resolve(data.games)
    }
    worker.onerror = () => {
      worker.terminate()
      reject(Error('Could not read PGN.'))
    }
    worker.postMessage({ file, name })
  })
}
export default function Studio() {
  const [players, save] = useState<Player[]>([])
  const [selected, select] = useState('')
  const [name, edit] = useState('')
  const [site, platform] = useState<Site>('Chess.com')
  const [light, theme] = useState(localStorage.getItem('theme') === 'light')
  const [error, warn] = useState('')
  const [busy, working] = useState('Opening library…')
  const [notice, notify] = useState('')
  const controller = useRef<AbortController | null>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const file = useRef<HTMLInputElement>(null)
  const example = useMemo(sample, [])
  const current = players.find((p) => key(p) === selected)
  const combined = useMemo(
    () =>
      current
        ? []
        : players
            .flatMap((p) => p.games)
            .sort((a, b) => b.date.localeCompare(a.date)),
    [players, current],
  )
  const games = current?.games ?? (players.length ? combined : example)
  useEffect(() => {
    get<Player[]>(db)
      .then((data) => {
        save(data ?? [])
        if (data?.length === 1) select(key(data[0]))
      })
      .catch(() =>
        warn('Browser storage unavailable. Allow site data and reload.'),
      )
      .finally(() => working(''))
  }, [])
  useEffect(() => {
    document.documentElement.dataset.theme = light ? 'light' : 'dark'
    localStorage.setItem('theme', light ? 'light' : 'dark')
  }, [light])
  function show(id: string) {
    select(id)
    dialog.current?.close()
    requestAnimationFrame(() =>
      document
        .getElementById('overview')
        ?.scrollIntoView({ behavior: 'smooth' }),
    )
  }
  async function commit(data: Player[], id: string) {
    notify('')
    await set(db, data)
    save(data)
    show(id)
  }
  async function load(player: Pick<Player, 'site' | 'name'>, pgn?: File) {
    if (busy) return
    warn('')
    notify('')
    const saved = players.find((p) => key(p) === key(player))
    if (saved && !pgn) {
      show(key(saved))
      notify('Opened saved games. Use Sync new games to check for updates.')
      return
    }
    working(pgn ? 'Reading PGN…' : 'Finding games…')
    try {
      const batch = pgn
        ? { games: await parse(pgn, player.name) }
        : await page(player, new AbortController().signal)
      if (!batch.games.length)
        throw Error(
          pgn
            ? 'No finished games matched that username and date. Check the PGN headers.'
            : 'No completed games were found for this player.',
        )
      await commit(merge(players, { ...player, ...batch }), key(player))
      edit('')
    } catch (e) {
      warn(
        e instanceof Error
          ? e.message
          : 'Could not save games. Check browser storage.',
      )
    } finally {
      working('')
    }
  }
  async function runSync(player: Player, mode: 'new' | 'older') {
    if (busy || controller.current) return
    const request = new AbortController()
    controller.current = request
    const history = mode === 'older'
    warn('')
    notify('')
    working(history ? 'Syncing history…' : 'Checking for games…')
    try {
      const result = await sync(
        players,
        player,
        mode,
        request.signal,
        async (data) => {
          await set(db, data)
          save(data)
        },
        (pages, count) => {
          working(
            history
              ? n(count) +
                  ' added · ' +
                  pages +
                  (pages === 1 ? ' batch saved' : ' batches saved')
              : 'Checking for games…',
          )
        },
      )
      notify(
        (history ? 'History synced. ' : '') +
          (result.added
            ? n(result.added) +
              ' new ' +
              (result.added === 1 ? 'game' : 'games') +
              ' saved.'
            : 'Already up to date.'),
      )
    } catch (e) {
      if (request.signal.aborted)
        notify(
          history ? 'Paused. Resume with Sync older games.' : 'Sync stopped.',
        )
      else
        warn(e instanceof Error ? e.message : 'Could not sync. Please retry.')
    } finally {
      controller.current = null
      working('')
    }
  }
  function submit(e: FormEvent) {
    e.preventDefault()
    if (!name.trim()) {
      warn('Enter the username you play under.')
      return
    }
    if (site === 'PGN') file.current?.click()
    else load({ site, name: name.trim() })
  }
  function backup() {
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(players)], { type: 'application/json' }),
    )
    const link = document.createElement('a')
    link.href = url
    link.download = 'chess-analytics.json'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 1000)
  }
  async function importBackup(f: File) {
    working('Restoring games…')
    warn('')
    dialog.current?.close()
    try {
      const restored = restore(await f.text())
      await commit(restored.reduce(merge, players), '')
    } catch {
      warn(
        'Could not restore this backup. Choose a Chess Analytics JSON backup and check free storage.',
      )
    } finally {
      working('')
    }
  }
  async function remove(p: Player) {
    if (!confirm('Remove ' + p.name + ' and their games from this browser?'))
      return
    try {
      await commit(
        players.filter((other) => p !== other),
        '',
      )
    } catch {
      dialog.current?.close()
      warn('Could not update your library.')
    }
  }
  return (
    <>
      <header>
        <nav>
          <a className="brand" href="#top">
            <ChessKnight fill="currentColor" strokeWidth={1.4} />
            Chess Analytics
          </a>
          <a className="navlink" href="#overview">
            Overview
          </a>
          <a className="navlink" href="#games">
            Games
          </a>
          <button
            className="icon"
            aria-label="Toggle theme"
            onClick={() => theme(!light)}
          >
            {light ? <Moon /> : <Sun />}
          </button>
          <button className="chip" onClick={() => dialog.current?.showModal()}>
            <FolderOpen />
            My library{players.length > 0 ? ' · ' + players.length : ''}
          </button>
        </nav>
      </header>
      <main>
        <div className="hero">
          <div className="intro">
            <h1>
              Your chess, <em>in focus.</em>
            </h1>
            <p>Explore your games, track your streaks and see how you play.</p>
            <form onSubmit={submit}>
              <label className="platform">
                <select
                  aria-label="Platform"
                  value={site}
                  onChange={(e) => {
                    platform(e.target.value as Site)
                    warn('')
                  }}
                >
                  <option>Chess.com</option>
                  <option>Lichess</option>
                  <option value="PGN">PGN file</option>
                </select>
                <ChevronDown />
              </label>
              <input
                aria-label="Player username"
                placeholder={site === 'PGN' ? 'Name in PGN' : 'Enter username'}
                value={name}
                maxLength={100}
                onChange={(e) => edit(e.target.value)}
              />
              <button className="primary" disabled={!!busy} aria-live="polite">
                {controller.current
                  ? 'Syncing…'
                  : busy || (site === 'PGN' ? 'Choose PGN' : 'Analyze')}
                <ArrowRight />
              </button>
            </form>
            <input
              type="file"
              hidden
              ref={file}
              accept=".pgn"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) load({ site: 'PGN', name: name.trim() }, f)
                e.target.value = ''
              }}
            />
            <div className="hints">
              {site === 'PGN' ? (
                <button onClick={() => platform('Chess.com')}>
                  <Search />
                  Search online
                </button>
              ) : (
                <>
                  <span>Try</span>
                  {(site === 'Lichess'
                    ? ['thibault', 'DrNykterstein']
                    : ['hikaru', 'gothamchess']
                  ).map((s) => (
                    <button
                      disabled={!!busy}
                      key={s}
                      onClick={() => {
                        edit(s)
                        load({ site, name: s })
                      }}
                    >
                      {s}
                    </button>
                  ))}
                  <button
                    onClick={() => {
                      platform('PGN')
                      warn('')
                    }}
                  >
                    <FileUp />
                    Import PGN
                  </button>
                </>
              )}
            </div>
          </div>
          <Knight />
        </div>
        <section id="overview">
          {error && (
            <div role="alert">
              {error}
              <button aria-label="Dismiss" onClick={() => warn('')}>
                <X />
              </button>
            </div>
          )}
          <div className="row heading">
            <h2>
              {players.length ? current?.name || 'All players' : 'Overview'}
            </h2>
            {!players.length ? (
              <span className="badge">Sample data</span>
            ) : (
              <label className="picker">
                <select
                  aria-label="Saved player"
                  value={selected}
                  disabled={!!busy}
                  onChange={(e) => {
                    select(e.target.value)
                    notify('')
                    warn('')
                  }}
                >
                  <option value="">All players</option>
                  {players.map((p) => (
                    <option key={key(p)} value={key(p)}>
                      {p.name} · {p.site}
                    </option>
                  ))}
                </select>
                <ChevronDown />
              </label>
            )}
          </div>
          {players.length > 0 && (
            <div className="actions">
              <span>
                {n(games.length)} saved {games.length === 1 ? 'game' : 'games'}{' '}
                · {current?.site || 'All accounts'}
                {current?.next ? ' · Partial history' : ''}
              </span>
              {current && current.site !== 'PGN' && !busy && (
                <>
                  <button onClick={() => runSync(current, 'new')}>
                    <RefreshCw />
                    Sync new games
                  </button>
                  {current.next && (
                    <button onClick={() => runSync(current, 'older')}>
                      <Plus />
                      Sync older games
                      {current.remaining
                        ? ' (' + current.remaining + ' mo.)'
                        : ''}
                    </button>
                  )}
                </>
              )}
              {!current && !busy && players.some((p) => p.site !== 'PGN') && (
                <span>Select a player to sync games.</span>
              )}
              <span role="status">{busy || notice}</span>
              {controller.current && (
                <button onClick={() => controller.current?.abort()}>
                  Stop
                </button>
              )}
            </div>
          )}
          <Dashboard key={selected + ':' + games[0]?.date} games={games} />
        </section>
        <footer>
          Saved in this browser only. Export a backup before clearing site data.
          <button onClick={() => dialog.current?.showModal()}>
            Manage library
          </button>
        </footer>
      </main>
      <dialog ref={dialog}>
        <div className="row">
          <h2>My library</h2>
          <button aria-label="Close" onClick={() => dialog.current?.close()}>
            <X />
          </button>
        </div>
        <p>
          Games stay in this browser. Clearing site data removes them. Save a
          backup to move your library to another device.
        </p>
        {players.length === 0 && (
          <p>Search for a player or import a PGN to get started.</p>
        )}
        {players.map((p) => (
          <div className="row saved" key={key(p)}>
            <button
              disabled={!!busy}
              onClick={() => {
                warn('')
                notify('')
                show(key(p))
              }}
            >
              {p.name}
              <small>
                {p.site} · {n(p.games.length)}{' '}
                {p.games.length === 1 ? 'game' : 'games'}
              </small>
            </button>
            <button
              disabled={!!busy}
              aria-label={'Remove ' + p.name}
              onClick={() => remove(p)}
            >
              <Trash2 />
            </button>
          </div>
        ))}
        <div className="row">
          <button
            className="chip"
            disabled={!!busy || !players.length}
            onClick={backup}
          >
            <Download />
            Export backup
          </button>
          <label className="chip">
            <FileUp />
            Restore
            <input
              disabled={!!busy}
              type="file"
              accept=".json"
              onChange={(e) => {
                const f = e.target.files?.[0]
                if (f) importBackup(f)
                e.target.value = ''
              }}
            />
          </label>
        </div>
      </dialog>
    </>
  )
}
