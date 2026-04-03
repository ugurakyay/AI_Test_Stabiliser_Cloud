import type { HealingEvent } from "../api/client";

export type EventsTableProps = {
  events: HealingEvent[];
};

function pad2(n: number): string {
  return String(n).padStart(2, "0");
}

function formatHHMMSS(iso: string): string {
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) {
    return "—";
  }
  return `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}`;
}

function truncate(value: string, max: number): string {
  const v = value.trim();
  if (v.length <= max) return v;
  return `${v.slice(0, max - 1)}…`;
}

function projectName(): string {
  const p = localStorage.getItem("HEALER_PROJECT_ID");
  return p ?? "—";
}

function displayConfidence(confidence: number | null): string {
  if (confidence === null) return "—";
  const pct = Math.round(confidence * 100);
  return `${pct}%`;
}

function rowBg(e: HealingEvent): string {
  if (e.healed === null) return "#fef2f2";
  if (e.auto_applied === true) return "#f0fdf4";
  if (e.auto_applied === false && e.healed !== null) return "#fffbeb";
  return "transparent";
}

function autoLabel(autoApplied: boolean | null): string {
  if (autoApplied === true) return "yes";
  if (autoApplied === false) return "no";
  return "—";
}

export function EventsTable({ events }: EventsTableProps) {
  const proj = projectName();

  return (
    <table
      style={{
        width: "100%",
        borderCollapse: "collapse",
        border: "1px solid #e5e7eb",
        background: "white"
      }}
    >
      <thead>
        <tr>
          {[
            "Time",
            "Project",
            "Test file",
            "Original",
            "Healed",
            "Confidence",
            "Strategy",
            "Auto"
          ].map((h) => (
            <th
              key={h}
              style={{
                textAlign: "left",
                padding: "10px 12px",
                borderBottom: "1px solid #e5e7eb",
                fontSize: 12,
                color: "#6b7280",
                background: "#f9fafb"
              }}
            >
              {h}
            </th>
          ))}
        </tr>
      </thead>
      <tbody>
        {events.map((e) => {
          const original = e.original;
          const healed = e.healed;
          const strategy = e.strategy ?? "—";
          return (
            <tr key={String(e.id)} style={{ background: rowBg(e) }}>
              <td style={{ padding: "10px 12px", borderBottom: "1px solid #f3f4f6", fontSize: 13 }}>
                {formatHHMMSS(e.timestamp)}
              </td>
              <td style={{ padding: "10px 12px", borderBottom: "1px solid #f3f4f6", fontSize: 13 }}>
                {proj}
              </td>
              <td style={{ padding: "10px 12px", borderBottom: "1px solid #f3f4f6", fontSize: 13 }}>
                {e.test_file ?? "—"}
              </td>
              <td
                style={{ padding: "10px 12px", borderBottom: "1px solid #f3f4f6", fontSize: 13 }}
                title={original}
              >
                {truncate(original, 40)}
              </td>
              <td
                style={{ padding: "10px 12px", borderBottom: "1px solid #f3f4f6", fontSize: 13 }}
                title={healed ?? ""}
              >
                {healed === null ? "—" : truncate(healed, 40)}
              </td>
              <td style={{ padding: "10px 12px", borderBottom: "1px solid #f3f4f6", fontSize: 13 }}>
                {displayConfidence(e.confidence)}
              </td>
              <td style={{ padding: "10px 12px", borderBottom: "1px solid #f3f4f6", fontSize: 13 }}>
                {strategy}
              </td>
              <td style={{ padding: "10px 12px", borderBottom: "1px solid #f3f4f6", fontSize: 13 }}>
                {autoLabel(e.auto_applied)}
              </td>
            </tr>
          );
        })}
      </tbody>
    </table>
  );
}

