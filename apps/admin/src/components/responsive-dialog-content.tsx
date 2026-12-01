"use client";

import * as DialogPrimitive from "@radix-ui/react-dialog";
import { X } from "lucide-react";
import { DialogOverlay } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

/**
 * Sticky footer for bottom-sheet dialogs: pins the actions to the sheet's
 * bottom edge on phones. The sheet body has 1rem of bottom padding, so
 * -bottom-4 reaches exactly past it; the footer's own padding fills the
 * safe area. Buttons are 48px on phones (the shared DialogFooter only
 * guarantees 44px); the max-md rule is ordered after the shared max-lg
 * min-h-11 rule, so it wins below md.
 */
export const sheetFooterClassName =
  "max-md:sticky max-md:-bottom-4 max-md:z-10 max-md:-mx-4 max-md:flex-col max-md:bg-background max-md:px-4 max-md:pt-3 max-md:pb-[max(1rem,env(safe-area-inset-bottom))] max-md:[&_[data-slot=button]]:min-h-12";

/**
 * Dialog content that is a centred dialog on desktop and a bottom sheet on
 * phones (<md): slides up from the bottom, drag handle on top, scrollable
 * body, sticky footer (see sheetFooterClassName). Same overlay, close button
 * and desktop sizing/animation as the shared DialogContent.
 */
export function ResponsiveDialogContent({
  className,
  children,
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Content>) {
  return (
    <DialogPrimitive.Portal>
      <DialogOverlay />
      <DialogPrimitive.Content
        className={cn(
          "fixed z-50 grid gap-4 border bg-background shadow-lg duration-200",
          // Desktop: centred dialog, same as the shared DialogContent.
          "md:left-[50%] md:top-[50%] md:w-[calc(100%-2rem)] md:max-w-lg md:translate-x-[-50%] md:translate-y-[-50%] md:overflow-y-auto md:rounded-lg md:p-6 md:max-h-[calc(100dvh_-_2rem_-_env(safe-area-inset-top)_-_env(safe-area-inset-bottom))]",
          "md:data-[state=open]:animate-in md:data-[state=closed]:animate-out md:data-[state=closed]:fade-out-0 md:data-[state=open]:fade-in-0 md:data-[state=closed]:zoom-out-95 md:data-[state=open]:zoom-in-95 md:data-[state=closed]:slide-out-to-left-1/2 md:data-[state=open]:slide-in-from-left-1/2 md:data-[state=closed]:slide-out-to-top-[48%] md:data-[state=open]:slide-in-from-top-[48%]",
          // Phones: bottom sheet.
          "max-md:inset-x-0 max-md:bottom-0 max-md:top-auto max-md:w-full max-md:max-h-[85dvh] max-md:overflow-y-auto max-md:rounded-t-3xl max-md:rounded-b-none max-md:p-4 max-md:pt-2 max-md:pb-4 max-md:gap-3",
          "max-md:data-[state=open]:animate-in max-md:data-[state=closed]:animate-out max-md:data-[state=closed]:fade-out-0 max-md:data-[state=open]:fade-in-0 max-md:data-[state=open]:slide-in-from-bottom max-md:data-[state=closed]:slide-out-to-bottom",
          "motion-reduce:animate-none",
          className,
        )}
        {...props}
      >
        <div aria-hidden className="mx-auto h-1 w-10 rounded-full bg-muted-foreground/30 md:hidden" />
        {children}
        <DialogPrimitive.Close className="no-press absolute right-2.5 top-2.5 grid place-items-center rounded-lg p-1.5 opacity-70 ring-offset-background transition-opacity hover:opacity-100 active:opacity-100 focus:outline-none focus:ring-2 focus:ring-ring focus:ring-offset-2 disabled:pointer-events-none data-[state=open]:bg-accent data-[state=open]:text-muted-foreground max-lg:right-1.5 max-lg:top-1.5 max-lg:size-11">
          <X className="pointer-events-none h-4 w-4" aria-hidden />
          <span className="sr-only">Close</span>
        </DialogPrimitive.Close>
      </DialogPrimitive.Content>
    </DialogPrimitive.Portal>
  );
}
