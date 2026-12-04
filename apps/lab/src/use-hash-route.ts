import { useEffect, useState } from "react";
import { parseRoute } from "./routes";
import type { Route } from "./routes";

export function useHashRoute(): Route {
  const [route, setRoute] = useState<Route>(() => {
    return parseRoute(window.location.hash);
  });

  useEffect(() => {
    function handleHashChange() {
      setRoute(parseRoute(window.location.hash));
    }
    window.addEventListener("hashchange", handleHashChange);
    return () => {
      window.removeEventListener("hashchange", handleHashChange);
    };
  }, []);

  return route;
}
