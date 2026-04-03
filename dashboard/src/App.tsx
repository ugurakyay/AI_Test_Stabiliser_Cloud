import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Dashboard } from "./pages/Dashboard";

const queryClient = new QueryClient();

export default function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <div
        style={{
          fontFamily: "system-ui",
          padding: "2rem",
          maxWidth: "1200px",
          margin: "0 auto"
        }}
      >
        <Dashboard />
      </div>
    </QueryClientProvider>
  );
}
