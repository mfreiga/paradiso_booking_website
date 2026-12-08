// Cached reads for the public pages (homepage, booking page).
//
// Services, prices, barbers, settings and published reviews change rarely, so
// the public pages read them from Next's data cache instead of asking the
// database on every visit. Every admin action that changes them calls
// `refreshPublicData()`, which drops the cache at once, so a price changed in
// the admin is live on the next page load. The hourly expiry is only a safety
// net for changes made outside the admin (e.g. directly in the database).
//
// Free slots are NOT cached here: availability is always computed live.
//
// Note: cached values go through JSON, so Date fields come back as strings.
// The public pages don't use any dates from these queries; keep it that way
// (or convert explicitly) when adding fields.
import { unstable_cache, updateTag } from "next/cache";
import { prisma } from "@/lib/prisma";

export const PUBLIC_DATA_TAG = "public-data";

const CACHE = { tags: [PUBLIC_DATA_TAG], revalidate: 3600 };

// The VAPID keys live in the Setting row too; they never belong in this cache.
const SETTING_OMIT = { vapidPrivateKey: true, vapidPublicKey: true } as const;

export const getHomeData = unstable_cache(
  async () =>
    Promise.all([
      prisma.stylist.findMany({
        omit: { photoData: true },
        where: { isActive: true },
        orderBy: { displayOrder: "asc" },
        include: {
          reviews: { where: { status: "PUBLISHED" }, select: { rating: true } },
          workingHours: { select: { weekday: true, startMinutes: true, endMinutes: true } },
        },
      }),
      prisma.setting.findUnique({ where: { id: 1 }, omit: SETTING_OMIT }),
      // Price cards: services marked ★ in the admin, plus the student category.
      prisma.service.findMany({
        where: {
          isActive: true,
          category: { isActive: true },
          OR: [{ isPopular: true }, { category: { name: "Studentenrabatt" } }],
        },
        orderBy: [{ category: { displayOrder: "asc" } }, { displayOrder: "asc" }],
        include: { variants: true, category: { select: { name: true } } },
      }),
      prisma.review.findMany({
        where: { status: "PUBLISHED", comment: { not: null } },
        orderBy: { createdAt: "desc" },
        take: 3,
        include: { stylist: { select: { name: true } } },
      }),
    ]),
  ["home-data"],
  CACHE,
);

export const getBookData = unstable_cache(
  async () =>
    Promise.all([
      prisma.category.findMany({
        where: { isActive: true },
        orderBy: { displayOrder: "asc" },
        include: {
          services: {
            where: { isActive: true },
            orderBy: { displayOrder: "asc" },
            include: { variants: { orderBy: { displayOrder: "asc" } } },
          },
        },
      }),
      prisma.stylist.findMany({
        omit: { photoData: true },
        where: { isActive: true },
        orderBy: { displayOrder: "asc" },
        include: {
          services: { select: { serviceId: true } },
          workingHours: { select: { weekday: true } },
          reviews: {
            where: { status: "PUBLISHED" },
            select: { displayName: true, rating: true, comment: true },
            orderBy: { createdAt: "desc" },
          },
        },
      }),
      prisma.setting.findUnique({ where: { id: 1 }, omit: SETTING_OMIT }),
    ]),
  ["book-data"],
  CACHE,
);

/** Call from any server action that changes services, barbers, settings or reviews. */
export function refreshPublicData() {
  updateTag(PUBLIC_DATA_TAG);
}
