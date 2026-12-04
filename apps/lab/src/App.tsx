import { getLevel } from "@bulkhead/levels";
import { Home } from "./Home";
import { LevelPage } from "./LevelPage";
import { useHashRoute } from "./use-hash-route";

export function App() {
  const route = useHashRoute();
  if (route.page === "level") {
    const level = getLevel(route.id);
    if (level === undefined) {
      return (
        <main>
          <p>Unknown level.</p>
          <p>
            <a href="#/">All levels</a>
          </p>
        </main>
      );
    }
    return (
      <main>
        <LevelPage key={level.id} level={level} code={route.code} />
      </main>
    );
  }
  return <Home />;
}
