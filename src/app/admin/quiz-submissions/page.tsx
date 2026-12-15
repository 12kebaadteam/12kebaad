import AdminLayout from "@/components/AdminLayout";
import prisma from "@/lib/prisma";
import QuizSubmissionsClient, {
  QuizSubmissionRow,
  SubmissionStatusFilter,
  SubmissionTypeFilter,
} from "./QuizSubmissionsClient";

export const dynamic = "force-dynamic";

export default async function AdminQuizSubmissionsPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string; status?: string }>;
}) {
  const params = await searchParams;
  const rawType = (params.type || "").toLowerCase();
  const rawStatus = (params.status || "").toLowerCase();

  const initialType: SubmissionTypeFilter =
    rawType === "anonymous" || rawType === "registered" ? rawType : "all";
  const initialStatus: SubmissionStatusFilter =
    rawStatus === "completed" || rawStatus === "incomplete" ? rawStatus : "all";

  const sessions = await prisma.quizSession.findMany({
    orderBy: { createdAt: "desc" },
    include: {
      user: {
        select: {
          id: true,
          displayId: true,
          name: true,
          email: true,
          userType: true,
          isAnonymous: true,
        },
      },
      results: {
        orderBy: { rank: "asc" },
        include: {
          career: {
            select: { name: true },
          },
        },
      },
    },
  });

  const rows: QuizSubmissionRow[] = sessions.map((s) => {
    const isAnon =
      s.userType === "anonymous" ||
      s.isAnonymous ||
      s.user?.userType === "anonymous";

    const sectors = Array.isArray(s.selectedSectors)
      ? (s.selectedSectors as unknown[]).filter(
          (x): x is string => typeof x === "string"
        )
      : [];

    const tags = Array.isArray(s.selectedTags)
      ? (s.selectedTags as unknown[]).filter(
          (x): x is string => typeof x === "string"
        )
      : s.interests || [];

    const resultCareers = s.results
      .map((r) => r.career?.name)
      .filter((n): n is string => Boolean(n));

    const jsonCareers = Array.isArray(s.matchedCareers)
      ? (s.matchedCareers as Array<{ name?: string }>)
          .map((m) => m?.name)
          .filter((n): n is string => Boolean(n))
      : [];

    const matchedCareers =
      resultCareers.length > 0 ? resultCareers : jsonCareers;

    const isCompleted =
      s.status === "COMPLETED" || matchedCareers.length > 0;

    const readableId =
      s.displayId ||
      s.anonymousId ||
      s.user?.displayId ||
      s.user?.email ||
      s.id;

    return {
      id: s.id,
      readableId,
      userEmail: s.user?.email || null,
      userName: s.user?.name || null,
      userType: isAnon ? "anonymous" : "registered",
      isCompleted,
      currentStep: s.currentStep ?? null,
      stream: s.stream || null,
      sectors,
      tags,
      matchedCareers,
      createdAtIso: s.createdAt.toISOString(),
      completedAtIso: s.completedAt ? s.completedAt.toISOString() : null,
    };
  });

  return (
    <AdminLayout>
      <div style={{ marginBottom: "2rem" }}>
        <h1 style={{ color: "var(--primary)", fontSize: "2rem", fontWeight: 800 }}>
          Quiz Submissions &amp; Attempts
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "0.95rem" }}>
          Inspect all career quiz attempts—including partial, abandoned (Incomplete / Null), anonymous, and registered submissions.
        </p>
      </div>
      <QuizSubmissionsClient
        submissions={rows}
        initialType={initialType}
        initialStatus={initialStatus}
      />
    </AdminLayout>
  );
}
