import type { Level } from "@bulkhead/engine";
import { getLevel } from "@bulkhead/levels";
import { Home } from "./Home";
import { LevelPage } from "./LevelPage";
import { Nav } from "./Nav";
import { Results } from "./Results";
import type { Route } from "./routes";
import { useDocumentTitle } from "./use-document-title";
import { useHashRoute } from "./use-hash-route";

function resolveTitle(route: Route, level: Level | undefined): string {
  if (level !== undefined) {
    return level.order + ". " + level.title + " - Bulkhead";
  }
  if (route.page === "results") {
    return "Results - Bulkhead";
  }
  return "Bulkhead";
}

function renderPage(route: Route, level: Level | undefined) {
  if (route.page === "results") {
    return <Results />;
  }
  if (route.page === "level") {
    if (level === undefined) {
      return (
        <main>
          <h1>Level not found</h1>
          <p>
            <a href="#/">Back to levels</a>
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

export function App() {
  const route = useHashRoute();
  const level = route.page === "level" ? getLevel(route.id) : undefined;
  const title = resolveTitle(route, level);
  useDocumentTitle(title);

  return (
    <>
      <Nav />
      {renderPage(route, level)}
    </>
  );
}
