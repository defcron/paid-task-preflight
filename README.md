# Paid Task Preflight

A static, browser-only checklist for checking the public state and payment evidence around a GitHub bounty before starting work. Public GitHub issue data is fetched from GitHub; user-entered URLs, notes, and report contents stay in the browser.

The preflight does not prove escrow, reserve work, or guarantee payment. It makes missing evidence visible and produces a Markdown note.

## Manual review offer

One bounty evidence review is C$150. The review covers the public task, payer/platform, funding evidence, claim process, acceptance criteria, current issue state, and unresolved questions. Request by emailing jeremy@jeremycarter.ca. Interac e-Transfer is accepted; USDC on Base can be arranged by email. Confirm scope and timing before work begins.

## Development

Open `index.html` in a browser or serve this directory with `python3 -m http.server 8766`. No build step or third-party runtime dependencies are required. The Google Fonts import is optional styling; system fonts remain readable if it is blocked.
