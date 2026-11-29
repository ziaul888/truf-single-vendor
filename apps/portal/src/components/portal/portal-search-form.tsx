"use client";

import { createContext, useContext, useSyncExternalStore, type ComponentProps, type FormEvent } from "react";
import { useRouter } from "next/navigation";

const SearchHistoryContext = createContext("");

function subscribeToHistory(onChange: () => void) {
  window.addEventListener("popstate", onChange);
  return () => window.removeEventListener("popstate", onChange);
}

function readSearchHistory(): string {
  const query = window.history.state?.portalBookingSearch;
  return typeof query === "string" ? query : "";
}

export function useRestoredSearchField(name: string) {
  return new URLSearchParams(useContext(SearchHistoryContext)).get(name) ?? undefined;
}

export function PortalSearchSelect({ name, ...props }: ComponentProps<"select"> & { name: string }) {
  const restored = useRestoredSearchField(name);
  return <select key={restored} name={name} defaultValue={restored} {...props} />;
}

/**
 * A GET search form that navigates inside the app. A plain form submit reloads the whole document,
 * which flashes the unthemed page background before the new page renders. Without JavaScript it
 * still submits as an ordinary form.
 */
export function PortalSearchForm({
  action, className, children, restoreOnBack = false,
}: {
  action: string; className?: string; children: React.ReactNode; restoreOnBack?: boolean;
}) {
  const router = useRouter();
  const previousQuery = useSyncExternalStore(subscribeToHistory, readSearchHistory, () => "");

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const params = new URLSearchParams();
    for (const [name, value] of new FormData(event.currentTarget)) {
      if (typeof value === "string" && value) params.set(name, value);
    }
    const query = params.toString();
    if (restoreOnBack) {
      // Store this entry's search without changing its address or another venue's search.
      window.history.replaceState({ ...window.history.state, portalBookingSearch: query }, "");
    }
    router.push(query ? `${action}?${query}` : action);
  }

  return (
    <form action={action} onSubmit={handleSubmit} className={className}>
      <SearchHistoryContext.Provider value={restoreOnBack ? previousQuery : ""}>
        {children}
      </SearchHistoryContext.Provider>
    </form>
  );
}
