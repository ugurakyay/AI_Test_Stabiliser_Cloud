import { useQuery } from "@tanstack/react-query";
import { fetchEvents } from "../api/client";
import { StatCards } from "../components/StatCards";
import { EventsTable } from "../components/EventsTable";

const CONTRACT_LIMIT = 10000;

type FetchEventsResponse = Awaited<ReturnType<typeof fetchEvents>>;

export function Dashboard() {
  const { data, isLoading, isError } = useQuery<FetchEventsResponse>({
    queryKey: ["events"],
    queryFn: () => fetchEvents(50, 0),
    refetchInterval: 30_000
  });

  if (isLoading) {
    return <div>Loading...</div>;
  }

  if (isError || data === undefined) {
    return <div>Failed to load events.</div>;
  }

  const events = data.events;
  const totalThisMonth = data.total ?? events.length;

  const autoApplied = events.filter((e) => e.auto_applied === true).length;
  const needsReview = events.filter(
    (e) => e.auto_applied === false && e.healed !== null
  ).length;
  const failed = events.filter((e) => e.healed === null).length;

  return (
    <div>
      <h1>Healer Dashboard</h1>
      <StatCards
        total={totalThisMonth}
        autoApplied={autoApplied}
        needsReview={needsReview}
        failed={failed}
        limit={CONTRACT_LIMIT}
      />
      <h2 style={{ marginTop: "2rem" }}>Recent healing events</h2>
      <EventsTable events={events} />
    </div>
  );
}

