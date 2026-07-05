# yehao-cli

Thin personal command interface for Yehao Liu.

## Install

```bash
npm install -g github:coolsocket/yehao-cli
```

## Commands

```bash
yehao mail --subject "Coffee chat" --body "I liked your agent work."
yehao articles --topic agents --social
yehao articles --open latest
yehao resume --for hiring-manager
yehao card --json
```

## Server Relay

The CLI intentionally does not know private addresses, article indexes, social
media mappings, or resume routing rules. It sends one JSON request to a server
relay and prints the response.

Endpoint resolution:

1. `YEAHO_CLI_ENDPOINT`
2. `https://api.yehaocv.com/cli`

Optional bearer token:

```bash
YEAHO_CLI_TOKEN=... yehao articles --json
```

Request shape:

```json
{
  "version": "0.1.0",
  "command": "articles",
  "args": {
    "topic": "agents",
    "includeSocial": true,
    "open": ""
  },
  "flags": {
    "json": false,
    "plain": false,
    "open": false
  },
  "meta": {
    "source": "yehao-cli",
    "platform": "win32",
    "node": "v22.0.0",
    "timestamp": "2026-07-05T00:00:00.000Z"
  }
}
```

Recommended response shape:

```json
{
  "ok": true,
  "message": "Found 3 agent-related items.",
  "lines": ["Agent Harness Notes", "Multi-agent Coordination"],
  "links": [
    { "label": "Article", "url": "https://example.com/article" },
    { "label": "Social", "url": "https://example.com/post" }
  ],
  "openUrl": "https://example.com/article"
}
```

## Hardcode Policy

Keep stable protocol details in the CLI. Keep changing content on the server:

- Private inbox routing
- Article and social-media indexes
- Resume variants
- Anti-abuse and rate-limit policy
- Any future contact workflow
