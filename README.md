# Chess Analytics

[Open Chess Analytics](https://chess-analytics-dj.vercel.app/)

Run `./start.command` on a Mac or use Node 22+ and run `npm ci && npm run dev` in `frontend`. Open http://localhost:5174. The app runs independently of the legacy Java backend.

## Design and storage

* Search one player, then load more history as needed. The first page contains the latest active Chess.com month or up to 25 Lichess games. Reopening a saved player uses the local library immediately.
* **Sync new games** fetches Lichess games since the newest saved start timestamp, or Chess.com months back through the last saved end date. Older saves use midnight UTC for the first update. Overlapping game IDs are deduplicated. Upstream publication delays or long-running games that started before the saved Lichess timestamp may require a fresh import.
* **Sync older games** runs serially in the current tab, one Chess.com month or up to 200 Lichess games at a time. Stop and resume at any time. Completed batches and their continuation are stored together. Stats reflect only saved games and the selected filters. The example is synthetic and is never merged into your library.
* Public usernames are sent to the read-only function in `frontend/api/games.mjs` and the selected platform. Responses can be cached for five minutes. The function has no database. Avoid logging full requests if adding analytics later.
* PGN files are parsed in a worker. Saved records contain summaries, not full moves. A record belongs to a player and source. Two accounts in the same game count as two player results. Separate PGN and online profiles can overlap.
* IndexedDB is local to this browser profile and site address. Losing browser data or switching domains can leave the library empty. Use My library → Export backup, then Restore to move between browsers. Backups contain readable account names and game summaries. Keep them private.
* The legacy H2 database remains separate from the browser library.

## Production

Vercel serves the Vite build and the Node game lookup function from the `frontend` project root. Use `main` for production releases.

### Moving your library to the new address

Browser storage is separate for each address. Open the [old site](https://chess-analytics-preview.vercel.app/) in the browser profile where you saved games. Choose **My library → Export backup**. Open the [new site](https://chess-analytics-dj.vercel.app/) and choose **My library → Restore** to import that JSON file. The original library stays in place.

## Checks

From `frontend`, run `npm run build` and `node --test tests/*.test.mjs`. The tests use fixtures and do not contact either chess platform.

---

<details>
<summary>Legacy Java application and API reference</summary>

# Chess Analytics (legacy)

A personal chess analytics web application that helps you track, analyze, and visualize your chess games across multiple platforms. Import your games from Chess.com, Lichess, or upload PGN files directly to get comprehensive statistics and beautiful activity heatmaps.

## Screenshots

### Account Management & Upload
![Accounts](images/accounts.png)

Manage multiple chess accounts from different platforms. Upload PGN files or import directly via API.

### Statistics Dashboard
![Statistics](images/statistics.png)

View detailed win/loss/draw statistics broken down by color and account.

### Activity Heatmap
![Activity Heatmap](images/activity_heatmap.png)

Multi-year calendar heatmap showing your chess activity over time with game counts per day.

### Calendar Heatmap Detail
![Calendar Heatmap](images/dhananjay_calendar_heatmap.png)

## Features

### Multi-Account Support
- Add and manage multiple chess accounts from Chess.com, Lichess, or other platforms
- Track games from all accounts combined or filter by individual account
- Add custom labels to accounts for easy identification

### Game Import Options
- **PGN File Upload**: Upload large PGN files (up to 100MB) containing thousands of games
- **Chess.com API Import**: Direct import from Chess.com using their public API
- **Lichess API Import**: Direct import from Lichess with streaming support
- Asynchronous processing with real-time progress tracking

### Analytics & Visualization
- **Multi-Year Calendar Heatmap**: Interactive activity visualization showing game frequency per day across multiple years
- **Statistics Dashboard**: Aggregate win/loss/draw statistics with percentages
- **Color Breakdown**: See your performance as White vs Black
- **Per-Account Stats**: Compare performance across different accounts

### Filtering Options
- Filter by time control: Ultrabullet, Bullet, Blitz, Rapid, Classical, Correspondence
- Filter by player color: White or Black
- Filter by specific account or view all combined

### Smart Data Management
- Automatic duplicate detection using SHA-256 hashing
- Automatic time control categorization from PGN data
- Case-insensitive username matching

## Tech Stack

**Backend:**
- Java 21
- Spring Boot 3.2
- Spring Data JPA with Hibernate
- H2 Database (file-based)

**Frontend:**
- React 18
- TypeScript
- Vite (build tool with hot reload)
- React Calendar Heatmap

## Project Structure

```
chess-analytics/
├── backend/
│   └── src/main/java/com/chessanalytics/
│       ├── controller/     # REST endpoints
│       ├── service/        # Business logic
│       ├── parser/         # PGN parsing
│       ├── repository/     # Data access
│       ├── model/          # Entities & enums
│       ├── dto/            # Request/Response objects
│       └── config/         # Configuration
├── frontend/               # React application
├── images/                 # Screenshots
└── data/
    ├── uploads/            # Stored PGN files
    └── chess.mv.db         # H2 database file
```

## Quick Start

### Prerequisites

- Java 21
- Maven 3.8+
- Node.js 18+ (for frontend)

### Local launch on macOS

Double-click `start.command` or run `./start.command` in the repository root.
Keep Terminal open while using the app. Press Ctrl+C to stop both servers.
The launcher uses the local database in this checkout's `data` folder.
A fresh clone starts empty. The hosted site uses a separate database.

### Running the Backend

```bash
cd backend
./mvnw spring-boot:run
```

The API will be available at `http://localhost:8080`

### Running the Frontend

```bash
cd frontend
npm install
npm run dev
```

The frontend will be available at `http://localhost:3000`

### Database

H2 database is created automatically at `data/chess.mv.db` on first run.

H2 Console available at `http://localhost:8080/h2-console` for debugging.

## Time Control Categories

Games are automatically categorized based on their time control:

| Category | Time Range |
|----------|------------|
| Ultrabullet | < 30 seconds |
| Bullet | 30 seconds - 3 minutes |
| Blitz | 3 - 10 minutes |
| Rapid | 10 - 30 minutes |
| Classical | > 30 minutes |
| Correspondence | Turn-based games |

## API Reference

### Accounts

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/accounts` | Create account |
| GET | `/api/accounts` | List all accounts |
| GET | `/api/accounts/{id}` | Get account |
| PUT | `/api/accounts/{id}` | Update account label |
| DELETE | `/api/accounts/{id}` | Delete account |

**Create Account Request:**
```json
{
  "platform": "CHESS_COM",
  "username": "your_username"
}
```

Platforms: `CHESS_COM`, `LICHESS`, `OTHER`

### Upload & Import Games

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/api/accounts/{id}/upload` | Upload PGN file |
| POST | `/api/accounts/{id}/import/chesscom` | Import from Chess.com API |
| POST | `/api/accounts/{id}/import/lichess` | Import from Lichess API |
| GET | `/api/accounts/{id}/jobs/{jobId}` | Check upload/import status |

**Upload Request:**
```bash
curl -X POST http://localhost:8080/api/accounts/1/upload \
  -F "file=@games.pgn"
```

**Job Status Response:**
```json
{
  "id": 1,
  "accountId": 1,
  "status": "PROCESSING",
  "totalGames": 5000,
  "processedGames": 2500,
  "duplicateGames": 100,
  "progressPercent": 50
}
```

Status values: `PENDING`, `PROCESSING`, `COMPLETED`, `FAILED`

### Analytics

| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/analytics/calendar/multi-year` | Multi-year calendar data |
| GET | `/api/analytics/stats/multi-account` | Stats with per-account breakdown |

**Query Parameters:**
- `accountIds` - Comma-separated account IDs (optional, defaults to all)
- `timeControl` - Filter by category: `ULTRABULLET`, `BULLET`, `BLITZ`, `RAPID`, `CLASSICAL`, `CORRESPONDENCE`
- `color` - Filter by color: `WHITE`, `BLACK`

**Multi-Year Calendar Response:**
```json
{
  "data": [
    { "date": "2024-01-15", "count": 12 },
    { "date": "2024-01-16", "count": 5 }
  ],
  "totalGames": 31414,
  "totalDays": 1829,
  "dateRange": {
    "start": "2020-01-01",
    "end": "2026-01-17"
  }
}
```

**Stats Response:**
```json
{
  "total": 31414,
  "wins": 15668,
  "losses": 14744,
  "draws": 1002,
  "byColor": {
    "WHITE": { "wins": 7938, "losses": 7234, "draws": 504 },
    "BLACK": { "wins": 7730, "losses": 7510, "draws": 498 }
  },
  "byAccount": [
    { "accountId": 1, "username": "d_jay", "total": 25908, "wins": 12843, "losses": 12241, "draws": 824 }
  ]
}
```

## Troubleshooting

### Upload times out
Large files (30k+ games) may take several minutes to process. The upload endpoint returns immediately with a job ID - poll the job status endpoint for progress.

### Games not appearing
- Check that your username in the account matches the username in the PGN file (case-insensitive)
- Duplicate games are automatically skipped based on a hash of the game data

### API import fails
- Chess.com and Lichess have rate limits. The app handles these automatically with retries
- Ensure the username exists on the platform
- Check that the account's games are publicly accessible

### Java version issues
Ensure you're running Java 21:
```bash
java -version
```

## Development Notes

- Async processing with `@Async` for large file uploads and API imports
- Streaming PGN parser for memory efficiency (handles 30k+ games)
- SHA-256 hash for duplicate detection
- Rate limiting compliance for Chess.com (500ms delays) and Lichess APIs
- Indexed database queries for analytics performance

</details>
