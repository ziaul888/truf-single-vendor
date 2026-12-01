"use client";

import { Button } from "@/components/ui/button";

/**
 * Page-level report load failure, in the dashboard's "couldn't be loaded / Try
 * again" style. The page retries every report query that failed.
 */
export function ReportErrorAlert({ message = "Couldn't load the report data.", retrying, onRetry }: {
  message?: string;
  retrying?: boolean;
  onRetry: () => void;
}) {
  return (
    <div
      role="alert"
      className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-destructive/30 bg-destructive/5 p-3 text-sm"
    >
      <p>{message}</p>
      <Button variant="outline" size="sm" disabled={retrying} onClick={onRetry}>
        Try again
      </Button>
    </div>
  );
}
