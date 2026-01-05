# LCU Endpoint Reference

These files document the response structure of League Client Update (LCU) API endpoints used in this application.

## Endpoints

| File | Endpoint | Description |
|------|----------|-------------|
| `summoner.json` | `GET /lol-summoner/v1/current-summoner` | Current logged-in player info |
| `ranked-stats.json` | `GET /lol-ranked/v1/current-ranked-stats` | Ranked stats for all queues |
| `match-history-list.json` | `GET /lol-match-history/v1/products/lol/{puuid}/matches` | List of recent matches (basic info) |
| `match-details.json` | `GET /lol-match-history/v1/games/{gameId}` | Detailed match with all 10 players |

## Key Notes

### Lane/Role to Position Mapping

The LCU returns `timeline.lane` and `timeline.role` fields. To get the actual position:

| Lane | Role | Position |
|------|------|----------|
| TOP | SOLO | TOP |
| JUNGLE | NONE | JUNGLE |
| MIDDLE | SOLO | MIDDLE |
| BOTTOM | DUO_CARRY | BOTTOM (ADC) |
| BOTTOM | DUO_SUPPORT | UTILITY (Support) |

### Queue IDs

| ID | Queue Type |
|----|------------|
| 420 | Ranked Solo/Duo |
| 440 | Ranked Flex |
| 400 | Normal Draft |
| 430 | Normal Blind |
| 450 | ARAM |

### Match History Endpoints Comparison

- **List endpoint** (`/matches`): Returns basic match info with only current player's stats
- **Details endpoint** (`/games/{id}`): Returns full match with all 10 participants and timeline data

Use the details endpoint to get lane/role information for all players.

## Usage in Code

See `src/main/modules/lcu.ts` for implementation.
