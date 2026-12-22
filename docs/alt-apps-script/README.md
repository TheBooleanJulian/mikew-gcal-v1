# Alternative: Google Apps Script version

An earlier, standalone take on the same job as this repo: scrape the NAC busking schedule and write it to Google Calendar, written as a Google Apps Script (`CalendarApp` + `UrlFetchApp`) with a daily time trigger (`dailyBuskingSync`). It needs no server, but it has no Telegram notifications.

Kept for reference only; the Python app in `src/` is the maintained implementation. To try it, paste the script into a new Apps Script project, set `CALENDAR_ID` (the calendar ID placeholder in the file is not real), and add a daily trigger for `dailyBuskingSync`.
