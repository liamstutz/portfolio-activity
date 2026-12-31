// Node 22+. Print the next snapshot to stdout. No token or write access required.
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';

async function get(url) {
  const res = await fetch(url, {signal: AbortSignal.timeout(20000)});
  if (!res.ok) throw Error('Source returned HTTP ' + res.status);
  return res.json();
}

const prior = JSON.parse(await readFile(new URL('./activity.json', import.meta.url)));
const q = 'author:liamstutz is:pr is:public -user:liamstutz';
const rows = [];
for (let page = 1; ; page++) {
  const params = new URLSearchParams({q, sort:'created', order:'desc', per_page:'100', page});
  const data = await get('https://api.github.com/search/issues?' + params);
  assert(!data.incomplete_results && data.total_count <= 1000 && data.items.length);
  rows.push(...data.items);
  if (rows.length === data.total_count) break;
  assert(rows.length < data.total_count && page < 10);
}

const pulls = [];
for (const item of rows) {
  const {html_url, merged_at} = item.pull_request;
  const [, repo, number] = html_url.match(/^https:\/\/github\.com\/([\w-]+\/[\w.-]+)\/pull\/(\d+)$/);
  assert(item.user.login === 'liamstutz' && !repo.startsWith('liamstutz/'));
  // Omit administrative submissions, including the standalone origin certificate.
  if (html_url === 'https://github.com/goldmansachs/gs-quant/pull/437' ||
      /^(?:add|sign|submit|update)\s+(?:the\s+)?(?:DCO|CLA|developer certificate of origin)\b/i.test(item.title)) continue;
  const state = merged_at ? 'merged' : item.state === 'closed' ? 'closed' : item.draft ? 'draft' : 'open';
  pulls.push([repo, Number(number), item.title, state]);
}

const ledger = await get('https://raw.githubusercontent.com/liamstutz/commodity-market-monitor/main/data/forecast_ledger.json');
const forecasts = ledger.filter(r => r.version === 'spot-reversion-20-v2' && r.status === 'resolved')
  .sort((a,b) => a.issued_at.localeCompare(b.issued_at))
  .map(({metric,issued_at,as_of,start_value,z,direction,end_value,end_date,hit}) => {
    assert(['wti','brent','wti_brent','crack_321'].includes(metric));
    assert([start_value,z,end_value].every(Number.isFinite) && [-1,1].includes(direction));
    assert(typeof hit === 'boolean' && [as_of,end_date,issued_at.slice(0,10)].every(s => /^\d{4}-\d{2}-\d{2}$/.test(s)));
    return {metric,issued:issued_at.slice(0,10),as_of,start_value,z,direction,end_value,end_date,hit};
  });

function checkCoverage(current, previous, key) {
  const keys = new Set(current.map(key));
  assert(keys.size === current.length, 'Duplicate record');
  assert(previous.every(row => keys.has(key(row))), 'Previous record missing, review sources');
}
checkCoverage(pulls, prior.pulls, ([repo,n]) => repo.toLowerCase() + '#' + n);
checkCoverage(forecasts, prior.forecasts, r => r.issued + '/' + r.metric);
const asOf = new Intl.DateTimeFormat('sv-SE',{timeZone:'America/Chicago'}).format(new Date());
assert(asOf >= prior.asOf);
console.log(JSON.stringify({asOf,pulls,forecasts}, null, 2));
