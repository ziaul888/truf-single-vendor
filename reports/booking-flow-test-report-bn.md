# কাস্টমার পোর্টাল থেকে অ্যাডমিন বুকিং টেস্ট রিপোর্ট

**পরীক্ষার তারিখ** ২ ডিসেম্বর ২০২৬, ঢাকা সময়। **সংস্করণ** ফ্রন্টএন্ড `569833e` ও Turf API `8cf5f53`। মোবাইল ব্রাউজারে লোকাল Next.js পোর্টাল ও অ্যাডমিন প্যানেল একই NestJS API এবং আলাদা PostgreSQL টেস্ট ডেটাবেস ব্যবহার করেছে। পোর্টালের আগে থেকেই থাকা প্রোফাইল পরিবর্তনগুলো ওয়ার্কিং কপিতে ছিল।

**ফলাফল** Cash বুক করা, অ্যাডমিন থেকে Confirm ও Collect করা, কাস্টমারের বাতিল এবং refund রেকর্ড যাচাই হয়েছে। bKash-এর **Refund pending → Refund sent** এবং Nagad-এর unverified payment reject-ও ব্রাউজারে যাচাই হয়েছে। আরও যাচাইয়ে পাওয়া তিনটি UI সমস্যা সংশোধন করে আবার পরীক্ষা করেছি। Slot Settings-এর একটি পুরোনো test assertion বর্তমান API response-এর সঙ্গে মেলেনি।

## মোবাইল ব্রাউজারে যা যাচাই করেছি

| পরিস্থিতি | দেখা ফল | ফলাফল |
| --- | --- | --- |
| কাস্টমার Ground থেকে সময় বেছে ফোন কোড দিয়ে সাইন ইন করে Cash বুক করে | Confirmation-এ **Waiting for confirmation**। বুকিং `pending`, জমা শূন্য, অন্য কাস্টমারের জন্য স্লট বন্ধ। | পাস |
| অ্যাডমিন Bookings থেকে **View details → Confirm → Collect** করে | একই বুকিং `confirmed` ও `paid`, বাকি শূন্য। কাস্টমার Confirmation-এ **You're booked!** দেখে এবং **My bookings**-এ বুকিংটি পায়। | পাস |
| টাকা নেওয়া Cash বুকিং কাস্টমার সময়সীমার আগে বাতিল করে | **Cancel booking → Yes, cancel** দিলে বুকিং `cancelled`, পেমেন্ট `refunded`। কাস্টমার **Refund recorded** দেখে এবং স্লট আবার বুক করা যায়। টাকার ফেরত দেওয়ার কাজটি ভেন্যু হাতে করে। | পাস |
| কাস্টমার bKash TrxID জমা দিয়ে বাতিলের অনুরোধ করে | **Payment submitted for verification** অবস্থায় **Request cancellation** দেখা যায়। অনুরোধ পাঠালে স্লট রিজার্ভ থাকে। অ্যাডমিন **Verify and cancel** দেওয়ার পর পূর্ণ refund বাকি দেখায় এবং স্লট খোলে। | পাস |
| অ্যাডমিন bKash refund পাঠানোর রেকর্ড করে | **Mark refund sent** ও কারণ সেভ করার পর অ্যাডমিন রেকর্ডে পাঠানোর সময় আসে। কাস্টমারের **Refund pending** বদলে **Refund sent** হয়। এই ধাপে অ্যাপ শুধু রেকর্ড রাখে। | পাস |
| ভেরিফাই না হওয়া Nagad পেমেন্ট অ্যাডমিন Reject করে | পেমেন্ট `failed`, বুকিং `cancelled`, refund বাকি নেই। কাস্টমার বাতিল দেখতে পায় এবং স্লট খোলে। | পাস |
| বাতিলের সময়সীমার ভেতরে একটি Paid Cash বুকিং | কাস্টমারের **Cancel booking** লুকায়, সরাসরি API অনুরোধেও `CANCELLATION_WINDOW_PASSED`। অ্যাডমিন শেষ সময়ের আগে বাতিল করতে পারে। **Issue full refund** বন্ধ করলে টাকা গ্রহণের রেকর্ড থাকে এবং কাস্টমার **No refund issued** দেখে। টেস্টের cutoff ফিরিয়ে নেওয়ার পর স্লট আবার অনলাইনে দেখা গেছে। | পাস |

## আবার টেস্ট করে পাওয়া সমস্যা

প্রথম ব্রাউজার পরীক্ষায় অ্যাডমিনের প্রতিটি পরিবর্তনের পর কাস্টমার পেজ রিলোড করে ফল মিলিয়েছিলাম। এতে সর্বশেষ তথ্য ঠিকমতো আসে কি না যাচাই হয়েছিল। পেজ খোলা রেখে স্ট্যাটাস বদলায় কি না আলাদা করে দেখা হয়েছিল পরের রানে।

| সমস্যা | কীভাবে দেখা গেছে | প্রভাব |
| --- | --- | --- |
| খোলা কাস্টমার পেজে বুকিং ও refund স্ট্যাটাস পুরোনো থাকে | Cash Confirm করার পর API `confirmed` দিয়েছে। খোলা পেজে **Waiting for confirmation** রয়ে গেছে। bKash বাতিলের পর পেজে **Payment submitted for verification** এবং refund পাঠানোর রেকর্ডের পর **Refund pending** রয়ে গেছে। প্রতিবার ব্রাউজারের ঘড়ি ৩০ সেকেন্ড এগিয়ে দেখেছি, বুকিং স্ট্যাটাসের নতুন GET-এর সংখ্যা শূন্য। রিলোডে সঠিক স্ট্যাটাস এসেছে। | কাস্টমার নিশ্চিত বুকিং, বাতিল বা ফেরতের সর্বশেষ অবস্থা দেরিতে দেখে। |
| Owner sign-in বুকিং লিংকের গন্তব্য হারায় | সাইন আউট অবস্থায় `/dashboard/bookings` খুললে sign-in URL-এ `from=/dashboard/bookings` থাকে। সেটআপ শেষ করা owner সাইন ইন করলে `/dashboard`-এ যায়। | Bookings আবার মেনু থেকে খুলতে হয়। |
| সাইন আউট অবস্থায় checkout-এ একই sign-in লিংক দুবার | মোবাইল Cash checkout-এর নির্দেশনার পাশে এবং নিচের action bar-এ **Sign in with phone** আছে। দুটোই একই sign-in dialog খোলে। | একই কাজের জন্য দুটো লিংক দেখা যায়। |

### সংশোধনের পর ব্রাউজার টেস্ট

- Customer Confirmation পেজে সক্রিয় বুকিং ও অপেক্ষায় থাকা refund প্রতি ১৫ সেকেন্ডে আপডেট হয়। ট্যাবে ফিরলেও নতুন স্ট্যাটাস আনে। রিলোড ছাড়াই Cash Confirm ও Collect, bKash বাতিল ও refund পাঠানোর রেকর্ড এবং Nagad Reject দেখা গেছে। bKash refund-এর **Sent** স্ট্যাটাস এলে পর্যায়ক্রমিক refresh বন্ধ হয়েছে। [Confirmation refresh](../apps/portal/src/components/portal/confirmation/confirmation-view.tsx#L34)
- Owner সাইন ইন করার পর আগের ফিল্টারসহ Bookings-এ ফিরেছে। মেয়াদ শেষ হওয়া সেশন দিয়ে `/admin` লিংক খুলেও পুনরায় সাইন ইন করার পর আগের গন্তব্য পাওয়া গেছে। [Owner sign-in redirect](../apps/admin/src/components/features/login/login-form.tsx#L72)
- মোবাইলে Cash ও bKash checkout-এ একটি ফোন sign-in লিংক দেখা গেছে। Card অপশনটি UI পরীক্ষায় আলাদা করে চালু করে দেখেছি, অতিথির জন্য payment action এবং একটি ঐচ্ছিক ফোন sign-in লিংক আছে। [Checkout action](../apps/portal/src/components/portal/checkout/checkout-form.tsx#L242)

## কখন বাতিল করা যায়

- কাস্টমার পোর্টাল থেকে করা `pending` বা `confirmed` বুকিং নিজে বাতিল করতে পারে, যদি প্রথম স্লট শুরু হতে নির্ধারিত সময়ের **চেয়ে বেশি** বাকি থাকে এবং কোনও পেমেন্ট যাচাইয়ে আটকে না থাকে। ডিফল্ট cutoff **২ ঘণ্টা**। অ্যাডমিনে **Settings → Booking → Cancellation cutoff** থেকে সেটি দেখা যায়। ডিফল্ট থাকলে ১৮:০০-এর স্লট ১৫:৫৯-এ বাতিল করা যায়। ১৬:০০ থেকে অনলাইন বুক ও বাতিল বন্ধ। ৩০ মিনিটে শুরু হওয়া স্লটেও প্রকৃত শুরুর সময় ধরে হিসাব হয়।
- যাচাইাধীন bKash বা Nagad পেমেন্টের সময় কাস্টমার cutoff-এর আগে একবার **Request cancellation** দিতে পারে। অ্যাডমিন পেমেন্ট মিলিয়ে **Verify and cancel** দিতে পারে। পেমেন্ট না মিললে **Reject payment** দেওয়া যায়। অ্যাডমিন প্যানেলে তৈরি বুকিং বাতিলের জন্য কাস্টমার ভেন্যুর সঙ্গে যোগাযোগ করে।
- অ্যাডমিন সাধারণ `pending` বা `confirmed` বুকিং শেষ স্লট শেষ হওয়ার আগে বাতিল করতে পারে। Completed, No-show বা আগে বাতিল করা বুকিং সাধারণ Cancel গ্রহণ করে না। যাচাই না হওয়া ওয়ালেট পেমেন্টের Reject শেষ সময়ের পরও করা যায়।
- এক বুকিংয়ে কয়েকটি স্লট থাকলে কাস্টমারের cutoff প্রথম স্লট থেকে এবং অ্যাডমিনের শেষ সময় শেষ স্লট থেকে গণনা হয়। পুরো বুকিং একসঙ্গে বাতিল হয়। স্লট মুক্ত হলেও অনলাইন cutoff পেরিয়ে গেলে বা মাঠ বন্ধ থাকলে সেটি কাস্টমারের জন্য বুকযোগ্য হয় না।

ডিফল্ট সীমার ঠিক দুই ঘণ্টায় বাতিল প্রত্যাখ্যান unit test-এ যাচাই হয়েছে। ৯০ মিনিটের স্লটে অর্ধঘণ্টার শুরু ধরে cutoff-এর দুই পাশ API টেস্টে যাচাই হয়েছে। ব্রাউজারে সময়সীমার ভেতরের অবস্থা দেখতে সাময়িকভাবে টেস্ট ভেন্যুর cutoff বাড়িয়ে পরে ফিরিয়ে দিয়েছি। [বাতিলের নিয়ম](../../turf-api/src/bookings/booking-cancellation.service.ts) · [Wallet অনুরোধের টেস্ট](../../turf-api/test/wallet-review.e2e-spec.ts) · [৯০ মিনিটের স্লট টেস্ট](../../turf-api/test/slot-90.e2e-spec.ts)

## টাকা কীভাবে ফেরত যায়

| পেমেন্ট | বাতিলে কী হয় | কোথায় যাচাই হয়েছে |
| --- | --- | --- |
| টাকা নেওয়া হয়নি | বুকিং বাতিল ও স্লট মুক্ত হয়। ফেরত দেওয়ার টাকা নেই। | API |
| Cash বা bank transfer | যোগ্য কাস্টমার বাতিলে নেওয়া টাকা পূর্ণ ফেরতের জন্য রেকর্ড হয়। অ্যাডমিন বাতিলে **Issue full refund** চালু থাকলে একই রেকর্ড তৈরি হয়। ভেন্যু আসল টাকা হাতে বা ব্যাংকের মাধ্যমে ফেরত দেয়। কাস্টমার **Refund recorded** দেখতে পারে। | Cash ব্রাউজার ও API, bank transfer API |
| যাচাই করা bKash বা Nagad | পেমেন্টের পূর্ণ ফেরত **To send** তালিকায় আসে। ভেন্যু নিজের ওয়ালেট অ্যাপ থেকে পাঠিয়ে তারপর **Mark refund sent** চাপলে সময়, কর্মী ও কারণ রেকর্ড হয়। দ্বিতীয়বার রেকর্ড করতে গেলে `NO_REFUND_DUE`। | bKash ব্রাউজার ও API, Nagad API |
| যাচাইয়ের আগেই Wallet Reject | পেমেন্ট `failed` হয়, স্লট মুক্ত হয়। অ্যাপে refund বাকি তৈরি হয় না। | Nagad ব্রাউজার, bKash ও Nagad API |
| Stripe card | যেখানে Card checkout চালু, সফল পেমেন্টে webhook বুকিং Confirm করে। যোগ্য পূর্ণ ফেরতে অ্যাপ Stripe-কে একই পেমেন্টের refund করতে বলে এবং refund ID রাখে। Stripe কল ব্যর্থ হলে `REFUND_FAILED`। | পুরোনো একক-ভেন্যুর API পথে নকল Stripe দিয়ে যাচাই। এই সংস্করণের `/turf/<slug>` checkout-এ Card বন্ধ। |
| অ্যাডমিন ফেরত ছাড়া বাতিল করে | যাচাই করা টাকা গ্রহণের রেকর্ড থাকে। বুকিং বাতিল ও স্লট মুক্ত হয়। | Cash ব্রাউজার ও API |

**Refund sent** বা **Refund recorded** অ্যাপে সংরক্ষিত অবস্থা। পরীক্ষায় refund request ও অ্যাপের রেকর্ড যাচাই করেছি। ব্যাংক বা ওয়ালেটে আসল টাকা পৌঁছানো এবং SMS বা ইমেইল ডেলিভারি এই লোকাল পরীক্ষার বাইরে ছিল। [Refund টেস্ট](../../turf-api/test/refund-tracking.e2e-spec.ts) · [Stripe কল](../../turf-api/src/payments/stripe.service.ts) · [Card প্রাপ্যতার নিয়ম](../../turf-api/src/bookings/portal-methods.ts)

## আরও যে বুকিং আচরণগুলো পরীক্ষা হয়েছে

| বিষয় | API ও unit test-এ দেখা ফল |
| --- | --- |
| Checkout ও স্লট রক্ষা | Cash ও Wallet-এ ফোন সেশন লাগে। প্রতি ফোনে সর্বোচ্চ ৩টি খোলা unpaid বুকিং। দ্রুত বারবার checkout-এ rate limit আসে। দুজন একই স্লট চাইলে একজন সফল হয়। বন্ধ দিনের স্লট খালি থাকলেও বুকিং আটকে যায়। |
| Card hold ও webhook | পেমেন্টের সময় স্লট সাময়িক hold হয়। hold শেষ হলে স্লট ছাড়া হয়। দেরিতে পেমেন্ট সফল হওয়ার সময় স্লট পাওয়া গেলে বুকিং Confirm হয়। অন্য কেউ স্লট নিয়ে থাকলে সেই দেরিতে আসা পেমেন্টের refund চাওয়া হয়। একই webhook পুনরায় এলে পেমেন্ট দ্বিগুণ রেকর্ড হয় না। |
| Wallet যাচাই | যাচাইয়ের আগে টাকা আদায় দেখায় না এবং আরেকবার payment collect করা যায় না। একই পদ্ধতিতে ব্যবহৃত সক্রিয় TrxID আবার নিলে API আটকায়। Verify ও Reject একসঙ্গে হলে একটি সিদ্ধান্ত কার্যকর হয়। |
| Booking money ও বাকি টাকা | চালু থাকলে Cash বুকিংয়ে নির্ধারিত অগ্রিম Wallet দিয়ে জমা দিতে হয়। যাচাইয়ের পরে বাকি দেখায়। বাকি দেওয়ার আলাদা deadline চালু থাকলে সাধারণ expiry-তে স্লট মুক্ত হয় এবং আগে যাচাই করা অগ্রিম থাকে। সময়মতো জমা দিয়ে যাচাইয়ে থাকলে বুকিং সুরক্ষিত থাকে। সব Wallet অনুপলব্ধ হওয়া বা deadline-এর পরে প্রথম অগ্রিম যাচাইয়ের মতো ক্ষেত্রে refund queue হয়। |
| Multi-slot ও repeat booking | সেটিং চালু থাকলে একই Ground ও তারিখে অনুমোদিত সীমার মধ্যে স্লট নেওয়া যায়। একটি স্লট দখল হয়ে গেলে আংশিক বুকিং তৈরি হয় না। বাতিলে সব স্লট মুক্ত হয়। Repeat booking-এ তারিখ, দখল হওয়া স্লট, বাকি টাকা ও পরের বুকিং বন্ধ করার হিসাব পরীক্ষা হয়েছে। |
| Walk-in, No-show ও undo | স্টাফ চলতি স্লটে walk-in বুক করতে পারে, শেষ হওয়া স্লটে পারে না। No-show বাকি টাকা হিসাব থেকে বাদ দেয়, নেওয়া অগ্রিম থাকে এবং স্লট বুকড থাকে। Undo করলে বাকি টাকা ফিরে আসে। |
| অ্যাডমিন তালিকা, হিসাব ও অনুমতি | Bookings, Calendar, Activity, refund filters, Dashboard এবং Sales report-এ বুকিং ও পেমেন্ট যাচাই হয়েছে। Refund হিসাব হয় রেকর্ডের তারিখে। Owner API-তে অন্য টার্ফের বুকিং দেখা যায় না। Plan ও role অনুযায়ী মডিউল এবং সেটিং নিয়ন্ত্রণও যাচাই হয়েছে। |

স্বয়ংক্রিয় টেস্টগুলোতে এই ফলগুলোর ধাপ ও চেক দেওয়া আছে। [মূল বুকিং যাত্রা](../../turf-api/test/booking-journey.e2e-spec.ts) · [Checkout সীমা](../../turf-api/test/checkout-limits.e2e-spec.ts) · [Hold race](../../turf-api/test/hold-release.e2e-spec.ts) · [অগ্রিম ও বাকি](../../turf-api/test/cash-deposit.e2e-spec.ts) · [Multi-slot](../../turf-api/test/multi-slot-bookings.e2e-spec.ts) · [Repeat booking](../../turf-api/test/booking-series.e2e-spec.ts) · [No-show](../../turf-api/test/no-show.e2e-spec.ts) · [Owner ও টার্ফ আলাদা রাখা](../../turf-api/test/owner-operations.e2e-spec.ts)

## টেস্টের হিসাব ও পাওয়া অমিল

| রান | ফল |
| --- | --- |
| Booking ও Booking Series unit test | ২৩ ফাইলে ৩১৪ পাস |
| মূল booking API end-to-end | ১৯ ফাইলে ১৮৩ পাস |
| বাড়তি Slots, Ground schedule, slot rollout ও Dashboard end-to-end | ৪ ফাইলে ৪৮ পাস, ১ ফেল |
| Portal request ও navigation test | ৮ পাস |
| লোকাল Chromium, মোবাইল ৩৯০ × ৮৪৪ | মূল প্রবাহ ও তিনটি UI সংশোধনের পুনঃপরীক্ষা পাস। |

`slots.e2e-spec.ts`-এ Slot Settings response-এর সম্পূর্ণ object মেলানো হয়। বর্তমান API-এর `balanceDueHours: 0` ফিল্ডটি পুরোনো expected object-এ বাদ পড়েছে। অস্থায়ী টেস্ট কপির expected object-এ ফিল্ডটি যোগ করে একই টেস্ট চালালে পাস করেছে। [ব্যর্থ assertion](../../turf-api/test/slots.e2e-spec.ts#L536) · [সেটিংসের বর্তমান ডিফল্ট](../../turf-api/src/slots/slot-settings.service.ts#L11)
