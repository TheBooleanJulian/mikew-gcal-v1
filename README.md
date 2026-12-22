<div align="center">

# Mikew's Performance Schedule Tracker (v1)

**Automatically scrapes Mikew's busking schedule and syncs it to Google Calendar with Telegram notifications.**

![Python](https://img.shields.io/badge/-Python-3776AB?logo=python&logoColor=white)
![License](https://img.shields.io/badge/license-AGPLv3%20%2B%20Commercial-00D4C8.svg)

</div>

> **Archived (December 2026).** Superseded by [mikew-gcal-v3](https://github.com/TheBooleanJulian/mikew-gcal-v3). This
> repository is read-only.
> **Demo:** [mikew-gcal-v1.thebooleanjulian.dev](https://mikew-gcal-v1.thebooleanjulian.dev). It runs the bot's Telegram
> message and Calendar event formatting in your browser, on sample performances you can add or remove.

---

## What it does

Scrapes performance listings for Mikew (FattKew The OneBoyBand) from the NAC Busking website and keeps a Google Calendar up to date automatically. New or changed performances trigger a Telegram channel notification, and the whole cycle repeats on a configurable daily schedule — so anyone following the channel always knows where Mikew is performing next without manual updates. This is the first (v1) iteration of the tool; later versions ([mikew-gcal-v2](../mikew-gcal-v2), [mikew-gcal-v3](../mikew-gcal-v3)) rework the scraping and delivery approach independently — see each one's own README for what it actually does.

## Features

- Daily scraping of the NAC Busking performance schedule
- Automatic creation/update of events in Google Calendar
- Telegram channel notifications for new performances
- Persistent local storage of scraped data and scrape history
- One-shot (`--once`) and continuous scheduling modes
- Integration test flags for Telegram and Calendar without a full run

## Tech Stack

| Layer | Choice |
|---|---|
| Scraper | Python + Requests + BeautifulSoup4 |
| Calendar | Google Calendar API (google-api-python-client + google-auth) |
| Bot | python-telegram-bot 20.6 |
| Scheduling | schedule |
| Config | python-dotenv |

## Screenshots

The bot had no UI of its own. The archive page ([`site/index.html`](site/index.html)) ports the formatting from
`src/telegram_bot.py` and `src/calendar_integration.py` to JavaScript and renders what the bot sent:

| New performance alert | Daily summary |
|---|---|
| ![Telegram alert](docs/screenshots/01-alert.png) | ![Daily summary](docs/screenshots/02-summary.png) |
| **Calendar event body** | **Light mode** |
| ![Calendar event](docs/screenshots/03-calendar-event.png) | ![Light mode](docs/screenshots/04-light.png) |

Two things the page makes visible:

- The alerts were sent with `parse_mode='Markdown'`. In Telegram's legacy Markdown, `**Artist:**` toggles bold on and
  straight off again, so those labels were never bold.
- The scraper never matched a performance on the NAC page: [`data/performances.json`](data/performances.json) has an empty
  list. Working NAC scraping arrived in v2 (Playwright) and v3.

## Quick Start

```bash
git clone https://github.com/TheBooleanJulian/mikew-gcal-v1
cd mikew-gcal-v1
python setup.py          # installs packages, creates data/ and .env template
cp .env .env.local       # edit with your credentials (see Configuration)
python src/main.py       # run continuously (daily refresh)
```

Run once and exit:

```bash
python src/main.py --once
```

Test integrations without a full scrape run:

```bash
python src/main.py --test-telegram
python src/main.py --test-calendar
```

## Configuration

| Variable | Required | Description |
|---|---|---|
| `GOOGLE_CALENDAR_ID` | Yes | Target calendar ID (e.g. `primary`) |
| `GOOGLE_CREDENTIALS_FILE` | Yes | Path to Google OAuth credentials JSON (e.g. `credentials.json`) |
| `GOOGLE_TOKEN_FILE` | Yes | Path where the OAuth token is stored after first auth |
| `TELEGRAM_BOT_TOKEN` | Yes | Bot token from @BotFather |
| `TELEGRAM_CHANNEL_ID` | Yes | Channel ID to post notifications to |
| `REFRESH_INTERVAL_HOURS` | No | How often to re-scrape (default: `24`) |

Full setup guides:
- Google Calendar: [`docs/google_calendar_setup.md`](docs/google_calendar_setup.md)
- Telegram: [`docs/telegram_setup.md`](docs/telegram_setup.md)

## Project Structure

```
mikew-gcal-v1/
|-- src/
|   `-- main.py
|-- data/
|   |-- performances.json
|   `-- scrape_history.json
|-- docs/
|   |-- google_calendar_setup.md
|   |-- telegram_setup.md
|   `-- alt-apps-script/   # earlier Google Apps Script take on the same job
|-- site/index.html      # archive demo page (static)
|-- wrangler.jsonc       # Cloudflare Workers static assets for the archive demo
|-- setup.py
|-- requirements.txt
`-- .env
```

## Status / Roadmap

- [x] NAC Busking website scraper
- [x] Google Calendar sync
- [x] Telegram channel notifications
- [x] Daily scheduled refresh
- [ ] Detect cancelled/removed performances and remove Calendar events
- [ ] Web dashboard for scrape history

## Changelog

- **2026-12-22**: Added the archive demo page, screenshots and the Apps Script reference copy. Archived.
- **2026-07-18** — Rewrote README with clearer structure and project status; switched project to dual AGPLv3 + commercial licensing
- **2026-07-17** — Initial release: scraper, Google Calendar integration, Telegram notifications, scheduling, and setup script

## License

This project is dual licensed.

- Community Edition — [GNU Affero General Public License v3 (AGPLv3)](LICENSE). Free to use, modify, and self-host. If you distribute a modified version or run it as a network service, you must make the corresponding source available.
- Commercial License — for organisations that want to embed, modify, or distribute this software without AGPLv3's obligations. See [COMMERCIAL-LICENSE.md](COMMERCIAL-LICENSE.md).

---

<div align="center">
<sub>Built by <a href="https://github.com/TheBooleanJulian">@TheBooleanJulian</a></sub>
</div>
