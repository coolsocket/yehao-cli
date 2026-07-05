# yehao-cli

A small command line interface for contacting Yehao Liu and opening public portfolio resources.

## Install

```bash
npm install -g github:coolsocket/yehao-cli
```

## Usage

```bash
yehao --help
yehao mail --subject "Coffee chat" --body "I liked your agent work."
yehao articles --topic agents --social
yehao articles --open latest
yehao resume --for hiring-manager
yehao card --json
```

## Commands

- `mail --subject --body` sends a private message through Yehao's relay.
- `articles [--topic] [--social] [--open]` finds writing and related public posts.
- `resume --for <audience>` prints the right resume/profile variant.
- `card` prints public links.

## Output

- `--plain` prints human-readable terminal output.
- `--json` prints structured output for agents.
- `--open` opens the best matching public URL when available.

## Privacy

The CLI does not expose a private email address. Messages are sent through a relay and delivered to a private inbox.
