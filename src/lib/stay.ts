export type Gender = "Male" | "Female";
export type StayKind = "hostel" | "room";

export const BED = 10_000;
export const ROOM = 200_000;

export const STAY_LABEL = "26th–30th December 2026";
export const VENUE = "Tree of Life";

/**
 * Tree of Life stay. Not booked through the YMR accommodation table.
 * Confirm this name on the bank alert before paying.
 */
export const ACCOUNT = {
  id: "host",
  name: "Ayinde Farouq Olatunde",
  number: "9015828778",
  banks: "OPay or Moniepoint",
} as const;

/** WhatsApp group invite. Empty until the host supplies a chat.whatsapp.com link. */
export const GROUP_LINK = "";

export type Guest = { name: string; gender: Gender };

export type Booking = {
  ref: string;
  booker: string;
  phone: string;
  kind: StayKind;
  guests: Guest[];
  sharing: string;
  total: number;
};

export function naira(amount: number) {
  return `₦${amount.toLocaleString("en-NG")}`;
}

export function stayTotal(kind: StayKind, guestCount: number) {
  return kind === "hostel" ? Math.max(guestCount, 1) * BED : ROOM;
}

export function makeRef() {
  const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  const bytes = new Uint8Array(4);
  crypto.getRandomValues(bytes);
  let code = "TOL-";
  for (const byte of bytes) code += alphabet[byte % alphabet.length];
  return code;
}

export function bookingMessage(booking: Booking) {
  const lines = [
    "YMR ACCOMMODATION",
    `Reference: ${booking.ref}`,
    `Stay: ${STAY_LABEL}`,
    `Venue: ${VENUE}`,
    `Booked by: ${booking.booker}`,
    `Phone: ${booking.phone}`,
  ];

  if (booking.kind === "hostel") {
    lines.push("Option: Hostel bed space");
    lines.push("Guests:");
    booking.guests.forEach((guest, index) => {
      lines.push(`${index + 1}. ${guest.name} (${guest.gender})`);
    });
  } else {
    lines.push("Option: Room and parlour with AC");
    if (booking.sharing.trim()) lines.push(`Sharing: ${booking.sharing.trim()}`);
  }

  lines.push(`Total: ${naira(booking.total)}`);
  lines.push("");
  lines.push(`Paid to: ${ACCOUNT.name}`);
  lines.push(`${ACCOUNT.banks} · ${ACCOUNT.number}`);
  lines.push("");
  lines.push(
    "My payment receipt is attached. Please confirm so I can join the Tree of Life accommodation group.",
  );
  return lines.join("\n");
}

export function digitsOnly(value: string) {
  return value.replace(/\D/g, "");
}

/** Sender-side cost for this stay. Stamp duty is the government ₦50 from ₦10,000 up. */
export function feeRows(amount: number) {
  const stamp = amount >= 10_000 ? 50 : 0;
  const bankCap = amount <= 5_000 ? 0 : amount <= 50_000 ? 10 : 50;
  return [
    {
      id: "opay",
      via: "OPay to OPay",
      appFee: "₦0",
      stamp,
      extra: naira(stamp),
      cheapest: true,
    },
    {
      id: "monie",
      via: "Moniepoint",
      appFee: "About ₦20",
      stamp,
      extra: `About ${naira(20 + stamp)}`,
      cheapest: false,
    },
    {
      id: "bank",
      via: "Any other bank",
      appFee: bankCap === 0 ? "₦0" : `Up to ${naira(bankCap)}`,
      stamp,
      extra: `Up to ${naira(bankCap + stamp)}`,
      cheapest: false,
    },
  ];
}
