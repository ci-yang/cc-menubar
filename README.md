<div align="center">
  <img src="src-tauri/icons/128x128@2x.png" alt="CC Menubar" width="120" />

  <h1>CC Menubar</h1>

  <p><strong>Real-time token usage & cost tracker for Claude Code CLI</strong></p>

  <p>
    <img src="https://img.shields.io/badge/Tauri-2.10-FFC131?style=for-the-badge&logo=tauri&logoColor=white" alt="Tauri" />
    <img src="https://img.shields.io/badge/React-19-61DAFB?style=for-the-badge&logo=react&logoColor=black" alt="React" />
    <img src="https://img.shields.io/badge/Rust-1.77+-DEA584?style=for-the-badge&logo=rust&logoColor=black" alt="Rust" />
    <img src="https://img.shields.io/badge/TypeScript-5.x-3178C6?style=for-the-badge&logo=typescript&logoColor=white" alt="TypeScript" />
    <img src="https://img.shields.io/badge/Tailwind_CSS-4-06B6D4?style=for-the-badge&logo=tailwindcss&logoColor=white" alt="Tailwind CSS" />
    <img src="https://img.shields.io/badge/macOS-13+-000000?style=for-the-badge&logo=apple&logoColor=white" alt="macOS" />
  </p>

  <p>
    <a href="#features">Features</a>&nbsp;&nbsp;|&nbsp;&nbsp;<a href="#demo">Demo</a>&nbsp;&nbsp;|&nbsp;&nbsp;<a href="#quick-start">Quick Start</a>&nbsp;&nbsp;|&nbsp;&nbsp;<a href="docs/">Docs</a>&nbsp;&nbsp;|&nbsp;&nbsp;<a href="README-zh-TW.md">繁體中文</a>
  </p>
</div>

<br />

A native macOS menubar app that reads your local `~/.claude/` data to visualize token usage trends, model distribution, cost analysis, and development efficiency metrics. **Zero config. Zero network. Fully offline.**

---

## Demo

https://github.com/user-attachments/assets/3c4f93a9-19cd-4ded-a289-d219684b7ab8



---

## Features

### Menubar Popover (480 x 440px)

- **Always-on tray icon** -- click to toggle a lightweight popover via NSPanel
- **Hero cost display** -- today's spending at a glance
- **Usage summary table** -- Today / Week / Period tokens and costs with billing days remaining
- **Quota usage bars** -- real-time API quota via OAuth (or offline fallback)
- **7-day sparkline** -- cost trend with cache hit rate indicator
- **Full state handling** -- loading skeleton, error, and empty states

### Dashboard Window (800 x 600px, resizable)

| Tab | Widgets |
|-----|---------|
| **Overview** | Quick stats KPIs, token trend stacked area chart, model distribution donut, cost tracker (daily avg / cumulative / projected) |
| **Activity** | Weekly 7x6 heatmap, daily trend bars, cache efficiency per model, session statistics |
| **Quota** | Gauge meter, quota dashboard with reset countdown |
| **Settings** | Subscription plan selector, billing start date, networking toggle |

### General

- **Real-time updates** -- file watcher monitors `~/.claude/` with instant refresh
- **Dark mode** -- auto-follows macOS system theme
- **Fullscreen support** -- NSPanel with FullScreenAuxiliary behavior
- **Token dedup** -- `messageId:requestId` composite key prevents double-counting

---

## Quick Start

### Prerequisites

| Tool | Version | Install |
|------|---------|---------|
| Rust | 1.77+ | [rustup.rs](https://rustup.rs/) |
| Node.js | 20+ | [nodejs.org](https://nodejs.org/) |
| pnpm | 10.19+ | `npm i -g pnpm` |
| Xcode CLI Tools | -- | `xcode-select --install` |
| Claude Code CLI | -- | Must have `~/.claude/` data |

### Install & Run

```bash
# Clone
git clone https://github.com/ci-yang/cc-menubar.git
cd cc-menubar

# Install frontend dependencies
pnpm install

# Start development mode (Rust + React)
pnpm dev
```

First Rust compile takes 2-5 minutes. Subsequent builds are incremental (~5-15s).

### Verify

```bash
cd src-tauri && cargo test   # 112+ Rust tests
pnpm test                    # 73+ React tests
```

---

## Tech Stack

| Layer | Technology | Purpose |
|-------|-----------|---------|
| **Desktop** | [Tauri 2](https://v2.tauri.app/) | Rust backend + WebView frontend |
| **Backend** | [Rust](https://www.rust-lang.org/) | Data parsing, aggregation, cost calculation, file watcher |
| **Frontend** | [React 19](https://react.dev/) + TypeScript | UI rendering |
| **UI** | [shadcn/ui](https://ui.shadcn.com/) | Radix-based accessible components |
| **Charts** | [Recharts](https://recharts.org/) via shadcn Chart | Themed chart wrappers |
| **State** | [TanStack Query](https://tanstack.com/query/) | IPC data caching & auto-refresh |
| **Styling** | [Tailwind CSS v4](https://tailwindcss.com/) | OKLCH theme system |
| **Window** | [tauri-nspanel](https://github.com/ahkohd/tauri-nspanel) | NSPanel for fullscreen popover |

### Architecture

**Heavy Rust, Light JS** -- all data processing happens in Rust. React only renders pre-computed results.

```
~/.claude/ ──> Rust (scan, parse, dedup, aggregate, cost calc)
                 │
                 │  IPC (JSON, camelCase)
                 ▼
              React (TanStack Query → shadcn/ui + Recharts)
```

---

## Project Structure

```
cc-menubar/
├── src-tauri/                # Rust backend
│   └── src/
│       ├── lib.rs            # App core: IPC, tray, NSPanel
│       ├── panel.rs          # NSPanel configuration
│       ├── watcher.rs        # File system watcher
│       ├── commands/         # IPC command handlers
│       │   ├── ipc.rs        # All #[tauri::command] functions
│       │   ├── session_parser.rs  # JSONL scan, parse, dedup
│       │   ├── cost.rs       # Cost calculation engine
│       │   └── ...
│       └── models/           # Serde data models
├── src/                      # React frontend
│   ├── components/
│   │   ├── ui/               # shadcn/ui components
│   │   ├── popover/          # Menubar popover widgets
│   │   └── dashboard/        # Dashboard chart widgets
│   ├── hooks/                # TanStack Query + theme hooks
│   └── types/                # TypeScript type definitions
└── video/                    # Remotion showcase video project
```

---

## Documentation

| Document | Description |
|----------|-------------|
| [Architecture](docs/architecture.md) | System design, window architecture, NSPanel details |
| [Data Flow](docs/data-flow.md) | Startup flow, cost calculation, token dedup mechanism |
| [IPC Reference](docs/ipc-reference.md) | All 11 IPC commands with types and examples |
| [Testing Guide](docs/testing-guide.md) | Test frameworks, coverage, TDD workflow |
| [Theming](docs/theming.md) | OKLCH colors, dark mode, Tailwind CSS v4, shadcn/ui |
| [Troubleshooting](docs/troubleshooting.md) | Common issues and solutions |

---

## Development

```bash
pnpm dev                        # Full Tauri dev (Rust + React)
pnpm dev:fe                     # Frontend only (Vite, port 5173)
cd src-tauri && cargo test      # Rust tests
pnpm test                       # React tests
cd src-tauri && cargo clippy    # Rust lint
pnpm build                      # Build .dmg / .app
```

---

## Contributing

Contributions are welcome! Please follow the [conventional commits](https://www.conventionalcommits.org/) format:

```
feat: add new dashboard widget
fix: correct cost calculation for cached tokens
test: add session parser edge cases
```

---

## License

[MIT](LICENSE)
