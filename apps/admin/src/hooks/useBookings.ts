import { keepPreviousData, useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { FilterValue } from "@/lib/filter-values";
import { useDashboardApi } from "./useDashboardApi";
import { staffSlotRequest } from "@/lib/booking-requests";
import type {
  Booking,
  BookingDetail,
  BookingPage,
  BookingStatus,
  CreateBookingInput,
  OfflineMethod,
  PaymentStatus,
} from "@/types/booking";

export type { Booking, BookingDetail };

export const DUE_FILTERS = ["any", "overdue", "today"] as const;
export type DueFilter = (typeof DUE_FILTERS)[number];

export interface BookingFilters {
  status?: FilterValue<BookingStatus>;
  paymentStatus?: FilterValue<PaymentStatus>;
  groundId?: string;
  customerId?: string;
  /** Slot date range; send both or neither. */
  from?: string;
  to?: string;
  /** Booking number, name or phone. */
  search?: string;
  /** Money still owed: overdue, due today, or any. */
  due?: FilterValue<DueFilter>;
  /** Cancelled bookings whose bKash / Nagad refund staff have not yet sent back. */
  refundDue?: boolean;
  sort?: "created" | "slot";
  page?: number;
  limit?: number;
}

const BOOKINGS_KEY = ["bookings"] as const;
const bookingDetailKey = (scope: readonly string[], id: string | undefined) =>
  [...scope, ...BOOKINGS_KEY, "detail", id] as const;

type CachedBookingDetail = BookingDetail & { needsDetailRefresh?: true };

const cleanParams = (filters: object) =>
  Object.fromEntries(
    Object.entries(filters).filter(([, v]) => v !== undefined && v !== "" && v !== "all")
  );

/** Admin bookings list. `counts` ignore the status filter (stat cards). */
export function useBookings(filters: BookingFilters = {}, { enabled = true } = {}) {
  const { client, scope } = useDashboardApi();
  return useQuery<BookingPage>({
    queryKey: [...scope, ...BOOKINGS_KEY, "list", filters],
    queryFn: async ({ signal }) =>
      (await client.get("/admin/bookings", { params: cleanParams(filters), signal })).data.data,
    placeholderData: keepPreviousData,
    enabled,
  });
}

export function useBookingDetail(id: string | undefined) {
  const { client, scope } = useDashboardApi();
  return useQuery<CachedBookingDetail>({
    queryKey: bookingDetailKey(scope, id),
    queryFn: async ({ signal }) => (await client.get(`/admin/bookings/${id}`, { signal })).data.data,
    enabled: !!id,
    retry: false,
  });
}

/** The next pending or confirmed bookings (dashboard home). */
export function useUpcomingBookings(limit = 5) {
  const { client, scope } = useDashboardApi();
  return useQuery<Booking[]>({
    queryKey: [...scope, ...BOOKINGS_KEY, "upcoming", limit],
    queryFn: async () => (await client.get("/admin/bookings/upcoming", { params: { limit } })).data.data,
  });
}

/**
 * Booking changes also move slots, calendar, customer, dashboard and repeat-booking numbers,
 * so refresh them all.
 */
export function useBookingMutation<TVars, TResult>(
  fn: (vars: TVars) => Promise<TResult>,
  updatedBooking?: (result: TResult) => Booking,
) {
  const { scope } = useDashboardApi();
  const qc = useQueryClient();
  return useMutation({
    mutationFn: fn,
    onError: () => { void qc.invalidateQueries({ queryKey: [...scope, ...BOOKINGS_KEY] }); },
    onSuccess: async (result) => {
      const booking = updatedBooking?.(result);
      if (booking) {
        const queryKey = bookingDetailKey(scope, booking.id);
        await qc.cancelQueries({ queryKey, exact: true });
        qc.setQueryData<CachedBookingDetail>(queryKey, (current) => {
          if (!current || Date.parse(current.updatedAt) > Date.parse(booking.updatedAt)) return current;
          // Mutations return the booking summary. The detail read supplies the individual payments and events.
          return {
            ...current,
            ...booking,
            customer: { ...booking.customer, totalBookings: current.customer.totalBookings },
            needsDetailRefresh: true,
          };
        });
      }

      for (const key of [
        BOOKINGS_KEY,
        ["slots"],
        ["calendar"],
        ["customers"],
        ["dashboard"],
        ["booking-series"],
        ["reports"],
      ]) {
        void qc.invalidateQueries({ queryKey: [...scope, ...key] });
      }
    },
  });
}

function useBookingUpdate<TVars>(fn: (vars: TVars) => Promise<Booking>) {
  return useBookingMutation(fn, (booking) => booking);
}

/** Staff booking: walk-in or phone. Price is the slot's price, no service fee. */
export function useCreateBooking() {
  const { client } = useDashboardApi();
  return useBookingMutation(
    async ({ slotIds, ...body }: CreateBookingInput) =>
      (await client.post("/admin/bookings", { ...body, ...staffSlotRequest(slotIds) })).data
        .data as Booking
  );
}

/**
 * Pending staff bookings, portal pay-at-venue bookings, and "Verify" on portal bKash / Nagad
 * bookings (marks their pending payment received). Portal card bookings confirm by payment.
 */
export function useConfirmBooking() {
  const { client } = useDashboardApi();
  return useBookingUpdate(
    async ({
      id,
      ...body
    }: {
      id: string;
      markPaid?: boolean;
      method?: OfflineMethod;
      reference?: string;
      notifyCustomer?: boolean;
    }) => (await client.post(`/admin/bookings/${id}/confirm`, body)).data.data as Booking
  );
}

/**
 * Cancel, or "Decline" a pending booking (also "Reject" for an unverified bKash / Nagad payment, which
 * becomes failed). Card payments are refunded through Stripe; cash, bank, bKash and Nagad are marked refunded.
 */
export function useCancelBooking() {
  const { client } = useDashboardApi();
  return useBookingUpdate(
    async ({
      id,
      ...body
    }: {
      id: string;
      refund: boolean;
      reason?: string;
      notifyCustomer?: boolean;
      rejectWalletPayment?: boolean;
      verifyRequestedWallet?: boolean;
    }) => (await client.post(`/admin/bookings/${id}/cancel`, body)).data.data as Booking
  );
}

/**
 * "Mark no-show" once the slot has started: payments stay (an advance is still revenue), the rest of
 * the due is written off. The shared refresh already covers the dashboard's attention cards.
 */
export function useMarkNoShow() {
  const { client } = useDashboardApi();
  return useBookingUpdate(
    async ({ id, ...body }: { id: string; reason?: string }) =>
      (await client.post(`/admin/bookings/${id}/no-show`, body)).data.data as Booking
  );
}

export function useKeepBookingWithBalance() {
  const { client } = useDashboardApi();
  return useBookingUpdate(async (id: string) =>
    (await client.post(`/admin/bookings/${id}/keep-with-balance`)).data.data as Booking
  );
}

/** Back to completed (slot ended) or confirmed; the due comes back. */
export function useUndoNoShow() {
  const { client } = useDashboardApi();
  return useBookingUpdate(
    async (id: string) =>
      (await client.post(`/admin/bookings/${id}/undo-no-show`)).data.data as Booking
  );
}

/**
 * Staff paid a bKash / Nagad refund back by hand and record it. 409 NO_REFUND_DUE if nothing is due.
 * The shared refresh also covers the dashboard's attention cards.
 */
export function useMarkRefundSent() {
  const { client } = useDashboardApi();
  return useBookingUpdate(
    async ({ id, ...body }: { id: string; paymentId?: string; note?: string }) =>
      (await client.post(`/admin/bookings/${id}/refund-sent`, body)).data.data as Booking
  );
}

/** Records cash, a bank transfer, bKash or Nagad against a booking (collecting a due amount). */
export function useRecordPayment() {
  const { client } = useDashboardApi();
  return useBookingUpdate(
    async ({
      id,
      ...body
    }: {
      id: string;
      amount: number;
      method: OfflineMethod;
      reference?: string;
      note?: string;
    }) => (await client.post(`/admin/bookings/${id}/payments`, body)).data.data as Booking
  );
}

/** Notes and due date; `null` clears a field. */
export function useUpdateBooking() {
  const { client } = useDashboardApi();
  return useBookingUpdate(
    async ({
      id,
      ...body
    }: {
      id: string;
      notes?: string | null;
      dueDate?: string | null;
      dueNote?: string | null;
    }) => (await client.patch(`/admin/bookings/${id}`, body)).data.data as Booking
  );
}

/** `sent: false` when email isn't configured on the server. */
export function useResendConfirmation() {
  const { client } = useDashboardApi();
  return useBookingMutation(
    async (id: string) =>
      (await client.post(`/admin/bookings/${id}/resend-confirmation`)).data.data as { sent: boolean }
  );
}
