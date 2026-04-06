## Local development

### Prerequisites
- macOS or Linux
- [Homebrew](https://brew.sh) (macOS only)
- Git

### One-command setup

Clone the repo and run:

```bash
npm run setup
```

This command automatically:
- checks Node.js version (requires 20+, recommends 22+),
- installs and starts PostgreSQL if missing,
- creates `healerdb`,
- installs dependencies for both API and dashboard,
- creates `.env` from `.env.example` (if needed),
- seeds the database,
- writes `../ai-test-stabilizer/.env` and `dashboard/.env`,
- starts API (`http://localhost:3000`) and dashboard (`http://localhost:5173`).

### Stop services

```bash
npm run stop
```

### Reset seed data

```bash
npm run seed:reset
```

### Manual notes
- Add `ANTHROPIC_API_KEY` into `.env` to enable LLM suggestions.
- If `../ai-test-stabilizer` does not exist, copy printed env values manually.

