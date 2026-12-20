const form = document.querySelector('#preflight-form');
const issueUrl = document.querySelector('#issue-url');
const issueStatus = document.querySelector('#issue-status');
const issueCard = document.querySelector('#issue-card');
const result = document.querySelector('#result');
let snapshot = null;

function parseIssueUrl(value) {
  const url = new URL(value);
  if (url.protocol !== 'https:' || url.hostname !== 'github.com') throw new Error('Enter a public github.com issue URL.');
  const parts = url.pathname.split('/').filter(Boolean);
  if (parts.length !== 4 || parts[2] !== 'issues' || !/^\d+$/.test(parts[3])) throw new Error('Use an issue link in the form github.com/owner/repo/issues/123.');
  return { owner: parts[0], repo: parts[1], number: parts[3], canonical: `https://github.com/${parts[0]}/${parts[1]}/issues/${parts[3]}` };
}

function showIssue(data, canonical) {
  const isPR = Boolean(data.pull_request);
  const labels = (data.labels || []).map(item => typeof item === 'string' ? item : item.name).filter(Boolean);
  const assignees = (data.assignees || []).map(item => item.login).filter(Boolean);
  snapshot = { ...data, canonical, isPR, labels, assignees };
  issueCard.hidden = false;
  issueCard.replaceChildren();
  const title = document.createElement('h3');
  title.textContent = data.title || 'Untitled issue';
  issueCard.append(title);
  const meta = document.createElement('div');
  meta.className = 'issue-meta';
  const chips = [
    data.state === 'open' ? 'Issue open' : `Issue ${data.state || 'unknown'}`,
    `${data.comments ?? 0} comments`,
    assignees.length ? `Assigned: ${assignees.join(', ')}` : 'No assignees listed',
    ...(labels.length ? labels : ['No labels'])
  ];
  for (const text of chips) {
    const chip = document.createElement('span');
    chip.className = `chip${text === 'Issue open' ? ' open' : data.state !== 'open' && text.startsWith('Issue ') ? ' closed' : ''}`;
    chip.textContent = text;
    meta.append(chip);
  }
  issueCard.append(meta);
  const updated = document.createElement('p');
  updated.className = 'field-hint';
  updated.textContent = `Updated ${data.updated_at ? new Date(data.updated_at).toLocaleString() : 'time unavailable'} · ${data.user?.login ? `opened by ${data.user.login}` : 'author unavailable'}`;
  issueCard.append(updated);
}

async function fetchIssue() {
  issueStatus.className = 'issue-status';
  issueStatus.textContent = 'Reading public issue details from GitHub…';
  issueCard.hidden = true;
  snapshot = null;
  try {
    const issue = parseIssueUrl(issueUrl.value.trim());
    const response = await fetch(`https://api.github.com/repos/${encodeURIComponent(issue.owner)}/${encodeURIComponent(issue.repo)}/issues/${issue.number}`, { headers: { Accept: 'application/vnd.github+json' } });
    if (response.status === 404) throw new Error('GitHub did not return this public issue. Check the URL or repository visibility.');
    if (!response.ok) throw new Error(`GitHub returned HTTP ${response.status}. Try again later or record the issue facts manually.`);
    const data = await response.json();
    showIssue(data, issue.canonical);
    issueStatus.className = 'issue-status success';
    issueStatus.textContent = data.pull_request ? 'This URL points to a pull request, not an issue. The public status is shown below.' : 'Public issue snapshot loaded. Funding and acceptance are separate checks.';
  } catch (error) {
    issueStatus.className = 'issue-status error';
    issueStatus.textContent = error.message || 'Could not load this issue.';
  }
}

function safeUrl(value) {
  if (!value.trim()) return '';
  try {
    const url = new URL(value.trim());
    return ['http:', 'https:'].includes(url.protocol) ? url.href : '';
  } catch { return ''; }
}

function makeNote() {
  if (!snapshot) throw new Error('Fetch the public issue before creating a note.');
  const reward = document.querySelector('#reward').value.trim() || 'Not recorded';
  const deadline = document.querySelector('#deadline').value.trim() || 'Not recorded';
  const fundingUrl = safeUrl(document.querySelector('#funding-url').value);
  const acceptanceUrl = safeUrl(document.querySelector('#acceptance-url').value);
  const notes = document.querySelector('#notes').value.trim() || 'None recorded';
  const issueOpen = snapshot.state === 'open' && !snapshot.isPR;
  const missing = [];
  if (reward === 'Not recorded') missing.push('advertised reward');
  if (!fundingUrl) missing.push('primary funding or payout evidence URL');
  if (!acceptanceUrl) missing.push('acceptance criteria or claim instructions URL');
  if (!issueOpen) missing.push(snapshot.isPR ? 'a bounty issue rather than a pull request' : 'an open issue');
  const label = missing.length ? 'HOLD — evidence incomplete' : 'REVIEW — evidence links recorded; verify them with the payer';
  const issueLink = snapshot.canonical;
  const labels = snapshot.labels.length ? snapshot.labels.map(x => `\`${x}\``).join(', ') : 'None';
  const assignees = snapshot.assignees.length ? snapshot.assignees.map(x => `@${x}`).join(', ') : 'None listed';
  const note = [
    '# Paid Task Preflight', '', `**Screening result:** ${label}`, '',
    '## Public issue facts', `- Issue: ${issueLink}`, `- Title: ${snapshot.title || 'Not available'}`, `- State: ${snapshot.state || 'Unknown'}${snapshot.isPR ? ' (pull request URL)' : ''}`, `- Author: ${snapshot.user?.login || 'Unknown'}`, `- Assignees: ${assignees}`, `- Comments: ${snapshot.comments ?? 'Unknown'}`, `- Labels: ${labels}`, `- Last updated: ${snapshot.updated_at || 'Unknown'}`, '',
    '## Offer details', `- Advertised reward: ${reward}`, `- Deadline or review window: ${deadline}`, `- Funding or payout evidence: ${fundingUrl || 'MISSING'}`, `- Acceptance criteria / claim instructions: ${acceptanceUrl || 'MISSING'}`, `- Open questions: ${notes}`, '',
    `## Next step\n${missing.length ? `Resolve these before starting: ${missing.join('; ')}.` : 'Open the evidence links and confirm the source, current status, and payout process directly with the payer or platform.'}`, '',
    '> This note records public issue facts and user-supplied links. It does not prove escrow, reserve the task, or guarantee payment.'
  ].join('\n');
  return { note, label, missing };
}

document.querySelector('#fetch-issue').addEventListener('click', fetchIssue);
form.addEventListener('submit', event => {
  event.preventDefault();
  try {
    const output = makeNote();
    document.querySelector('#result-summary').textContent = output.label + (output.missing.length ? ` · Missing: ${output.missing.join(', ')}.` : ' · Verify the links before committing time.');
    document.querySelector('#result-summary').classList.toggle('ready', output.missing.length === 0);
    document.querySelector('#result-note').textContent = output.note;
    result.hidden = false;
    result.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
  } catch (error) {
    issueStatus.className = 'issue-status error';
    issueStatus.textContent = error.message;
  }
});
document.querySelector('#copy-note').addEventListener('click', async () => {
  await navigator.clipboard.writeText(document.querySelector('#result-note').textContent);
  document.querySelector('#copy-note').textContent = 'Copied';
  setTimeout(() => { document.querySelector('#copy-note').textContent = 'Copy Markdown'; }, 1300);
});
document.querySelector('#download-note').addEventListener('click', () => {
  const blob = new Blob([document.querySelector('#result-note').textContent], { type: 'text/markdown;charset=utf-8' });
  const link = document.createElement('a');
  link.href = URL.createObjectURL(blob);
  link.download = 'paid-task-preflight.md';
  link.click();
  URL.revokeObjectURL(link.href);
});
