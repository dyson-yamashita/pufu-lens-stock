# Pufu Lens

[日本語](README.md) · [Official site](https://pufu-lens.dev/en) · [User manual](https://pufu-lens.dev/en/manual) · [Changelog](CHANGELOG.md)

Pufu Lens helps you turn reading notes into a project plan. Save articles and notes in a private project, use summaries and questions to explore what you have learned, then create a **Pufu**, a visual plan that connects your goals to concrete actions. Save a new phase as your plan changes.

![Pufi and the saved items in a Pufu Lens project](docs/screenshots/readme-pufu-lens.png)

## Run locally

Use **Node.js 24.22.0 or newer within 24.x** (recommended) or **26.15.1 or newer within 26.x**, with **pnpm 11.28.6**. If using Corepack, run `corepack enable` once.

```sh
git clone https://github.com/dyson-yamashita/pufu-lens-stock.git
cd pufu-lens-stock
pnpm install --frozen-lockfile
pnpm run setup
pnpm run dev
```

Open [localhost:5173/en](http://localhost:5173/en) and choose **Open local demo**. No Google or Cloudflare credentials are needed. Setup copies [.dev.vars.example](.dev.vars.example) if no local file exists and applies migrations to local D1. Keep credentials out of Git.

Try saving a text note, adding a question and creating a Pufu from a task. The offline AI fallback uses excerpts and preset suggestions. Saving a URL can still fetch the remote page. [Connecting Workers AI](docs/SPEC.md#ローカルでworkers-aiを使う) sends data to Cloudflare and may incur charges.

## Host your own instance

Follow the [Cloudflare setup guide](docs/SELF_HOSTING.md#first-deployment-on-cloudflare) for a new hostname, D1, KV, private R2 buckets, Google OAuth, and the initial Worker deployment. Review the operator contact and policies before going live. Projects start private. [Sharing and publication](docs/SPEC.md#プロジェクトの公開) are separate choices.

## Development

The React and TypeScript app uses Vite and a Hono API on Cloudflare Workers. Start with the [architecture](docs/ARCHITECTURE.md), [specification](docs/SPEC.md) and [repository rules](AGENTS.md). Most technical references are in Japanese.

- `pnpm run check` runs type checks, lint, unit and integration tests, formatting checks and a build.
- [Browser tests](packages/e2e/README.md) exercise desktop and phone layouts. See also [Lean proofs](formal/README.md) and [Quint models](docs/QUINT.md).
- [MCP integration](docs/SPEC.md#mcp連携chatgptなど) and [Agent Skills](skills/README.md) let an authorized assistant work with your projects.
- See the [release procedure](docs/RELEASING.md) for versioning, tags and GitHub Releases.

## Licensing

Original code and the distributed Agent Skills use [BSD-3-Clause](LICENSE). The [brand terms](public/licenses/BRAND.txt) cover the listed Pufi illustrations, logos and promotional image. You may include them in a self-hosted or modified Pufu Lens app. Standalone use or any use implying official endorsement requires separate prior permission. 「プ譜」 is a registered trademark of 株式会社ゴトーラボ.

[Third-party licenses](licenses/README.md) apply separately. Distribute the generated `/licenses/THIRD_PARTY_NOTICES.txt`, the accompanying licenses and the [font notice](public/fonts/OFL.txt) with web builds.
