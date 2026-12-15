import { useEffect, useId, useRef, useState, type FormEvent } from "react";
import {
  ArrowLeft,
  BedDouble,
  CalendarRange,
  Check,
  Copy,
  Droplets,
  Home,
  MapPin,
  MessageCircle,
  Plus,
  ShieldCheck,
  Sun,
  Upload,
  Users,
  X,
} from "lucide-react";
import { clsx } from "clsx";
import {
  ACCOUNT,
  BED,
  GROUP_LINK,
  ROOM,
  STAY_LABEL,
  VENUE,
  bookingMessage,
  digitsOnly,
  feeRows,
  makeRef,
  naira,
  stayTotal,
  type Booking,
  type Gender,
  type Guest,
  type StayKind,
} from "@/lib/stay";

const STORE = "ymr-tol-booking";

const HOSTEL_POINTS = [
  "Bunk bed space for the whole stay",
  "Up to 10 people in a room",
  "Light all day and night, and water",
];

const ROOM_POINTS = [
  "Private room and parlour with air conditioning",
  "Reserved for the whole stay",
  "Light all day and night, and water",
];

export function StayPage() {
  const [kind, setKind] = useState<StayKind>("hostel");
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [guests, setGuests] = useState<Guest[]>([{ name: "", gender: "Male" }]);
  const [sharing, setSharing] = useState("");
  const [error, setError] = useState("");
  const [booking, setBooking] = useState<Booking | null>(null);
  const [sent, setSent] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [proof, setProof] = useState<File | null>(null);
  const [proofUrl, setProofUrl] = useState<string | null>(null);
  const [step, setStep] = useState<"details" | "pay">("details");
  const payRef = useRef<HTMLElement>(null);
  const groupRef = useRef<HTMLElement>(null);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const proofInput = useId();

  const total = stayTotal(kind, guests.length);
  const activeStep = sent ? 3 : step === "pay" ? (proof ? 2 : 1) : 0;

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem(STORE);
      if (!raw) return;
      const saved = JSON.parse(raw) as { booking?: Booking; sent?: boolean };
      if (!saved.booking) return;
      setBooking(saved.booking);
      setSent(Boolean(saved.sent));
      setKind(saved.booking.kind);
      setName(saved.booking.booker);
      setPhone(saved.booking.phone);
      setGuests(saved.booking.guests.length ? saved.booking.guests : [{ name: "", gender: "Male" }]);
      setSharing(saved.booking.sharing);
      setStep("pay");
    } catch {
      /* keep a fresh form */
    }
  }, []);

  useEffect(() => {
    return () => {
      if (proofUrl) URL.revokeObjectURL(proofUrl);
    };
  }, [proofUrl]);

  useEffect(() => {
    if (step === "pay") payRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [step]);

  useEffect(() => {
    if (sent) groupRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });
  }, [sent]);

  function remember(next: Booking, isSent: boolean) {
    setBooking(next);
    setSent(isSent);
    sessionStorage.setItem(STORE, JSON.stringify({ booking: next, sent: isSent }));
  }

  function onProof(file: File | undefined) {
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Attach a photo or screenshot of your payment receipt.");
      return;
    }
    setError("");
    setSent(false);
    if (booking) sessionStorage.setItem(STORE, JSON.stringify({ booking, sent: false }));
    setProof(file);
    setProofUrl((current) => {
      if (current) URL.revokeObjectURL(current);
      return URL.createObjectURL(file);
    });
  }

  function submit(event: FormEvent) {
    event.preventDefault();
    const booker = name.trim();
    const phoneDigits = digitsOnly(phone);
    if (!booker) {
      setError("Enter the name of the person booking.");
      nameRef.current?.focus();
      return;
    }
    if (phoneDigits.length < 10 || phoneDigits.length > 13) {
      setError("Enter a valid phone number.");
      phoneRef.current?.focus();
      return;
    }
    if (kind === "hostel" && guests.some((guest) => !guest.name.trim())) {
      setError("Add every guest’s name, or remove the empty row.");
      return;
    }
    setError("");
    const next: Booking = {
      ref: booking?.ref ?? makeRef(),
      booker,
      phone: phone.trim(),
      kind,
      guests: guests.map((guest) => ({ name: guest.name.trim(), gender: guest.gender })),
      sharing,
      total: stayTotal(kind, guests.length),
    };
    remember(next, false);
    setStep("pay");
  }

  async function copyText(id: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(id);
      window.setTimeout(() => setCopied((current) => (current === id ? null : current)), 1600);
    } catch {
      setError("Could not copy. Select the number and copy it yourself.");
    }
  }

  async function sendReceipt() {
    if (!booking) return;
    if (!proof) {
      setError("Attach your payment receipt, then send it.");
      return;
    }
    setError("");
    const text = bookingMessage(booking);
    const payload = { title: `Tree of Life receipt ${booking.ref}`, text, files: [proof] };
    try {
      if (navigator.canShare?.(payload)) {
        await navigator.share(payload);
        remember(booking, true);
        return;
      }
    } catch (err) {
      if (err instanceof DOMException && err.name === "AbortError") return;
    }
    try {
      await navigator.clipboard.writeText(text);
      setCopied("msg");
    } catch {
      setError("Could not open WhatsApp. Copy the booking and send the receipt yourself.");
    }
    remember(booking, true);
  }

  function askToJoin() {
    if (!GROUP_LINK) return;
    window.open(GROUP_LINK, "_blank", "noopener,noreferrer");
  }

  return (
    <div className="min-h-screen">
      <div className="h-1 bg-brand" />
      <main className="mx-auto w-full max-w-5xl px-5 pb-16 pt-6">
        <header className="flex items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-widest text-brand">YMR</p>
            <p className="font-display text-2xl leading-none">Accommodation</p>
          </div>
          <a
            href="#book"
            className="inline-flex h-11 items-center rounded-control bg-brand px-4 text-sm font-semibold text-on-brand transition-colors duration-150 hover:bg-brand-deep"
          >
            Book a stay
          </a>
        </header>

        <section className="pb-8 pt-12">
          <p className="text-sm font-semibold text-tint-ink">{VENUE}</p>
          <h1 className="mt-3 max-w-3xl font-display text-4xl leading-none tracking-tight text-balance text-ink sm:text-6xl">
            Stay close. <span className="text-brand">Rest well</span> for the whole programme.
          </h1>
          <p className="mt-5 max-w-xl text-pretty text-lg text-muted">
            Book a bed space or a full air-conditioned room for {STAY_LABEL}. One booking can cover you and
            the people coming with you.
          </p>
          <ul className="mt-6 flex flex-wrap gap-x-5 gap-y-2 text-sm font-semibold">
            <Fact icon={MapPin} label={VENUE} />
            <Fact icon={Sun} label="Light all day and night" />
            <Fact icon={Droplets} label="Water available" />
            <Fact icon={CalendarRange} label="26th – 30th" />
          </ul>
          <ol className="mt-8 grid grid-cols-2 gap-3 sm:grid-cols-4">
            {["Choose a stay", "Transfer the total", "Send your receipt", "Join the group"].map((label, index) => (
              <li
                key={label}
                className={clsx(
                  "rounded-control border px-3 py-3",
                  index <= activeStep ? "border-brand bg-tint" : "border-line bg-card",
                )}
              >
                <span className="text-xs font-semibold text-muted">0{index + 1}</span>
                <span className="mt-1 block text-sm font-semibold leading-snug">{label}</span>
              </li>
            ))}
          </ol>
        </section>

        <section className="grid gap-4 md:grid-cols-2" aria-label="Accommodation options">
          <OptionCard
            selected={kind === "hostel"}
            onSelect={() => setKind("hostel")}
            icon={BedDouble}
            title="Hostel bed space"
            price={naira(BED)}
            unit="per bunk, whole stay"
            points={HOSTEL_POINTS}
          />
          <OptionCard
            selected={kind === "room"}
            onSelect={() => setKind("room")}
            icon={Home}
            title="Room and parlour"
            price={naira(ROOM)}
            unit="whole stay"
            points={ROOM_POINTS}
          />
        </section>

        {step === "details" ? (
        <section className="mt-10" aria-labelledby="pay-heading">
          <div className="max-w-2xl">
            <h2 id="pay-heading" className="font-display text-3xl tracking-tight">
              Pay into this account
            </h2>
            <p className="mt-2 text-pretty text-muted">
              This stay is not from the YMR accommodation table. Transfer the exact total to {ACCOUNT.name} as{" "}
              {ACCOUNT.banks}. The name on the alert must match. If it does not, do not pay.
            </p>
          </div>
          <div className="mt-5 max-w-xl">
            <AccountCard
              banks={ACCOUNT.banks}
              name={ACCOUNT.name}
              number={ACCOUNT.number}
              copied={copied === ACCOUNT.id}
              onCopy={() => copyText(ACCOUNT.id, ACCOUNT.number)}
            />
          </div>
          <FeeCompare amount={total} />
        </section>
        ) : null}

        {step === "details" ? (
          <section id="book" className="mt-10 rounded-panel border border-line bg-card p-6">
            <h2 className="font-display text-3xl tracking-tight">Book your stay</h2>
            <p className="mt-2 max-w-xl text-pretty text-muted">
              You get a reference for the transfer narration. After the money lands, attach the receipt. That
              payment is what opens the accommodation group.
            </p>
            <form className="mt-6" onSubmit={submit} noValidate>
              <div className="grid gap-4 sm:grid-cols-2">
                <label className="block text-sm font-semibold">
                  Your full name
                  <input
                    ref={nameRef}
                    className="mt-2 h-12 w-full rounded-control border border-line bg-paper px-3 font-medium outline-none focus:border-brand"
                    value={name}
                    autoComplete="name"
                    placeholder="Name of person booking"
                    onChange={(event) => setName(event.target.value)}
                  />
                </label>
                <label className="block text-sm font-semibold">
                  Phone / WhatsApp
                  <input
                    ref={phoneRef}
                    className="mt-2 h-12 w-full rounded-control border border-line bg-paper px-3 font-medium outline-none focus:border-brand"
                    value={phone}
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    placeholder="0801 234 5678"
                    onChange={(event) => setPhone(event.target.value)}
                  />
                </label>
              </div>

              <fieldset className="mt-5">
                <legend className="text-sm font-semibold">What would you like?</legend>
                <div className="mt-2 grid gap-3 sm:grid-cols-2">
                  <Choice
                    pressed={kind === "hostel"}
                    title="Hostel bed space"
                    detail={`${naira(BED)} each`}
                    onClick={() => setKind("hostel")}
                  />
                  <Choice
                    pressed={kind === "room"}
                    title="Room and parlour"
                    detail={`${naira(ROOM)} whole stay`}
                    onClick={() => setKind("room")}
                  />
                </div>
              </fieldset>

              {kind === "hostel" ? (
                <div className="mt-5">
                  <p className="text-sm font-semibold">Who is staying?</p>
                  <p className="mt-1 text-sm text-muted">Add everyone this booking covers, including you.</p>
                  <div className="mt-3 grid gap-3">
                    {guests.map((guest, index) => (
                      <div key={index} className="grid min-w-0 gap-2">
                        <input
                          className="h-12 w-full min-w-0 rounded-control border border-line bg-paper px-3 font-medium outline-none focus:border-brand"
                          value={guest.name}
                          aria-label={`Guest ${index + 1} full name`}
                          placeholder={`Guest ${index + 1} full name`}
                          onChange={(event) => {
                            const value = event.target.value;
                            setGuests((rows) => rows.map((row, i) => (i === index ? { ...row, name: value } : row)));
                          }}
                        />
                        <div className="flex min-w-0 gap-2">
                          <select
                            className="h-12 min-w-0 flex-1 rounded-control border border-line bg-paper px-3 font-medium outline-none focus:border-brand"
                            value={guest.gender}
                            aria-label={`Guest ${index + 1} gender`}
                            onChange={(event) => {
                              const gender = event.target.value as Gender;
                              setGuests((rows) => rows.map((row, i) => (i === index ? { ...row, gender } : row)));
                            }}
                          >
                            <option>Male</option>
                            <option>Female</option>
                          </select>
                          <button
                            type="button"
                            className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-control border border-line bg-paper disabled:opacity-40"
                            aria-label={`Remove guest ${index + 1}`}
                            disabled={guests.length < 2}
                            onClick={() => setGuests((rows) => rows.filter((_, i) => i !== index))}
                          >
                            <X className="size-4" aria-hidden />
                          </button>
                        </div>
                      </div>
                    ))}
                  </div>
                  <button
                    type="button"
                    className="mt-3 inline-flex h-11 items-center gap-2 rounded-control border border-line px-4 text-sm font-semibold hover:bg-paper"
                    onClick={() => setGuests((rows) => [...rows, { name: "", gender: "Male" }])}
                  >
                    <Plus className="size-4" aria-hidden />
                    Add another person
                  </button>
                </div>
              ) : (
                <label className="mt-5 block text-sm font-semibold">
                  Names of the people sharing
                  <span className="ml-2 font-medium text-muted">Optional</span>
                  <textarea
                    className="mt-2 w-full rounded-control border border-line bg-paper px-3 py-3 font-medium outline-none focus:border-brand"
                    rows={3}
                    value={sharing}
                    placeholder="e.g. Pastor and Mrs Ade"
                    onChange={(event) => setSharing(event.target.value)}
                  />
                </label>
              )}

              <div className="mt-6 flex flex-wrap items-center justify-between gap-3 rounded-panel bg-tint px-4 py-4">
                <div>
                  <p className="text-sm font-semibold text-tint-ink">Total for the whole stay</p>
                  <p className="text-sm text-muted">
                    {kind === "hostel"
                      ? `${guests.length} bed space${guests.length > 1 ? "s" : ""} × ${naira(BED)}`
                      : "Room and parlour with air conditioning"}
                  </p>
                </div>
                <p className="font-display text-3xl tabular-nums text-tint-ink">{naira(total)}</p>
              </div>

              <p className="mt-4 min-h-5 text-sm font-semibold text-danger" role="alert">
                {error}
              </p>
              <button
                type="submit"
                className="inline-flex h-12 w-full items-center justify-center rounded-control bg-brand px-5 text-base font-semibold text-on-brand transition-colors duration-150 hover:bg-brand-deep sm:w-auto"
              >
                Continue to payment
              </button>
            </form>
          </section>
        ) : booking ? (
          <section id="book" ref={payRef} className="mt-10 scroll-mt-6 rounded-panel border border-line bg-card p-6">
            <button
              type="button"
              className="inline-flex h-10 items-center gap-2 text-sm font-semibold text-muted hover:text-ink"
              onClick={() => {
                setStep("details");
                setError("");
              }}
            >
              <ArrowLeft className="size-4" aria-hidden />
              Edit booking
            </button>
            <h2 className="mt-3 font-display text-3xl tracking-tight">Transfer, then send the receipt</h2>
            <p className="mt-2 max-w-xl text-pretty text-muted">
              Pay {naira(booking.total)} to {ACCOUNT.name} ({ACCOUNT.banks}) and put{" "}
              <span className="font-semibold text-ink">{booking.ref}</span> in the narration. Attach the receipt.
              Once it is sent, you can join the group.
            </p>

            <div className="mt-5 grid gap-4 rounded-control bg-paper p-4 sm:grid-cols-2">
              <Summary booking={booking} />
              <div>
                <p className="text-sm font-semibold text-muted">Amount to transfer</p>
                <p className="font-display text-4xl tabular-nums text-brand">{naira(booking.total)}</p>
                <p className="mt-3 text-sm font-semibold">Narration</p>
                <p className="font-mono text-lg font-semibold tracking-wide">{booking.ref}</p>
                <button
                  type="button"
                  className="mt-3 inline-flex h-10 items-center gap-2 text-sm font-semibold text-brand"
                  onClick={() => copyText("ref", booking.ref)}
                >
                  {copied === "ref" ? <Check className="size-4" aria-hidden /> : <Copy className="size-4" aria-hidden />}
                  {copied === "ref" ? "Copied" : "Copy reference"}
                </button>
              </div>
            </div>

            <div className="mt-4 max-w-xl">
              <AccountCard
                banks={ACCOUNT.banks}
                name={ACCOUNT.name}
                number={ACCOUNT.number}
                copied={copied === `pay-${ACCOUNT.id}`}
                onCopy={() => copyText(`pay-${ACCOUNT.id}`, ACCOUNT.number)}
              />
            </div>
            <FeeCompare amount={booking.total} />

            <div className="mt-6">
              <label
                htmlFor={proofInput}
                className="flex cursor-pointer flex-col items-center justify-center rounded-panel border border-dashed border-line bg-paper px-4 py-8 text-center hover:border-brand"
              >
                <Upload className="size-5 text-brand" aria-hidden />
                <span className="mt-3 font-semibold">Attach payment receipt</span>
                <span className="mt-1 max-w-sm text-sm text-muted">
                  Screenshot or photo of the transfer to {ACCOUNT.name}. Sending it unlocks the group.
                </span>
              </label>
              <input
                id={proofInput}
                className="sr-only"
                type="file"
                accept="image/*"
                onChange={(event) => onProof(event.target.files?.[0])}
              />
              {proofUrl ? (
                <figure className="mt-4">
                  <img
                    src={proofUrl}
                    alt="Payment receipt preview"
                    className="max-h-80 w-full rounded-control border border-line object-contain bg-paper"
                  />
                  <figcaption className="mt-2 text-sm text-muted">{proof?.name}</figcaption>
                </figure>
              ) : null}
            </div>

            <p className="mt-4 min-h-5 text-sm font-semibold text-danger" role="alert">
              {error}
            </p>

            <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
              <button
                type="button"
                className="inline-flex h-12 items-center justify-center gap-2 rounded-control bg-brand px-5 font-semibold text-on-brand transition-colors duration-150 hover:bg-brand-deep disabled:cursor-not-allowed disabled:opacity-50"
                disabled={!proof}
                onClick={() => void sendReceipt()}
              >
                <MessageCircle className="size-4" aria-hidden />
                Send receipt on WhatsApp
              </button>
              <button
                type="button"
                className="inline-flex h-12 items-center justify-center rounded-control border border-line px-5 font-semibold hover:bg-paper"
                onClick={() => booking && copyText("msg", bookingMessage(booking))}
              >
                {copied === "msg" ? "Booking copied" : "Copy booking"}
              </button>
            </div>
            <p className="mt-3 text-sm text-muted">
              On a phone, the receipt image goes with the message. On a computer, attach the same screenshot in
              WhatsApp.
            </p>

            {sent ? (
              <section ref={groupRef} className="rise mt-6 rounded-panel bg-tint p-5" aria-labelledby="group-heading">
                <div className="flex items-start gap-3">
                  <ShieldCheck className="mt-1 size-5 shrink-0 text-tint-ink" aria-hidden />
                  <div>
                    <h3 id="group-heading" className="font-display text-2xl tracking-tight text-tint-ink">
                      Payment in. Join the group.
                    </h3>
                    <p className="mt-2 max-w-xl text-pretty text-sm text-ink">
                      Reference {booking.ref} is paid to {ACCOUNT.name}. You can join the Tree of Life
                      accommodation group.
                    </p>
                    {GROUP_LINK ? (
                      <button
                        type="button"
                        className="mt-4 inline-flex h-12 items-center justify-center gap-2 rounded-control bg-brand px-5 font-semibold text-on-brand hover:bg-brand-deep"
                        onClick={askToJoin}
                      >
                        <Users className="size-4" aria-hidden />
                        Join the accommodation group
                      </button>
                    ) : null}
                  </div>
                </div>
              </section>
            ) : null}
          </section>
        ) : null}
      </main>
      <footer className="px-5 pb-10 text-center text-sm text-muted">
        YMR Accommodation · {VENUE} · {STAY_LABEL}
      </footer>
    </div>
  );
}

function Fact({ icon: Icon, label }: { icon: typeof MapPin; label: string }) {
  return (
    <li className="inline-flex items-center gap-2">
      <Icon className="size-4 text-brand" aria-hidden />
      {label}
    </li>
  );
}

function OptionCard({
  selected,
  onSelect,
  icon: Icon,
  title,
  price,
  unit,
  points,
}: {
  selected: boolean;
  onSelect: () => void;
  icon: typeof BedDouble;
  title: string;
  price: string;
  unit: string;
  points: string[];
}) {
  return (
    <button
      type="button"
      aria-pressed={selected}
      onClick={onSelect}
      className={clsx(
        "rounded-panel border p-6 text-left transition-colors duration-150",
        selected ? "border-brand bg-tint" : "border-line bg-card hover:border-brand",
      )}
    >
      <span className="inline-flex size-10 items-center justify-center rounded-control bg-card text-brand">
        <Icon className="size-5" aria-hidden />
      </span>
      <span className="mt-4 block font-display text-2xl tracking-tight">{title}</span>
      <span className="mt-2 block font-display text-4xl tabular-nums text-brand">{price}</span>
      <span className="mt-1 block text-sm font-medium text-muted">{unit}</span>
      <ul className="mt-4 grid gap-2">
        {points.map((point) => (
          <li key={point} className="flex gap-2 text-sm font-medium">
            <Check className="mt-0.5 size-4 shrink-0 text-brand" aria-hidden />
            <span>{point}</span>
          </li>
        ))}
      </ul>
    </button>
  );
}

function Choice({
  pressed,
  title,
  detail,
  onClick,
}: {
  pressed: boolean;
  title: string;
  detail: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={pressed}
      onClick={onClick}
      className={clsx(
        "rounded-control border px-4 py-3 text-left",
        pressed ? "border-brand bg-tint" : "border-line bg-paper",
      )}
    >
      <span className="block font-semibold">{title}</span>
      <span className="text-sm text-muted">{detail}</span>
    </button>
  );
}

function AccountCard({
  banks,
  name,
  number,
  copied,
  onCopy,
}: {
  banks: string;
  name: string;
  number: string;
  copied: boolean;
  onCopy: () => void;
}) {
  return (
    <article className="rounded-panel border border-line bg-card p-5">
      <p className="text-xs font-semibold tracking-widest text-muted">{banks}</p>
      <p className="mt-2 text-lg font-semibold">{name}</p>
      <p className="mt-3 font-mono text-2xl font-semibold tracking-wide text-ink tabular-nums sm:text-3xl sm:tracking-widest">
        {number}
      </p>
      <button
        type="button"
        className="mt-4 inline-flex h-11 items-center gap-2 rounded-control border border-line px-4 text-sm font-semibold hover:bg-paper"
        onClick={onCopy}
      >
        {copied ? <Check className="size-4 text-brand" aria-hidden /> : <Copy className="size-4" aria-hidden />}
        {copied ? "Copied" : "Copy account number"}
      </button>
    </article>
  );
}

function FeeCompare({ amount }: { amount: number }) {
  return (
    <div className="mt-4 max-w-xl">
      <h3 className="text-sm font-semibold">Transfer fee on {naira(amount)}</h3>
      <p className="mt-1 text-sm text-pretty text-muted">
        The stay price does not change. These charges come off your balance. Send with OPay and choose OPay
        when the name matches. That is the cheaper of the two.
      </p>
      <ul className="mt-3 grid gap-2">
        {feeRows(amount).map((row) => (
          <li
            key={row.id}
            className={clsx(
              "rounded-control border px-3 py-3",
              row.cheapest ? "border-brand bg-tint" : "border-line bg-card",
            )}
          >
            <div className="flex items-baseline justify-between gap-3">
              <p className="font-semibold">
                {row.via}
                {row.cheapest ? <span className="ml-2 text-sm font-semibold text-tint-ink">Lowest</span> : null}
              </p>
              <p className="shrink-0 tabular-nums font-semibold">{row.extra}</p>
            </div>
            <p className="mt-1 text-sm text-muted">
              App fee {row.appFee}
              {" · "}
              stamp duty {naira(row.stamp)}
            </p>
          </li>
        ))}
      </ul>
      <p className="mt-2 text-sm text-pretty text-muted">
        Stamp duty is the same ₦50 on both banks for a transfer of ₦10,000 or more. Moniepoint does not publish
        a fee table, so check the amount on the app before you enter your PIN.
      </p>
    </div>
  );
}

function Summary({ booking }: { booking: Booking }) {
  return (
    <div>
      <p className="text-sm font-semibold text-muted">Booking {booking.ref}</p>
      <p className="mt-2 font-semibold">{booking.booker}</p>
      <p className="text-sm text-muted">{booking.phone}</p>
      <p className="mt-3 text-sm font-semibold">
        {booking.kind === "hostel" ? "Hostel bed space" : "Room and parlour with AC"}
      </p>
      {booking.kind === "hostel" ? (
        <ul className="mt-2 grid gap-1 text-sm">
          {booking.guests.map((guest, index) => (
            <li key={`${guest.name}-${index}`}>
              {index + 1}. {guest.name} ({guest.gender})
            </li>
          ))}
        </ul>
      ) : booking.sharing.trim() ? (
        <p className="mt-2 text-sm">{booking.sharing.trim()}</p>
      ) : null}
      <p className="mt-3 text-sm text-muted">
        {VENUE} · {STAY_LABEL}
      </p>
    </div>
  );
}
