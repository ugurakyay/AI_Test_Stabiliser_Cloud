export type StatCardsProps = {
  total: number;
  autoApplied: number;
  needsReview: number;
  failed: number;
  limit: number;
};

function formatNumber(n: number): string {
  return new Intl.NumberFormat(undefined, { maximumFractionDigits: 0 }).format(
    n
  );
}

function usageColorClass(pct: number): string {
  if (pct < 80) return "green";
  if (pct < 100) return "amber";
  return "red";
}

export function StatCards({
  total,
  autoApplied,
  needsReview,
  failed,
  limit
}: StatCardsProps) {
  const safeLimit = limit > 0 ? limit : 1;
  const usagePct = (total / safeLimit) * 100;
  const pctClamped = Math.max(0, Math.min(usagePct, 200));
  const color = usageColorClass(usagePct);

  const barColor =
    color === "green"
      ? "#16a34a"
      : color === "amber"
        ? "#d97706"
        : "#dc2626";

  const barTrack =
    color === "green"
      ? "#dcfce7"
      : color === "amber"
        ? "#ffedd5"
        : "#fee2e2";

  const Card = ({
    label,
    value,
    colorHex
  }: {
    label: string;
    value: number;
    colorHex: string;
  }) => {
    return (
      <div
        style={{
          flex: 1,
          border: "1px solid #e5e7eb",
          borderRadius: 12,
          padding: "1rem",
          background: "white",
          marginRight: 12,
          boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
        }}
      >
        <div style={{ fontSize: 12, color: "#6b7280" }}>{label}</div>
        <div style={{ fontSize: 26, fontWeight: 700, color: colorHex }}>
          {formatNumber(value)}
        </div>
      </div>
    );
  };

  return (
    <div style={{ display: "flex", gap: 12, flexWrap: "wrap" }}>
      <div style={{ flex: "1 1 200px" }}>
        <Card label="Total this month" value={total} colorHex="#6b7280" />
      </div>

      <div style={{ flex: "1 1 200px" }}>
        <Card
          label="Auto-applied"
          value={autoApplied}
          colorHex="#16a34a"
        />
      </div>

      <div style={{ flex: "1 1 200px" }}>
        <Card
          label="Needs review"
          value={needsReview}
          colorHex="#d97706"
        />
      </div>

      <div style={{ flex: "1 1 200px" }}>
        <Card label="Failed" value={failed} colorHex="#dc2626" />
      </div>

      <div style={{ flex: "1 1 260px" }}>
        <div
          style={{
            border: "1px solid #e5e7eb",
            borderRadius: 12,
            padding: "1rem",
            background: "white",
            boxShadow: "0 1px 2px rgba(0,0,0,0.03)"
          }}
        >
          <div style={{ fontSize: 12, color: "#6b7280" }}>
            Contract usage
          </div>
          <div style={{ fontSize: 26, fontWeight: 700, color: barColor }}>
            {Math.round(usagePct)}%
          </div>
          <div
            style={{
              marginTop: 12,
              height: 10,
              width: "100%",
              borderRadius: 999,
              background: barTrack,
              overflow: "hidden"
            }}
            aria-label="Contract usage progress"
          >
            <div
              style={{
                height: 10,
                width: `${pctClamped}%`,
                background: barColor,
                borderRadius: 999
              }}
            />
          </div>
          <div style={{ fontSize: 12, marginTop: 8, color: "#6b7280" }}>
            {formatNumber(total)} / {formatNumber(limit)}
          </div>
        </div>
      </div>
    </div>
  );
}

