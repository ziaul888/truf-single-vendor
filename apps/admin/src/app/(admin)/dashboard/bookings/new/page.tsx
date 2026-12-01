"use client";

import { DashboardBackLink, DashboardPageHeader } from "@/components/features/dashboard/page-header";
import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import { useForm, type Resolver } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { MobileActionBar } from "@/components/features/mobile-action-bar";
import { SectionCard } from "@/components/features/add-booking/section-card";
import { GroundSlotSection } from "@/components/features/add-booking/ground-slot-section";
import { PaymentSection } from "@/components/features/add-booking/payment-section";
import { BookingSummarySidebar } from "@/components/features/add-booking/booking-summary-sidebar";
import { CustomerSection, type KnownCustomer } from "@/components/features/add-booking/customer-section";
import { SeriesPreviewCard } from "@/components/features/add-booking/series-preview-card";
import { toCustomerInput, toPatternInput, toSeriesInput } from "@/components/features/add-booking/series-input";
import { takaLabel } from "@/components/features/bookings/booking-status-helpers";
import { useGrounds } from "@/hooks/useGrounds";
import { useAvailableSlots } from "@/hooks/useAddBooking";
import { useCreateBooking } from "@/hooks/useBookings";
import { useStaffBookingOptions } from "@/hooks/useStaffBookingOptions";
import { bookingSlotLimit } from "@/lib/booking-limits";
import { useCreateSeries, useSeriesPreview } from "@/hooks/useBookingSeries";
import { applyApiErrors, toApiFailure, type ApiFailure } from "@/lib/api-error";
import { fromMinorUnits, toMinorUnits } from "@/lib/ground-format";
import { durationLabel, slotCountLabel, venueToday } from "@/lib/slot-format";
import { AddBookingSchema, RepeatBookingSchema, type AddBookingFormData } from "@/schemas";
import { isWalletMethod, type CreateBookingInput } from "@/types/booking";
import { toast } from "sonner";

/** The API reports nested fields ("customer.name"); these are the form fields they belong to. */
const API_FIELD: Record<string, keyof AddBookingFormData> = {
  slotIds: "slotIds",
  slotId: "slotIds",
  "customer.name": "customerName",
  "customer.phone": "customerPhone",
  "customer.email": "customerEmail",
  "payment.method": "paymentMethod",
  "payment.reference": "paymentReference",
  "payment.amount": "advanceAmount",
  "payment.dueDate": "dueDate",
  "payment.note": "partialNote",
  notes: "notes",
  groundId: "groundId",
  fromDate: "date",
  untilDate: "untilDate",
  weekdays: "weekdays",
  startHour: "startHour",
  startMinute: "startHour",
};

const toFormFailure = (f: ApiFailure): ApiFailure => ({
  ...f,
  details: f.details?.map((d) => ({ ...d, field: API_FIELD[d.field] ?? d.field })),
});

// Fields use z.coerce, so the schemas' input types are looser than the form's.
const bookingResolver = zodResolver(AddBookingSchema) as Resolver<AddBookingFormData>;
const repeatResolver = zodResolver(RepeatBookingSchema) as Resolver<AddBookingFormData>;
/** Repeat on: an hour and weekdays are checked instead of one slot. */
const resolver: Resolver<AddBookingFormData> = (values, context, options) =>
  (values.repeat ? repeatResolver : bookingResolver)(values, context, options);

function toCreateInput(data: AddBookingFormData, slotIds: string[], known: KnownCustomer | null): CreateBookingInput {
  const customer = toCustomerInput(data, known);
  const note = data.partialNote?.trim() || undefined;
  const reference = isWalletMethod(data.paymentMethod) && data.paymentReference ? data.paymentReference : undefined;
  const payment: CreateBookingInput["payment"] =
    data.paymentType === "none" ? { type: "none" }
    : data.paymentType === "full" ? { type: "full", method: data.paymentMethod, reference }
    : { type: "partial", method: data.paymentMethod, amount: toMinorUnits(data.advanceAmount ?? 0), dueDate: data.dueDate || undefined, reference, note };
  return { slotIds, customer, payment, notes: data.notes?.trim() || undefined };
}

export default function AddBookingPage() {
  const router = useRouter();
  const { data: grounds, isLoading: groundsLoading } = useGrounds();
  const createBooking = useCreateBooking();
  const checkoutOptions = useStaffBookingOptions();
  const maxSlots = bookingSlotLimit(checkoutOptions.data);
  const [knownCustomer, setKnownCustomer] = useState<KnownCustomer | null>(null);

  const form = useForm<AddBookingFormData>({
    resolver,
    defaultValues: {
      // Most walk-in and phone bookings are for today.
      groundId: "", date: venueToday(), slotIds: [],
      customerName: "", customerPhone: "", customerEmail: "",
      paymentType: "full", paymentMethod: "cash", paymentReference: "",
      advanceAmount: 0, dueDate: "", partialNote: "", notes: "",
      repeat: false, repeatMode: "fixed", weekdays: [], untilDate: "", startHour: "",
    },
  });

  const { register, watch, setValue, setError, handleSubmit, formState: { errors, isSubmitting } } = form;
  const [groundId, date, slotIds, paymentType, paymentMethod, advanceAmount] = [
    watch("groundId"), watch("date"), watch("slotIds") ?? [],
    watch("paymentType"), watch("paymentMethod"), Number(watch("advanceAmount") ?? 0),
  ];
  const [repeat, repeatMode, weekdays, untilDate, startHour] = [
    watch("repeat") ?? false, watch("repeatMode"), watch("weekdays"), watch("untilDate"), watch("startHour"),
  ];

  // With one active ground there is nothing to choose, so it is picked already.
  const activeGrounds = grounds?.filter((g) => g.isActive);
  const onlyGroundId = activeGrounds?.length === 1 ? activeGrounds[0].id : null;
  useEffect(() => {
    if (onlyGroundId && !groundId) setValue("groundId", onlyGroundId);
  }, [onlyGroundId, groundId, setValue]);

  const { data: slots, isLoading: slotsLoading, refetch: refetchSlots } = useAvailableSlots(groundId, date);
  const selectedGround = grounds?.find((g) => g.id === groundId);
  // Only slots still on offer count (a refresh can take one away), earliest first.
  const selectedSlots  = (slots ?? []).filter((s) => slotIds.includes(s.id)).sort((a, b) => a.startTime.localeCompare(b.startTime));

  const patternInput = repeat ? toPatternInput({ groundId, date, repeatMode, weekdays, untilDate, startHour }) : null;
  const preview = useSeriesPreview(patternInput);
  const seriesPreview = patternInput ? preview.data : undefined;
  // Book only from a preview of the current pattern, not the previous one still on screen.
  const previewSettled = !!seriesPreview && !preview.isFetching && !preview.isPlaceholderData;
  const createSeries = useCreateSeries();

  // Each slot's own price covers slot length and peak hours; fall back to the hourly price.
  // Several slots: their sum. Repeat: the total of every free date.
  const totalAmount    = repeat ? fromMinorUnits(seriesPreview?.total ?? 0)
    : selectedSlots.length > 0 ? selectedSlots.reduce((sum, s) => sum + (s.price ?? selectedGround?.pricePerHour ?? 0), 0)
    : selectedGround?.pricePerHour ?? 0;
  const slotLength     = durationLabel(selectedGround?.slotDurationMinutes ?? 60);
  const dueAmount      = Math.max(0, totalAmount - advanceAmount);

  /** Reload the free slots and keep only the picked ones that are still free (the API doesn't say which was taken). */
  async function pruneSelection() {
    const fresh = (await refetchSlots()).data;
    setValue("slotIds", fresh ? slotIds.filter((id) => fresh.some((s) => s.id === id)) : []);
  }

  async function handleApiError(err: unknown) {
    const failure = toApiFailure(err);
    const slotGone: Record<string, string> = {
      SLOT_NOT_AVAILABLE: "A slot was just taken. Check your selection and pick again.",
      GROUND_CLOSED: "The ground is closed on that day. Pick another date.",
      SLOT_IN_PAST: "A slot has ended. Pick another one.",
      SLOTS_MUST_SHARE_GROUND_DATE: "All slots in one booking must be on the same ground and date.",
    };
    if (failure.code === "TOO_MANY_SLOTS") {
      checkoutOptions.refetch();
      toast.error("Your selection exceeds the current booking limit. Remove slots and try again.");
      return;
    }
    if (failure.code && slotGone[failure.code]) {
      toast.error(slotGone[failure.code]);
      if (failure.code === "SLOT_NOT_AVAILABLE") await pruneSelection();
      else { setValue("slotIds", []); refetchSlots(); }
      return;
    }
    if (failure.code === "SLOT_PRICE_CHANGED") {
      if (repeat) await preview.refetch();
      else await pruneSelection();
      toast.error("Slot prices changed. Review the updated charges before creating the booking.");
      return;
    }
    if (failure.code === "NOTHING_TO_BOOK") {
      preview.refetch();
      toast.error("None of these dates are free any more. Change the days, time or dates.");
      return;
    }
    if (failure.code === "CUSTOMER_NOT_FOUND") setKnownCustomer(null);
    const landed = applyApiErrors(form, toFormFailure(failure), {
      PAYMENT_EXCEEDS_DUE: "advanceAmount", AMOUNT_EXCEEDS_DUE: "advanceAmount", REFERENCE_ALREADY_USED: "paymentReference",
    });
    if (!landed) toast.error(failure.error);
  }

  async function submitSeries(data: AddBookingFormData) {
    const input = toSeriesInput(data, knownCustomer);
    if (!input || !seriesPreview || !previewSettled) return;
    const prices = seriesPreview.dates.flatMap(({ slotId, price, available }) =>
      available && slotId !== null && price !== null ? [{ id: slotId, price }] : [],
    );
    try {
      const series = await createSeries.mutateAsync({
        ...input, acceptedPrice: { slots: prices, total: seriesPreview.total },
      });
      const first = [...series.bookings].sort((a, b) => a.date.localeCompare(b.date))[0];
      toast.success(`Repeat booking created: ${series.bookings.length} ${series.bookings.length === 1 ? "date" : "dates"} booked`);
      router.push(first ? `/dashboard/bookings/${first.id}` : "/dashboard/bookings");
    } catch (err) {
      await handleApiError(err);
    }
  }

  async function onSubmit(data: AddBookingFormData) {
    if (data.repeat && !seriesPreview?.bookableCount) {
      return toast.error("None of these dates are free. Change the days, time or dates.");
    }
    if (!data.repeat && selectedSlots.length === 0) return setError("slotIds", { message: "Select a time slot" });
    if (!data.repeat && selectedSlots.length > maxSlots) {
      return setError("slotIds", { message: `A booking holds up to ${maxSlots} slots. Remove slots to continue.` });
    }
    if (data.paymentType === "partial" && (data.advanceAmount ?? 0) >= totalAmount) {
      return setError("advanceAmount", { message: `Advance must be less than ${takaLabel(totalAmount)}` });
    }
    if (data.repeat) return submitSeries(data);
    try {
      const prices = selectedSlots.map(({ id, priceMinor }) => ({ id, price: priceMinor }));
      const booking = await createBooking.mutateAsync({
        ...toCreateInput(data, prices.map(({ id }) => id), knownCustomer),
        acceptedPrice: { slots: prices, total: prices.reduce((sum, slot) => sum + slot.price, 0) },
      });
      toast.success(`Booking ${booking.bookingNumber} created`);
      router.push(`/dashboard/bookings/${booking.id}`);
    } catch (err) {
      await handleApiError(err);
    }
  }

  const submitting = isSubmitting || createBooking.isPending || createSeries.isPending;
  const bookable = previewSettled ? seriesPreview.bookableCount : 0;
  const submitLabel = submitting ? (repeat ? "Booking…" : "Creating…")
    : !repeat ? "Create Booking" : bookable > 0 ? `Book ${bookable} ${bookable === 1 ? "date" : "dates"}` : "Book dates";
  const submitDisabled = submitting || (!repeat && selectedSlots.length > maxSlots) || (repeat && !!patternInput && !previewSettled);
  const previewProps = {
    preview: seriesPreview, ready: !!patternInput, loading: preview.isFetching,
    error: preview.isError ? toApiFailure(preview.error).error : null,
    onRetry: () => { preview.refetch(); }, ongoing: repeatMode === "ongoing",
  };

  return (
    <div className="space-y-4 lg:space-y-6">
      <DashboardPageHeader
        title="New Booking"
        description="Book a slot for a walk-in or phone customer."
        back={<DashboardBackLink href="/dashboard/bookings">Back to bookings</DashboardBackLink>}
      />

      <form onSubmit={handleSubmit(onSubmit)}>
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-3 lg:gap-6 [&>*]:min-w-0">
          <div className="flex flex-col gap-4 lg:col-span-2 lg:gap-5">
            <GroundSlotSection form={form} grounds={grounds} groundsLoading={groundsLoading} slots={slots} slotsLoading={slotsLoading} maxSlots={maxSlots} />
            {repeat && <SeriesPreviewCard {...previewProps} className="lg:hidden" />}
            <CustomerSection form={form} onCustomerFound={setKnownCustomer} />

            {selectedGround && !repeat && (
              <div className="rounded-xl border border-primary/20 bg-primary/5 px-4 py-3 sm:px-6 sm:py-4">
                <p className="mb-3 text-xs font-semibold uppercase tracking-widest text-primary/70">Booking Summary</p>
                <div className="flex flex-wrap items-center justify-between gap-4">
                  <div className="flex items-center gap-8">
                    <div>
                      <p className="text-xs text-muted-foreground">Price / Hour</p>
                      <p className="mt-0.5 text-lg font-semibold">{takaLabel(selectedGround.pricePerHour)}</p>
                    </div>
                    <div className="h-8 w-px bg-border" />
                    <div>
                      <p className="text-xs text-muted-foreground">Duration</p>
                      <p className="mt-0.5 text-lg font-semibold">
                        {selectedSlots.length === 0 ? "—" : selectedSlots.length > 1 ? `${slotCountLabel(selectedSlots.length)} · ${slotLength} each` : slotLength}
                      </p>
                    </div>
                  </div>
                  <div className="text-right">
                    <p className="text-xs text-muted-foreground">Total Amount</p>
                    <p className="mt-0.5 text-3xl font-bold text-primary">{takaLabel(totalAmount)}</p>
                  </div>
                </div>
              </div>
            )}

            <PaymentSection form={form} totalAmount={totalAmount} hideDueFields={repeat} />

            <SectionCard n="4" title="Notes" desc="Optional note for staff; the customer doesn't see it">
              <div className="space-y-2">
                <Label htmlFor="notes" className="sr-only">Notes</Label>
                <Textarea id="notes" rows={3} className="resize-none" placeholder="e.g. Bringing their own ball" {...register("notes")} />
                {errors.notes && <p className="text-xs text-destructive">{errors.notes.message}</p>}
              </div>
            </SectionCard>

            <div className="hidden items-center justify-end gap-3 lg:flex">
              <Button variant="outline" className="h-10 px-6" asChild>
                <Link href="/dashboard/bookings">Cancel</Link>
              </Button>
              <Button type="submit" className="h-10 px-8" disabled={submitDisabled}>
                {submitLabel}
              </Button>
            </div>
          </div>

          <div className="hidden lg:col-span-1 lg:block">
            <div className={repeat ? "sticky top-6 max-h-[calc(100vh-3rem)] overflow-y-auto" : "sticky top-6"}>
              {repeat ? <SeriesPreviewCard {...previewProps} /> : (
                <BookingSummarySidebar ground={selectedGround} slots={selectedSlots} date={date}
                  paymentType={paymentType} paymentMethod={paymentMethod} advanceAmount={advanceAmount} />
              )}
            </div>
          </div>
        </div>
        {/* Phones: the summary lives in this sticky bottom bar instead of the sidebar. */}
        <MobileActionBar className="mt-5 space-y-2">
          <div className="flex items-baseline justify-between gap-3 px-1">
            <span className="min-w-0 truncate text-sm text-muted-foreground">
              {repeat
                ? previewSettled ? `${bookable} ${bookable === 1 ? "date" : "dates"}` : "Checking dates…"
                : selectedSlots.length > 0 ? `${slotCountLabel(selectedSlots.length)} · ${slotLength}` : "No slot selected"}
            </span>
            <span className="shrink-0 text-right">
              <span className="text-xs text-muted-foreground">Total · </span>
              <span className="text-lg font-bold text-primary">
                {selectedGround && (!repeat || previewSettled) ? takaLabel(totalAmount) : "—"}
              </span>
            </span>
          </div>
          {!repeat && paymentType === "partial" && advanceAmount > 0 && selectedGround && (
            <p className="px-1 text-right text-xs text-muted-foreground">
              Advance {takaLabel(advanceAmount)} · Due {takaLabel(dueAmount)}
            </p>
          )}
          <div className="grid grid-cols-[minmax(0,1fr)_minmax(0,2fr)] gap-2">
            <Button variant="outline" className="h-auto min-h-12" asChild>
              <Link href="/dashboard/bookings">Cancel</Link>
            </Button>
            <Button type="submit" className="h-auto min-h-12 whitespace-normal" disabled={submitDisabled}>
              {submitLabel}
            </Button>
          </div>
        </MobileActionBar>
      </form>
    </div>
  );
}
