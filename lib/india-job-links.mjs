// Job links from Indian job boards (Naukri, Foundit, Instahyre, Indeed India,
// Cutshort, Wellfound) found in a pasted alert email or list of links.
// Added for the Job-Portal fork; same shape as lib/linkedin-import.mjs so
// linkedin-import.mjs can merge both into one paste box.

const ANY_URL = /https?:\/\/[^\s"'<>]+|(?<![\w.\-/%@:=&?#~+])(?:www\.|in\.)?(?:naukri\.com|foundit\.in|instahyre\.com|indeed\.com|cutshort\.io|wellfound\.com)\/[^\s"'<>]+/gi;

function prepare(text) {
  return text.replace(/=\r?\n/g, '').replaceAll('&amp;', '&');
}

function stripTrail(url) {
  return url.replace(/[),.;!?\]]+$/g, '');
}

function titleCase(slug) {
  return slug
    .split('-')
    .filter(Boolean)
    .map((w) => w.charAt(0).toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * Recognise one URL. Returns null when it is not a job page on a known board.
 * @param {URL} url
 * @returns {{key: string, url: string, board: string, slugTitle: string}|null}
 */
export function indiaJobFromUrl(url) {
  const host = url.hostname.toLowerCase();
  const path = url.pathname;
  let m;

  // naukri.com/job-listings-frontend-developer-acme-chennai-2-to-5-years-141125008123
  if (/(^|\.)naukri\.com$/.test(host) && (m = path.match(/^\/job-listings-([a-z0-9-]*?)-?(\d{6,})\/?$/i))) {
    return {
      key: `naukri:${m[2]}`,
      url: `https://www.naukri.com/job-listings-${m[1] ? `${m[1]}-` : ''}${m[2]}`,
      board: 'Naukri',
      slugTitle: titleCase(m[1].replace(/-\d+-to-\d+-years?$/i, '')),
    };
  }
  // foundit.in/job/react-developer-acme-chennai-35123456 (also foundit.sg / .ae / .my)
  if (/(^|\.)foundit\.(in|sg|ae|my|com)$/.test(host) && (m = path.match(/^\/job\/([a-z0-9-]*?)-?(\d{5,})\/?$/i))) {
    return {
      key: `foundit:${m[2]}`,
      url: `https://${host.replace(/^www\./, 'www.')}${path.replace(/\/$/, '')}`,
      board: 'Foundit',
      slugTitle: titleCase(m[1]),
    };
  }
  // instahyre.com/job-312345-frontend-engineer-at-acme-chennai/
  if (/(^|\.)instahyre\.com$/.test(host) && (m = path.match(/^\/job-(\d{3,})-([a-z0-9-]*)\/?$/i))) {
    const slug = m[2].replace(/-at-.*$/i, '');
    return {
      key: `instahyre:${m[1]}`,
      url: `https://www.instahyre.com/job-${m[1]}-${m[2]}/`,
      board: 'Instahyre',
      slugTitle: titleCase(slug),
    };
  }
  // in.indeed.com/viewjob?jk=0123abcd4567ef89 (or /rc/clk?jk=...)
  if (/(^|\.)indeed\.com$/.test(host)) {
    const jk = url.searchParams.get('jk') || url.searchParams.get('vjk');
    if (jk && /^[a-f0-9]{8,32}$/i.test(jk)) {
      const sub = host.startsWith('in.') ? 'in.' : host.replace(/indeed\.com$/, '') || 'www.';
      return { key: `indeed:${jk.toLowerCase()}`, url: `https://${sub}indeed.com/viewjob?jk=${jk.toLowerCase()}`, board: 'Indeed', slugTitle: '' };
    }
    return null;
  }
  // cutshort.io/job/Frontend-Developer-Chennai-Acme-AbCdEf12
  if (/(^|\.)cutshort\.io$/.test(host) && (m = path.match(/^\/job\/([A-Za-z0-9-]+)\/?$/))) {
    const parts = m[1].split('-');
    const id = parts.pop();
    return { key: `cutshort:${id.toLowerCase()}`, url: `https://cutshort.io/job/${m[1]}`, board: 'Cutshort', slugTitle: titleCase(parts.join('-')) };
  }
  // wellfound.com/jobs/3123456-frontend-engineer
  if (/(^|\.)wellfound\.com$/.test(host) && (m = path.match(/^\/jobs\/(\d{4,})-?([a-z0-9-]*)\/?$/i))) {
    return { key: `wellfound:${m[1]}`, url: `https://wellfound.com/jobs/${m[1]}${m[2] ? `-${m[2]}` : ''}`, board: 'Wellfound', slugTitle: titleCase(m[2]) };
  }
  return null;
}

function consider(raw, push, depth) {
  if (!raw || depth > 3) return;
  let url;
  try {
    url = new URL(raw);
  } catch {
    return;
  }
  const job = indiaJobFromUrl(url);
  if (job) push(job);
  // Tracking redirects carry the real link inside a query parameter.
  for (const value of url.searchParams.values()) consider(value, push, depth + 1);
}

/**
 * Every Indian-board job in `text`, first-seen order, one per job id.
 * @param {string} text
 * @returns {{key: string, url: string, board: string, slugTitle: string}[]}
 */
export function indiaJobsFromText(text) {
  if (typeof text !== 'string' || text.length === 0) return [];
  const body = prepare(text);
  const jobs = [];
  const seen = new Set();
  const push = (job) => {
    if (seen.has(job.key)) return;
    seen.add(job.key);
    jobs.push(job);
  };
  for (const [match] of body.matchAll(ANY_URL)) {
    const url = stripTrail(match);
    consider(/^https?:/i.test(url) ? url : `https://${url}`, push, 0);
  }
  return jobs;
}

/**
 * Split the pasted jobs into new ones and ones already in pipeline/tracker.
 * @param {string} text
 * @param {string} seenText pipeline.md + applications.md
 */
export function planIndiaImport(text, seenText) {
  const jobs = indiaJobsFromText(text);
  const seen = new Set(indiaJobsFromText(typeof seenText === 'string' ? seenText : '').map((j) => j.key));
  const added = [];
  const already = [];
  for (const job of jobs) (seen.has(job.key) ? already : added).push(job);
  return { found: jobs.length, added, already };
}

const MAX_FIELD_LENGTH = 120;
const bounded = (s) => (s.length > MAX_FIELD_LENGTH ? `${s.slice(0, MAX_FIELD_LENGTH - 1).trimEnd()}…` : s);
// A line that is only a place ("Chennai", "Bengaluru, Hyderabad", "Remote").
const CITIES = 'chennai|bengaluru|bangalore|hyderabad|pune|mumbai|navi mumbai|delhi|new delhi|delhi ncr|ncr|gurgaon|gurugram|noida|kolkata|ahmedabad|coimbatore|kochi|cochin|trivandrum|thiruvananthapuram|madurai|trichy|tiruchirappalli|jaipur|chandigarh|indore|mysore|mysuru|vizag|visakhapatnam|bhubaneswar|nagpur|lucknow|india|remote|hybrid|work from home|wfh|anywhere in india|singapore|dubai|uae|usa|uk|london';
const PLACE = new RegExp(`^(?:(?:${CITIES})(?:\\s*\\([^)]*\\))?)(?:\\s*[,/|·•]\\s*(?:${CITIES})(?:\\s*\\([^)]*\\))?)*(?:\\s*\\+\\s*\\d+\\s*more)?$`, 'i');
const NOISE = /^(view job|view & apply|apply now|apply|easy apply|see all jobs|recommended jobs?|jobs? for you|\d+\s*-\s*\d+\s*(yrs?|years?)|₹|not disclosed)/i;

/**
 * Pipeline rows for the new jobs. Title/company come from the two short
 * lines just above the link when the alert has them, else from the URL slug.
 * @param {{key: string, url: string, board: string, slugTitle: string}[]} jobs
 * @param {string} text
 */
export function indiaOffers(jobs, text = '') {
  const lines = (typeof text === 'string' ? prepare(text) : '').split(/\r?\n/);
  return jobs.map((job) => {
    const idTail = job.key.split(':')[1];
    const at = lines.findIndex((l) => l.toLowerCase().includes(idTail));
    const above = [];
    let location = '';
    for (let i = at - 1; at > 0 && i >= 0 && above.length < 2; i--) {
      const line = lines[i].trim();
      if (!line) {
        if (above.length) break;
        continue;
      }
      if (/https?:\/\//i.test(line) || /^(from|to|subject|date)\s*:/i.test(line)) break;
      if (NOISE.test(line)) continue;
      if (!location && PLACE.test(line) && line.length < 60) {
        location = bounded(line);
        continue;
      }
      above.unshift(bounded(line));
    }
    const title = above.length >= 1 ? above[0] : job.slugTitle || 'Job alert';
    const company = above.length >= 2 ? above[1] : job.board;
    return { url: job.url, company, title, location, source: `${job.board.toLowerCase()}-import` };
  });
}
