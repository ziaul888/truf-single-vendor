"use client";

import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { ReactQueryDevtools } from "@tanstack/react-query-devtools";
import { ThemeProvider } from "next-themes";
import { useEffect, useState } from "react";

export function Providers({
  children,
  themeStorageKey,
}: {
  children: React.ReactNode;
  themeStorageKey?: string;
}) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 60 * 1000, // 1 minute
            refetchOnWindowFocus: false,
          },
        },
      })
  );

  useEffect(() => {
    // All four apps use the same script when hosted behind the portal gateway.
    if (process.env.NODE_ENV !== "production" || !("serviceWorker" in navigator)) return;
    void navigator.serviceWorker.register("/pwa-worker.js").catch(() => {
      // The app still works as a regular website when registration is unavailable.
    });
  }, []);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider
        attribute="class"
        storageKey={themeStorageKey}
        defaultTheme="light"
        enableSystem
        disableTransitionOnChange
        themes={["light", "dark", "pitch"]}
      >
        {children}
      </ThemeProvider>
      {process.env.NODE_ENV === "development" && (
        <div className="hidden lg:block">
          <ReactQueryDevtools initialIsOpen={false} />
        </div>
      )}
    </QueryClientProvider>
  );
}
