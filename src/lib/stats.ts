import { unstable_cache } from "next/cache";
import { prisma } from "@/lib/prisma";

export interface PlatformStats {
  careersCount: number;
  collegesCount: number;
  examsCount: number;
  careersLabel: string;
  collegesLabel: string;
  examsLabel: string;
}

const FALLBACK_STATS: PlatformStats = {
  careersCount: 365,
  collegesCount: 155,
  examsCount: 75,
  careersLabel: "365+",
  collegesLabel: "155+",
  examsLabel: "75+",
};

/**
 * Formats a positive record count cleanly with a trailing "+" (rounded down
 * to the nearest multiple of 5 when count >= 10), returning fallback otherwise.
 */
export function formatStatCount(count: number, fallback: string): string {
  if (!Number.isFinite(count) || count <= 0) {
    return fallback;
  }
  if (count >= 10) {
    return `${Math.floor(count / 5) * 5}+`;
  }
  return `${count}+`;
}

const getCachedRawCounts = unstable_cache(
  async () => {
    const rows = await prisma.$queryRaw<
      Array<{ careers: bigint | number; colleges: bigint | number; exams: bigint | number }>
    >`
      SELECT
        (SELECT COUNT(*) FROM "Career") AS careers,
        (SELECT COUNT(*) FROM "College") AS colleges,
        (SELECT COUNT(*) FROM "EntranceTest") AS exams
    `;
    const row = rows[0];
    return {
      careersCount: Number(row?.careers ?? 0),
      collegesCount: Number(row?.colleges ?? 0),
      examsCount: Number(row?.exams ?? 0),
    };
  },
  ["platform-stats-counts"],
  {
    revalidate: 3600,
    tags: ["platform-stats"],
  }
);

/**
 * Returns live Career, College, and EntranceTest counts from Prisma, cached
 * for 1 hour via unstable_cache with safe fallbacks on query failure.
 */
export async function getPlatformStats(): Promise<PlatformStats> {
  try {
    const { careersCount, collegesCount, examsCount } = await getCachedRawCounts();
    return {
      careersCount,
      collegesCount,
      examsCount,
      careersLabel: formatStatCount(careersCount, FALLBACK_STATS.careersLabel),
      collegesLabel: formatStatCount(collegesCount, FALLBACK_STATS.collegesLabel),
      examsLabel: formatStatCount(examsCount, FALLBACK_STATS.examsLabel),
    };
  } catch (error) {
    console.error("Failed to load platform stats:", error);
    return FALLBACK_STATS;
  }
}
