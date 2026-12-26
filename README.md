# Guarded MCP Desk

**Your model. This site's tools. Explicit approval.**

Built for the TensorPass shortlist exercise. A visitor brings their own
ChatGPT/Claude (via [AI Connect](https://tensorpass.app/docs) / AI Wallet, or any
MCP client); this site exposes allow-listed MCP tools over
[`tensorpass/aiconnect`](https://github.com/tensorpass/aiconnect) issues and
enforces policy. The site never holds the visitor's API key.

## Why

Most "AI agent on our site" demos either hallucinate actions or run a black-box
agent on the company's key and liability. Here the visitor's model reasons, the
site only exposes tools + policy:

- **Reads** (`list_open_issues`, `get_issue`) run immediately, schema-validated.
- **Drafts** (`draft_comment`) return text only — never post.
- **Writes** (`create_issue_comment`) never execute from a model call. They
  become an HMAC-signed, 15-minute proposal showing the exact payload; a human
  approves or denies in the UI. Approval executes (or, with no server
  `GITHUB_TOKEN`, returns an honest dry-run receipt and posts nothing).
- **Audit log**: every call is `requested → executed / awaiting_approval /
  approved_executed / denied / refused`, exportable as Markdown evidence.
- **Deterministic claim checker**: flags final-answer claims (issue references,
  "I posted…", "I checked…") with no matching successful audit event. It checks
  claims against the log only — it is not a truth judge.

## Architecture

```
Visitor's ChatGPT/Claude ──AI Connect──▶ page (aiconnect-chat, mcp=/api/mcp)
Any MCP client ────────────────────────▶ POST /api/mcp  (JSON-RPC tools/list, tools/call)
                                            │ allow-list + arg schemas (lib/core.js)
                                            ├─ reads ─▶ GitHub public API
                                            └─ writes ─▶ signed proposal ─▶ UI Approve/Deny
                                                              └─▶ POST /api/approve ─▶ GitHub (if token) or dry-run receipt
Audit log (browser) ─▶ POST /api/check (claim checker) · Export evidence.md
```

## Run / deploy

Static page + Vercel serverless functions, zero dependencies.

```bash
npm test            # 7 tests: allow-list, schemas, proposals, dry-run, checker
vercel deploy --prod
```

Environment variables:

| Var | Purpose |
|---|---|
| `TENSORPASS_SITE_KEY` | Public `tpk_…` key; enables the AI Connect chat. Create with `npx @tensorpass/aiconnect site-key <domain>` (owner sign-in) or https://plan.tensorpass.app/sites |
| `GITHUB_TOKEN` | Optional; enables real comment posting after approval. Without it, approvals are dry-run receipts. |
| `PROPOSAL_SECRET` | HMAC secret for approval proposals (set in production). |

Without a site key the page says so plainly and the guarded tools/audit still
work via the tool panel or any MCP client pointed at `/api/mcp`.

## Non-goals / honest limits

- No autonomous multi-step agent, no hidden tools, no shell, no arbitrary network.
- No claim of eliminating hallucinations — claims are checked against tool evidence.
- Audit log is per-browser session in this demo; production would persist server-side.
- AI disclosure: code/tests/text written with AI assistance (Muse Spark), reviewed against the live AI Connect docs (v0.1.27).

Built by Akinwumi Ajobo (Akay) — github.com/Mistakili · akaydev.click
