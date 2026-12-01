"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle,
} from "@/components/ui/dialog";
import { ResponsiveDialogContent, sheetFooterClassName } from "@/components/responsive-dialog-content";

interface ConfirmDialogProps {
  open: boolean;
  title: string;
  description: React.ReactNode;
  /** Button text, e.g. "Deactivate". */
  confirmLabel: string;
  destructive?: boolean;
  /** Present as a bottom sheet on phones (key flows: undo no-show, slot block). Default: centred dialog. */
  bottomSheet?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
}

/** "Are you sure?" step for actions that change many things at once. */
export function ConfirmDialog({
  open, title, description, confirmLabel, destructive = true, bottomSheet = false, onConfirm, onCancel,
}: ConfirmDialogProps) {
  const Content = bottomSheet ? ResponsiveDialogContent : DialogContent;
  return (
    <Dialog open={open} onOpenChange={(o) => !o && onCancel()}>
      <Content className={bottomSheet ? "md:max-w-sm" : "max-w-sm"}>
        <DialogHeader>
          <DialogTitle>{title}</DialogTitle>
          <DialogDescription>{description}</DialogDescription>
        </DialogHeader>
        <DialogFooter className={bottomSheet ? sheetFooterClassName : undefined}>
          <Button type="button" variant="outline" onClick={onCancel}>Cancel</Button>
          <Button type="button" variant={destructive ? "destructive" : "default"} onClick={onConfirm}>
            {confirmLabel}
          </Button>
        </DialogFooter>
      </Content>
    </Dialog>
  );
}
