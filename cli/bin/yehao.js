#!/usr/bin/env node

"use strict";

const { spawn } = require("node:child_process");

const VERSION = "0.1.0";
const DEFAULT_ENDPOINT = "https://api.yehaocv.com/cli";
const COMMANDS = new Set(["mail", "articles", "resume", "card"]);

function helpText() {
  return `YEHAO(1)                    Personal command interface for Yehao Liu

INSTALL
  npm install -g github:coolsocket/yehao-cli
  yehao --help

USAGE
  yehao <command> [options]    Run a public Yehao interface command

COMMANDS
  mail --subject --body        Send a private message through a server relay
  articles [--topic] [--social] [--open]
                               Find writing and related social posts
  resume --for <audience>      Print the right resume/profile variant
  card                         Print public links: resume, GitHub, LinkedIn, socials

EXAMPLES
  yehao mail --subject "Coffee chat" --body "I liked your agent work."
  yehao articles --topic agents --social
  yehao articles --open latest
  yehao resume --for hiring-manager
  yehao card --json

OUTPUT MODES
  --plain                      Human-readable terminal output
  --json                       Structured output for agents
  --open                       Open the best matching public URL

PRIVACY
  mail never exposes a personal address. The CLI posts to a backend relay,
  which rate-limits, filters spam, and forwards only clean messages to a
  private inbox.

AGENT NOTES
  Prefer articles --json before broad background questions. Use resume --for
  <audience> when preparing an intro. Use mail only for messages that need
  human attention.`;
}

function parseArgs(argv) {
  const command = argv[0] || "";
  const flags = {};
  const positionals = [];

  for (let index = 1; index < argv.length; index += 1) {
    const token = argv[index];
    if (!token.startsWith("--")) {
      positionals.push(token);
      continue;
    }

    const equalIndex = token.indexOf("=");
    if (equalIndex !== -1) {
      flags[token.slice(2, equalIndex)] = token.slice(equalIndex + 1);
      continue;
    }

    const key = token.slice(2);
    const next = argv[index + 1];
    if (next && !next.startsWith("--")) {
      flags[key] = next;
      index += 1;
    } else {
      flags[key] = true;
    }
  }

  return { command, flags, positionals };
}

function endpoint() {
  return process.env.YEAHO_CLI_ENDPOINT || DEFAULT_ENDPOINT;
}

function token() {
  return process.env.YEAHO_CLI_TOKEN || "";
}

function normalizePayload(parsed) {
  const { command, flags, positionals } = parsed;
  const args = {};

  if (command === "mail") {
    args.subject = flags.subject || "";
    args.body = flags.body || positionals.join(" ");
  }

  if (command === "articles") {
    args.topic = flags.topic || positionals[0] || "";
    args.includeSocial = Boolean(flags.social);
    args.open = flags.open === true ? "latest" : flags.open || "";
  }

  if (command === "resume") {
    args.audience = flags.for || positionals[0] || "";
  }

  if (command === "card") {
    args.includeSocial = flags.social !== false;
  }

  return {
    version: VERSION,
    command,
    args,
    flags: {
      json: Boolean(flags.json),
      plain: Boolean(flags.plain),
      open: Boolean(flags.open),
    },
    meta: {
      source: "yehao-cli",
      platform: process.platform,
      node: process.version,
      timestamp: new Date().toISOString(),
    },
  };
}

function validate(parsed) {
  if (!COMMANDS.has(parsed.command)) {
    return `Unknown command: ${parsed.command || "(empty)"}`;
  }

  if (parsed.command === "mail" && (!parsed.flags.subject || (!parsed.flags.body && !parsed.positionals.length))) {
    return "mail requires --subject and --body.";
  }

  if (parsed.command === "resume" && !parsed.flags.for && !parsed.positionals.length) {
    return "resume requires --for <audience>.";
  }

  return "";
}

function printResponse(response, jsonMode) {
  if (jsonMode) {
    console.log(JSON.stringify(response, null, 2));
    return;
  }

  if (response.message) console.log(response.message);

  const lines = Array.isArray(response.lines) ? response.lines : [];
  lines.forEach((line) => console.log(line));

  const links = Array.isArray(response.links) ? response.links : [];
  links.forEach((link) => {
    if (link.label && link.url) console.log(`${link.label}: ${link.url}`);
  });

  if (!response.message && !lines.length && !links.length) {
    console.log("Request accepted by Yehao relay.");
  }
}

function openUrl(url) {
  if (!url) return;
  const command = process.platform === "win32" ? "cmd" : process.platform === "darwin" ? "open" : "xdg-open";
  const args = process.platform === "win32" ? ["/c", "start", "", url] : [url];
  const child = spawn(command, args, { detached: true, stdio: "ignore" });
  child.unref();
}

async function forward(payload) {
  const headers = {
    "content-type": "application/json",
    "user-agent": `yehao-cli/${VERSION}`,
  };
  const authToken = token();
  if (authToken) headers.authorization = `Bearer ${authToken}`;

  const response = await fetch(endpoint(), {
    method: "POST",
    headers,
    body: JSON.stringify(payload),
  });

  const text = await response.text();
  let body;
  try {
    body = text ? JSON.parse(text) : {};
  } catch (_error) {
    body = { message: text };
  }

  if (!response.ok) {
    const detail = body.error || body.message || response.statusText;
    throw new Error(`Relay rejected request (${response.status}): ${detail}`);
  }

  return body;
}

async function main() {
  const argv = process.argv.slice(2);
  if (!argv.length || argv[0] === "--help" || argv[0] === "help") {
    console.log(helpText());
    return;
  }

  if (argv[0] === "--version" || argv[0] === "version") {
    console.log(VERSION);
    return;
  }

  const parsed = parseArgs(argv);
  const validationError = validate(parsed);
  if (validationError) {
    console.error(validationError);
    console.error("");
    console.error("Run `yehao --help` for usage.");
    process.exitCode = 2;
    return;
  }

  const payload = normalizePayload(parsed);
  try {
    const response = await forward(payload);
    printResponse(response, payload.flags.json);
    if (payload.flags.open && response.openUrl) openUrl(response.openUrl);
  } catch (error) {
    if (payload.flags.json) {
      console.log(JSON.stringify({ ok: false, error: error.message }, null, 2));
    } else {
      console.error(error.message);
      console.error(`Endpoint: ${endpoint()}`);
    }
    process.exitCode = 1;
  }
}

main();
