import AdminLayout from "@/components/AdminLayout";
import prisma from "@/lib/prisma";
import {
  Briefcase,
  Building2,
  Users,
  MousePointer2,
  ClipboardCheck,
  UserX,
  UserCheck,
  ArrowRight,
} from "lucide-react";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function AdminDashboard() {
  const [
    quizAttemptsCount,
    anonymousUsersCount,
    registeredUsersCount,
    careersCount,
    collegesCount,
    leadsCount,
  ] = await Promise.all([
    prisma.quizSession.count(),
    prisma.user.count({
      where: {
        OR: [{ userType: "anonymous" }, { isAnonymous: true }],
      },
    }),
    prisma.user.count({
      where: {
        userType: "registered",
        isAnonymous: false,
      },
    }),
    prisma.career.count(),
    prisma.college.count(),
    prisma.lead.count(),
  ]);

  const stats = [
    {
      name: "Total Quiz Attempts",
      value: quizAttemptsCount,
      subtitle: "All started & completed quizzes",
      href: "/admin/quiz-submissions",
      icon: ClipboardCheck,
      color: "#6366f1",
    },
    {
      name: "Anonymous Users",
      value: anonymousUsersCount,
      subtitle: "ANON-... visitors not logged in",
      href: "/admin/users?type=anonymous",
      icon: UserX,
      color: "#f59e0b",
    },
    {
      name: "Registered / Logged-In Users",
      value: registeredUsersCount,
      subtitle: "Authenticated accounts",
      href: "/admin/users?type=registered",
      icon: UserCheck,
      color: "#10b981",
    },
    {
      name: "Total Careers",
      value: careersCount,
      subtitle: "Published career roadmaps",
      href: "/admin/careers",
      icon: Briefcase,
      color: "var(--primary)",
    },
    {
      name: "Total Colleges",
      value: collegesCount,
      subtitle: "Partner & listed institutions",
      href: "/admin/colleges",
      icon: Building2,
      color: "var(--accent)",
    },
    {
      name: "Total Users",
      value: anonymousUsersCount + registeredUsersCount,
      subtitle: "Combined user directory",
      href: "/admin/users",
      icon: Users,
      color: "#0ea5e9",
    },
    {
      name: "Total Leads",
      value: leadsCount,
      subtitle: "Mentorship & college inquiries",
      href: "/admin/users",
      icon: MousePointer2,
      color: "#ec4899",
    },
  ];

  return (
    <AdminLayout>
      <div style={{ marginBottom: "2.5rem" }}>
        <h1
          style={{
            fontSize: "2.4rem",
            fontWeight: "800",
            color: "var(--primary)",
            marginBottom: "0.5rem",
            letterSpacing: "-0.04em",
          }}
        >
          Dashboard Overview
        </h1>
        <p style={{ color: "var(--text-muted)", fontSize: "1.05rem" }}>
          Welcome back. Click any metric tile below to inspect its detailed breakdown.
        </p>
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(240px, 1fr))",
          gap: "1.35rem",
          marginBottom: "3rem",
        }}
      >
        {stats.map((stat) => {
          const Icon = stat.icon;
          return (
            <Link
              key={stat.name}
              href={stat.href}
              className="admin-tile-link"
              aria-label={`${stat.name}: ${stat.value}. View details`}
            >
              <article className="glass-panel admin-metric-tile">
                <div className="admin-metric-tile-top">
                  <div
                    style={{
                      width: "48px",
                      height: "48px",
                      borderRadius: "12px",
                      background: `${stat.color}18`,
                      color: stat.color,
                      display: "flex",
                      alignItems: "center",
                      justifyContent: "center",
                    }}
                    aria-hidden="true"
                  >
                    <Icon size={24} strokeWidth={2.4} />
                  </div>
                  <span className="admin-metric-arrow" aria-hidden="true">
                    <ArrowRight size={16} />
                  </span>
                </div>
                <div>
                  <p
                    style={{
                      fontSize: "0.9rem",
                      color: "var(--text-muted)",
                      fontWeight: "600",
                      marginBottom: "0.25rem",
                    }}
                  >
                    {stat.name}
                  </p>
                  <h2
                    style={{
                      fontSize: "2.1rem",
                      fontWeight: "800",
                      color: "var(--primary)",
                      lineHeight: 1.15,
                      marginBottom: "0.3rem",
                    }}
                  >
                    {stat.value}
                  </h2>
                  <p
                    style={{
                      fontSize: "0.8rem",
                      color: "var(--text-muted)",
                      margin: 0,
                    }}
                  >
                    {stat.subtitle}
                  </p>
                </div>
              </article>
            </Link>
          );
        })}
      </div>

      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(min(320px, 100%), 1fr))",
          gap: "2rem",
        }}
      >
        {/* Quick Actions */}
        <div className="glass-panel">
          <h3
            style={{
              fontSize: "1.25rem",
              fontWeight: "700",
              color: "var(--primary)",
              marginBottom: "1.5rem",
            }}
          >
            Quick Actions
          </h3>
          <div
            style={{
              display: "grid",
              gridTemplateColumns: "repeat(auto-fit, minmax(145px, 1fr))",
              gap: "1rem",
            }}
          >
            <Link
              href="/admin/quiz-submissions"
              className="btn-primary"
              style={{ padding: "0.75rem", fontSize: "0.9rem" }}
            >
              Quiz Submissions
            </Link>
            <Link
              href="/admin/users"
              className="btn-secondary"
              style={{
                padding: "0.75rem",
                fontSize: "0.9rem",
                borderColor: "var(--border)",
              }}
            >
              Users &amp; Leads
            </Link>
            <Link
              href="/admin/careers"
              className="btn-secondary"
              style={{
                padding: "0.75rem",
                fontSize: "0.9rem",
                borderColor: "var(--border)",
              }}
            >
              Manage Careers
            </Link>
            <Link
              href="/admin/uploads"
              className="btn-secondary"
              style={{
                padding: "0.75rem",
                fontSize: "0.9rem",
                borderColor: "var(--border)",
              }}
            >
              Upload CSV
            </Link>
          </div>
        </div>

        {/* System Health */}
        <div className="glass-panel">
          <h3
            style={{
              fontSize: "1.25rem",
              fontWeight: "700",
              color: "var(--primary)",
              marginBottom: "1.5rem",
            }}
          >
            System Status
          </h3>
          <div style={{ display: "flex", flexDirection: "column", gap: "1rem" }}>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: "0.95rem", color: "var(--text-muted)" }}>
                Database
              </span>
              <span
                style={{
                  color: "var(--success)",
                  fontWeight: "700",
                  fontSize: "0.9rem",
                }}
              >
                Connected
              </span>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: "0.95rem", color: "var(--text-muted)" }}>
                Quiz Tracking
              </span>
              <span
                style={{
                  color: "var(--success)",
                  fontWeight: "700",
                  fontSize: "0.9rem",
                }}
              >
                ANON &amp; Registered Active
              </span>
            </div>
            <div
              style={{
                display: "flex",
                justifyContent: "space-between",
                alignItems: "center",
              }}
            >
              <span style={{ fontSize: "0.95rem", color: "var(--text-muted)" }}>
                Total Quiz Attempts
              </span>
              <span
                style={{
                  color: "var(--text-main)",
                  fontWeight: "700",
                  fontSize: "0.9rem",
                }}
              >
                {quizAttemptsCount}
              </span>
            </div>
          </div>
        </div>
      </div>
    </AdminLayout>
  );
}
