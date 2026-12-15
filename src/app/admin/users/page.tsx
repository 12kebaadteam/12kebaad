import AdminLayout from "@/components/AdminLayout";
import { prisma } from "@/lib/prisma";
import AdminUsersClient, { AdminUserRow, UserFilterType } from "./AdminUsersClient";

export const dynamic = "force-dynamic";

export default async function UsersPage({
  searchParams,
}: {
  searchParams: Promise<{ type?: string }>;
}) {
  const params = await searchParams;
  const rawType = (params.type || "").toLowerCase();
  const initialFilter: UserFilterType =
    rawType === "anonymous" || rawType === "registered" ? rawType : "all";

  const users = await prisma.user.findMany({
    orderBy: { updatedAt: "desc" },
    include: {
      preferences: {
        select: { stream: true, location: true },
      },
      quizSessions: {
        orderBy: { updatedAt: "desc" },
        include: {
          results: {
            orderBy: { rank: "asc" },
            include: { career: { select: { name: true } } },
          },
        },
      },
    },
  });

  const rows: AdminUserRow[] = users.map((u) => {
    const isAnon = u.userType === "anonymous" || u.isAnonymous;
    const latestSession = u.quizSessions[0];
    const completedSession = u.quizSessions.find(
      (s) =>
        s.status === "COMPLETED" ||
        s.results.length > 0 ||
        (Array.isArray(s.matchedCareers) && s.matchedCareers.length > 0)
    );

    let quizStatus: AdminUserRow["quizStatus"] = "Not Started";
    let topCareerPreview: string | null = null;

    if (completedSession) {
      quizStatus = "Completed";
      const fromResults = completedSession.results
        .map((r) => r.career?.name)
        .filter((n): n is string => Boolean(n));
      if (fromResults.length > 0) {
        topCareerPreview = fromResults.slice(0, 2).join(", ");
      } else if (Array.isArray(completedSession.matchedCareers)) {
        const names = (completedSession.matchedCareers as Array<{ name?: string }>)
          .map((m) => m?.name)
          .filter((n): n is string => Boolean(n));
        if (names.length > 0) {
          topCareerPreview = names.slice(0, 2).join(", ");
        }
      }
    } else if (latestSession) {
      quizStatus = "Incomplete / Null";
    }

    const readableId =
      u.displayId ||
      latestSession?.displayId ||
      (isAnon
        ? `ANON-${u.createdAt.toISOString().slice(0, 10).replace(/-/g, "")}-${u.id.slice(-4).toUpperCase()}`
        : u.email || u.id);

    const lastActivity = latestSession?.updatedAt || u.updatedAt || u.createdAt;

    return {
      id: u.id,
      readableId,
      userType: isAnon ? "anonymous" : "registered",
      name: u.name,
      email: u.email,
      state: u.state || u.preferences?.location || null,
      stream: u.stream || latestSession?.stream || u.preferences?.stream || null,
      quizStatus,
      quizStep: latestSession?.currentStep ?? null,
      quizAttemptsCount: u.quizSessions.length,
      topCareerPreview,
      createdAtIso: u.createdAt.toISOString(),
      lastActivityIso: lastActivity.toISOString(),
    };
  });

  return (
    <AdminLayout>
      <div style={{ marginBottom: "2rem" }}>
        <h1 style={{ color: "var(--primary)", fontSize: "2rem", fontWeight: 800 }}>
          Users &amp; Quiz Tracking
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "0.95rem" }}>
          Filter between anonymous quiz visitors (ANON-...) and registered users. Partial or abandoned quizzes display gracefully as Incomplete / Null.
        </p>
      </div>
      <AdminUsersClient users={rows} initialFilter={initialFilter} />
    </AdminLayout>
  );
}
