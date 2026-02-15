# Incident Bridge: AI-Powered Technical Communication Tool

Incident Bridge is an enterprise-focused SaaS dashboard that helps Customer Success and incident teams transform raw system failures into clear, professional, empathy-driven customer communication. It combines privacy-first redaction, structured AI prompting, and fast action workflows so teams can communicate confidently during high-pressure incidents.

## The Problem
Engineers spend too much time translating technical logs for non-technical stakeholders.  
That translation gap creates communication bottlenecks, inconsistent incident messaging, and slower customer updates.

## The Solution
Incident Bridge provides an enterprise-grade dashboard that:
- sanitizes sensitive data client-side before model processing,
- translates root-cause signals into audience-appropriate communication,
- generates empathy-driven client emails using Azure OpenAI,
- and supports immediate send workflows through Outlook drafting.

## Key Features
- PII Scrubbing (Presidio pattern-style detection and redaction placeholders)
- Monaco Editor for raw stack traces, JSON errors, and dumps
- Dual-pane workflow (technical input -> client-ready communication)
- Outlook integration via prefilled `mailto:` drafts
- ELI5 mode ("Explain it to me first") for internal understanding
- Audience and tone controls for communication style adaptation
- Safe fallback behavior (mock provider when Azure credentials are unavailable)

## Tech Stack
- Next.js 14+ (running on 16.1.6 in this repo)
- TypeScript
- Tailwind CSS
- Shadcn UI
- Monaco Editor
- Azure OpenAI
- Sonner (toast notifications)
- Vitest + ESLint

## Architecture Snapshot
- Next.js App Router with server actions for generation and ELI5 explanation flows
- Provider abstraction for `mock` and `azure` AI backends
- Client-side PII scrubber runs before any model request
- Structured markdown AI output is normalized and rendered as safe HTML for editing

## Getting Started
1. Clone the repository:
   ```bash
   git clone <your-repo-url>
   cd <your-repo-folder>
   ```
2. Install dependencies:
   ```bash
   pnpm install
   ```
3. Create local environment config:
   ```bash
   cp .env.local.example .env.local
   ```
   On Windows PowerShell:
   ```powershell
   Copy-Item .env.local.example .env.local
   ```
4. Set environment variables in `.env.local`:
   - `INCIDENT_BRIDGE_PROVIDER=mock` for demo mode
   - `INCIDENT_BRIDGE_PROVIDER=azure` plus Azure values for live AI mode
5. Run the app:
   ```bash
   pnpm dev
   ```
6. Open `http://localhost:3000`.

### Validation Commands
```bash
pnpm test
pnpm lint
pnpm build
```

## Environment Variables
Use `.env.local.example` as the baseline:

- `INCIDENT_BRIDGE_PROVIDER`
  - `mock`: deterministic local demo responses
  - `azure`: live Azure OpenAI path
- `NEXT_PUBLIC_AZURE_ENDPOINT`
  - required for `azure` mode
- `AZURE_API_KEY`
  - required for `azure` mode
- `AZURE_DEPLOYMENT_NAME`
  - required for `azure` mode
- `AZURE_API_VERSION`
  - optional, defaults to `2024-10-21`

If `INCIDENT_BRIDGE_PROVIDER=azure` but required Azure variables are missing, Incident Bridge gracefully falls back to the mock provider for demo continuity.

## Demo Walkthrough
Use the prebuilt scenario and recording script in [`DEMO_DATA.md`](DEMO_DATA.md).

## License / Portfolio Note
This project is a portfolio-oriented enterprise SaaS prototype built to showcase incident communication workflows, AI integration patterns, and privacy-first UX design.
