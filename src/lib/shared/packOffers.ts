export interface PackOffer {
  id: "pack-7" | "pack-10" | "pack-18" | "pack-36";
  totalCount: 7 | 10 | 18 | 36;
  paidCount: 4 | 5 | 6 | 10;
  freeCount: number;
  title: string;
  subtitle: string;
  badge?: string;
}

export const MAX_PACK_QTY = 36;

export const PACK_OFFERS: readonly PackOffer[] = [
  {
    id: "pack-7",
    totalCount: 7,
    paidCount: 4,
    freeCount: 3,
    title: "7 Posters",
    subtitle: "Pay for 4 · Get 3 Free",
    badge: "Starter",
  },
  {
    id: "pack-10",
    totalCount: 10,
    paidCount: 5,
    freeCount: 5,
    title: "10 Posters",
    subtitle: "Pay for 5 · Get 5 Free",
    badge: "Popular",
  },
  {
    id: "pack-18",
    totalCount: 18,
    paidCount: 6,
    freeCount: 12,
    title: "18 Posters",
    subtitle: "Pay for 6 · Get 12 Free",
    badge: "Best Value",
  },
  {
    id: "pack-36",
    totalCount: 36,
    paidCount: 10,
    freeCount: 26,
    title: "36 Posters",
    subtitle: "Pay for 10 · Get 26 Free",
    badge: "Full Wall",
  },
] as const;

export function getPackOfferById(id?: string): PackOffer | undefined {
  if (!id) return undefined;
  return PACK_OFFERS.find((o) => o.id === id);
}

export function getPackOfferByTotalCount(totalCount: number): PackOffer | undefined {
  return PACK_OFFERS.find((o) => o.totalCount === totalCount);
}

export function calculatePackOfferPrice(
  offer: PackOffer,
  unitPricePerPoster: number
): number {
  return offer.paidCount * Math.max(0, unitPricePerPoster);
}
