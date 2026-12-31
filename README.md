# Portfolio activity

[liamstutz.com](https://liamstutz.com/#archive) reads [activity.json](./activity.json) to show public pull requests and resolved commodity forecasts. A scheduled task refreshes the snapshot every three days. The page keeps the last valid snapshot when the feed is unavailable or incomplete.

## What the numbers mean

- Each external pull request counts once. Draft, open, merged and closed submissions have separate labels. The merge count requires a GitHub merge timestamp. Standalone contribution paperwork is excluded.
- The [forecast journal](https://github.com/liamstutz/commodity-market-monitor/blob/main/data/forecast_ledger.json) records each call before its evaluation date. The portfolio includes resolved observations from the `spot-reversion-20-v2` rule, including misses.
- `asOf` is the snapshot date in America/Chicago. Forecast issue dates come from the journal's timestamps.

## Reproduce the snapshot

Run `node refresh.mjs > candidate.json` with Node.js 22 or newer from a checkout. Compare the candidate with `activity.json` before publishing. The generator reads public GitHub data without credentials and writes only to standard output. It stops on incomplete search results, duplicate records and missing history. Searches above GitHub's 1,000-result limit will need date windows.
