export const BASE: string =
  import.meta.env.VITE_API_URL ?? "http://localhost:3000";

export interface HealingEvent {
  id: number;
  timestamp: string;
  test_file: string | null;
  original: string;
  healed: string | null;
  confidence: number | null;
  strategy: string | null;
  auto_applied: boolean | null;
  ci_run_id: string | null;
}

type FetchEventsResponse = {
  events: HealingEvent[];
  total: number;
};

const TOKEN: string =
  import.meta.env.VITE_HEALER_TOKEN ?? "test-token-local-dev";
const TENANT_ID: string =
  import.meta.env.VITE_HEALER_TENANT_ID ?? "";
const PROJECT_ID: string =
  import.meta.env.VITE_HEALER_PROJECT_ID ?? "";

export async function fetchEvents(
  limit = 50,
  offset = 0
): Promise<FetchEventsResponse> {
  const res = await fetch(
    `${BASE}/v1/healing-events?limit=${encodeURIComponent(
      String(limit)
    )}&offset=${encodeURIComponent(String(offset))}`,
    {
      method: "GET",
      headers: {
        Authorization: `Bearer ${TOKEN}`,
        "X-Tenant-ID": TENANT_ID,
        "X-Project-ID": PROJECT_ID
      }
    }
  );

  if (!res.ok) {
    throw new Error(`Failed to fetch events (${res.status}).`);
  }

  const data = (await res.json()) as unknown;
  const parsed = data as FetchEventsResponse;
  return parsed;
}

