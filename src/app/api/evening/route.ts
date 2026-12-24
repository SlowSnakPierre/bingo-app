import { resetEvening } from "@/room/store";

/** The host starts the ranking of the evening again, after the practice run. src/proxy.ts keeps the phones out. */
export function DELETE(): Response {
  resetEvening();
  return new Response(null, { status: 204 });
}
