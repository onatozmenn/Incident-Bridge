<p align="center">
  <img src="docs/assets/incident-bridge-logo.svg" alt="Incident Bridge logo" width="900" />
</p>

<p align="center">
  Turn raw incident noise into clear, client-ready updates in minutes.
</p>

<p align="center">
  <a href="https://github.com/onatozmenn/Incident-Bridge/stargazers">
    <img src="https://img.shields.io/github/stars/onatozmenn/Incident-Bridge?style=for-the-badge&label=Stars" alt="GitHub stars" />
  </a>
  <a href="https://github.com/onatozmenn/Incident-Bridge/network/members">
    <img src="https://img.shields.io/github/forks/onatozmenn/Incident-Bridge?style=for-the-badge&label=Forks" alt="GitHub forks" />
  </a>
  <a href="./LICENSE">
    <img src="https://img.shields.io/badge/License-MIT-0b1220?style=for-the-badge" alt="MIT License" />
  </a>
  <a href="https://nextjs.org/">
    <img src="https://img.shields.io/badge/Next.js-16.1.6-111827?style=for-the-badge" alt="Next.js 16.1.6" />
  </a>
</p>

<p align="center">
  <a href="#quick-start">Quick Start</a> |
  <a href="#architecture">Architecture</a> |
  <a href="#security--privacy">Security</a> |
  <a href="#contributing">Contributing</a>
</p>

![Incident Bridge Dashboard](docs/assets/incident-bridge-dashboard.png)

## Why Incident Bridge
Incident communication is often the slowest part of incident response.
Engineering teams have raw logs. Stakeholders need clear language, empathy, and confidence.
Incident Bridge closes that gap with a privacy-first workflow designed for high-pressure updates.

## Core Features
- Client-side PII scrubbing before model calls (IPs, emails, card-like values, API keys/tokens).
- Audience and tone controls for targeted communication.
- Structured output normalization to enforce reliable markdown sections.
- ELI5 explainer mode for internal CSM understanding before customer messaging.
- Rich text editing + copy action + one-click Outlook draft (`mailto:`) handoff.
- Provider abstraction with safe `mock` fallback when Azure credentials are missing.

## Architecture
```mermaid
flowchart LR
  A[Raw Technical Input<br/>Monaco Editor] --> B[Client-side PII Scrubber]
  B --> C{Sensitive Data Found}
  C -->|Yes| D[Confirm Redaction Dialog]
  C -->|No| E[Generate Server Action]
  D --> E
  E --> F[AI Provider Selector]
  F -->|azure| G[Azure OpenAI Provider]
  F -->|mock| H[Mock Provider]
  G --> I[Structured Response Normalizer]
  H --> I
  I --> J[Post-generation PII Scrub]
  J --> K[TipTap Client Response Editor]
  K --> L[Copy Clipboard or Draft Outlook Email]
```

## Tech Stack
- Next.js 16.1.6 (App Router, Server Actions)
- TypeScript (strict mode)
- Tailwind CSS v4 + Shadcn UI
- Monaco Editor (raw logs)
- TipTap (editable communication output)
- Azure OpenAI SDK + local deterministic mock provider
- Vitest + ESLint

## Technical Deep Dive
### AI Provider Strategy
- `INCIDENT_BRIDGE_PROVIDER=mock` returns deterministic responses for demos/tests.
- `INCIDENT_BRIDGE_PROVIDER=azure` uses Azure OpenAI when fully configured.
- Missing Azure vars auto-fallback to mock mode without breaking UX.

### Prompting Contract
- System prompt encodes tone and audience behavior.
- User prompt enforces strict markdown schema:
  - `Subject Line`
  - `Executive Summary`
  - `Technical Context`
  - `Next Steps/ETA`

### Output Reliability
- Model output is normalized and deduplicated into canonical sections.
- Final output is scrubbed again for PII before rendering/export.
- HTML is generated from cleaned structured sections, not arbitrary model HTML.

## Project Structure
```text
src/
  app/
    actions/
  components/
    incident-bridge/
    ui/
  lib/
    ai/
    pii-scrubber.ts
    mailto.ts
    incident-bridge-types.ts
```

## Quick Start
1. Clone the repo:
   ```bash
   git clone https://github.com/onatozmenn/Incident-Bridge.git
   cd Incident-Bridge
   ```
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Create local env file:
   ```bash
   cp .env.local.example .env.local
   ```
   Windows PowerShell:
   ```powershell
   Copy-Item .env.local.example .env.local
   ```
4. Start in demo-safe mock mode:
   ```env
   INCIDENT_BRIDGE_PROVIDER=mock
   ```
5. Run:
   ```bash
   pnpm dev
   ```
6. Open `http://localhost:3000`.

## Azure Configuration
Set these only when using live Azure mode.

| Variable | Required | Description |
| --- | --- | --- |
| `INCIDENT_BRIDGE_PROVIDER` | Yes | `mock` or `azure` |
| `NEXT_PUBLIC_AZURE_ENDPOINT` | Yes (azure) | Azure OpenAI endpoint URL |
| `AZURE_API_KEY` | Yes (azure) | Azure OpenAI API key |
| `AZURE_DEPLOYMENT_NAME` | Yes (azure) | Model deployment name |
| `AZURE_API_VERSION` | No | Defaults to `2024-10-21` |

## Validate Locally
```bash
pnpm test
pnpm lint
pnpm build
```

## Security & Privacy
- PII redaction is performed before requests leave the client.
- Generated model output is re-scrubbed to prevent leakage in final copy.
- No database persistence is implemented in this prototype by default.
- Outlook integration uses local `mailto:` draft generation, not direct send.

## Demo
Use the prebuilt scenario and script in [DEMO_DATA.md](./DEMO_DATA.md).

## Roadmap
- [ ] Auth + role-based access controls (RBAC)
- [ ] Multi-tenant incident workspaces
- [ ] Audit timeline for generated communications
- [ ] Native email provider integrations (Graph/Gmail APIs)
- [ ] Incident template packs by vertical (fintech, ecommerce, SaaS infra)

## Contributing
Issues and PRs are welcome.
If this project is useful in your incident workflow, please star the repo:
<https://github.com/onatozmenn/Incident-Bridge>

## License
MIT License. See [LICENSE](./LICENSE).

## Brand and Screenshot Usage
The logo and screenshot included in this repository are distributed under the same MIT license unless stated otherwise.
