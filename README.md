## Local development

1. Start database

```bash
docker-compose up -d
```

2. Seed test data

```bash
npm run seed
# -> prints HEALER_SERVICE_TOKEN, HEALER_TENANT_ID, HEALER_PROJECT_ID
# -> copy these into healer-agent/.env
```

3. Start API server

```bash
npm run dev
```

4. Start dashboard

```bash
cd dashboard && npm run dev
# -> opens at http://localhost:5173
```

5. In healer-agent, run unit tests

```bash
npm run test:unit
# -> healing events will appear in the dashboard
```

