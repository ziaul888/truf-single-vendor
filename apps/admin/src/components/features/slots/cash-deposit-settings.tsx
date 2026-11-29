"use client";

import { Controller, type UseFormReturn } from "react-hook-form";
import { Smartphone } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { SlotSettingsForm } from "@/validations/slot-settings";
import { NumberSetting, SettingToggle } from "./setting-fields";

/** Lets admins ask cash customers for booking money by bKash / Nagad, and sets its share of the total. */
export function CashDepositSettings({ form: f }: { form: UseFormReturn<SlotSettingsForm> }) {
  const enabled = f.watch("cashDepositEnabled");
  const depositPercent = Number(f.watch("cashDepositPercent"));
  const balanceHours = Number(f.watch("balanceDueHours"));
  const cutoff = Number(f.watch("cancellationCutoffHours"));
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="text-base flex items-center gap-2">
          <Smartphone className="h-4 w-4 text-muted-foreground" /> Booking money for cash bookings
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <Controller
          control={f.control}
          name="cashDepositEnabled"
          render={({ field }) => (
            <SettingToggle
              label="Ask for booking money"
              desc="Customers who pay at the venue first send a share of the total by bKash / Nagad, and pay any rest at the venue or before the slot, depending on your settings. You verify the payment as for any bKash / Nagad booking. Off by default."
              checked={!!field.value}
              onChange={field.onChange}
            />
          )}
        />
        {enabled && (
          <>
            <NumberSetting
              id="cashDepositPercent"
              label="Booking money"
              unit="% of the total"
              min={1}
              max={100}
              hint="Customers send this share by bKash or Nagad when booking (1–100)."
              error={f.formState.errors.cashDepositPercent?.message}
              registration={f.register("cashDepositPercent")}
            />
            {depositPercent < 100 && (
              <NumberSetting
                id="balanceDueHours"
                label="Balance payment deadline"
                unit="hours before slot"
                min={0}
                max={168}
                hint={balanceHours > 0
                  ? `Customers submit the balance at least ${Math.max(balanceHours, cutoff + 1)} hours before the first slot. Unpaid slots are released and the advance is retained. Transfers under review stay reserved.`
                  : "Use 0 to collect the balance at the venue. A positive value requires bKash or Nagad before the first slot."}
                error={f.formState.errors.balanceDueHours?.message}
                registration={f.register("balanceDueHours")}
              />
            )}
            <p className="rounded-lg bg-muted/40 p-3 text-xs text-muted-foreground">
              This needs a bKash or Nagad number set under Settings → Payments. Without one, paying at the venue is not offered at checkout.
            </p>
          </>
        )}
      </CardContent>
    </Card>
  );
}
