"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Clock, Users, UserX, UserCheck, Search } from "lucide-react";

export type SubmissionTypeFilter = "all" | "anonymous" | "registered";
export type SubmissionStatusFilter = "all" | "completed" | "incomplete";

export interface QuizSubmissionRow {
  id: string;
  readableId: string;
  userEmail: string | null;
  userName: string | null;
  userType: "anonymous" | "registered";
  isCompleted: boolean;
  currentStep: number | null;
  stream: string | null;
  sectors: string[];
  tags: string[];
  matchedCareers: string[];
  createdAtIso: string;
  completedAtIso: string | null;
}

function formatDateTime(iso: string): string {
  try {
    return new Date(iso).toLocaleString("en-IN", {
      day: "2-digit",
      month: "short",
      year: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  } catch {
    return iso;
  }
}

export default function QuizSubmissionsClient({
  submissions,
  initialType = "all",
  initialStatus = "all",
}: {
  submissions: QuizSubmissionRow[];
  initialType?: SubmissionTypeFilter;
  initialStatus?: SubmissionStatusFilter;
}) {
  const router = useRouter();
  const [typeFilter, setTypeFilter] = useState<SubmissionTypeFilter>(initialType);
  const [statusFilter, setStatusFilter] = useState<SubmissionStatusFilter>(initialStatus);
  const [search, setSearch] = useState("");

  const stats = useMemo(() => {
    let completed = 0;
    let incomplete = 0;
    let anonymous = 0;
    let registered = 0;
    for (const s of submissions) {
      if (s.isCompleted) completed++;
      else incomplete++;
      if (s.userType === "anonymous") anonymous++;
      else registered++;
    }
    return {
      total: submissions.length,
      completed,
      incomplete,
      anonymous,
      registered,
    };
  }, [submissions]);

  const updateUrl = (nextType: SubmissionTypeFilter, nextStatus: SubmissionStatusFilter) => {
    const params = new URLSearchParams();
    if (nextType !== "all") params.set("type", nextType);
    if (nextStatus !== "all") params.set("status", nextStatus);
    const qs = params.toString();
    router.replace(qs ? `/admin/quiz-submissions?${qs}` : "/admin/quiz-submissions", {
      scroll: false,
    });
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return submissions.filter((s) => {
      if (typeFilter !== "all" && s.userType !== typeFilter) return false;
      if (statusFilter === "completed" && !s.isCompleted) return false;
      if (statusFilter === "incomplete" && s.isCompleted) return false;
      if (!q) return true;
      return (
        s.readableId.toLowerCase().includes(q) ||
        (s.userEmail || "").toLowerCase().includes(q) ||
        (s.stream || "").toLowerCase().includes(q) ||
        s.matchedCareers.some((c) => c.toLowerCase().includes(q)) ||
        s.sectors.some((sec) => sec.toLowerCase().includes(q))
      );
    });
  }, [submissions, typeFilter, statusFilter, search]);

  return (
    <>
      {/* Summary Strip */}
      <div
        style={{
          display: "grid",
          gridTemplateColumns: "repeat(auto-fit, minmax(170px, 1fr))",
          gap: "1rem",
          marginBottom: "1.5rem",
        }}
      >
        {[
          { label: "Total Attempts", value: stats.total, color: "var(--primary)" },
          { label: "Completed", value: stats.completed, color: "var(--success)" },
          { label: "Incomplete / Null", value: stats.incomplete, color: "#d97706" },
          { label: "Anonymous", value: stats.anonymous, color: "#f59e0b" },
          { label: "Registered", value: stats.registered, color: "#10b981" },
        ].map((item) => (
          <div
            key={item.label}
            className="glass-panel"
            style={{ padding: "1.1rem 1.25rem" }}
          >
            <p
              style={{
                fontSize: "0.8rem",
                fontWeight: 600,
                color: "var(--text-muted)",
                marginBottom: "0.2rem",
              }}
            >
              {item.label}
            </p>
            <p
              style={{
                fontSize: "1.6rem",
                fontWeight: 800,
                color: item.color,
                margin: 0,
              }}
            >
              {item.value}
            </p>
          </div>
        ))}
      </div>

      {/* Filters */}
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "1rem",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "1.25rem",
        }}
      >
        <div
          role="group"
          aria-label="Filter quiz submissions by user type"
          style={{ display: "flex", flexWrap: "wrap", gap: "0.55rem" }}
        >
          <button
            type="button"
            className="admin-filter-pill"
            aria-pressed={typeFilter === "all"}
            onClick={() => {
              setTypeFilter("all");
              updateUrl("all", statusFilter);
            }}
          >
            <Users size={14} aria-hidden="true" />
            All ({stats.total})
          </button>
          <button
            type="button"
            className="admin-filter-pill"
            aria-pressed={typeFilter === "anonymous"}
            onClick={() => {
              setTypeFilter("anonymous");
              updateUrl("anonymous", statusFilter);
            }}
          >
            <UserX size={14} aria-hidden="true" />
            Anonymous ({stats.anonymous})
          </button>
          <button
            type="button"
            className="admin-filter-pill"
            aria-pressed={typeFilter === "registered"}
            onClick={() => {
              setTypeFilter("registered");
              updateUrl("registered", statusFilter);
            }}
          >
            <UserCheck size={14} aria-hidden="true" />
            Registered ({stats.registered})
          </button>
        </div>

        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.75rem",
            alignItems: "center",
          }}
        >
          <select
            aria-label="Filter completion status"
            value={statusFilter}
            onChange={(e) => {
              const next = e.target.value as SubmissionStatusFilter;
              setStatusFilter(next);
              updateUrl(typeFilter, next);
            }}
            className="form-control"
            style={{
              height: "42px",
              minWidth: "175px",
              padding: "0 0.85rem",
              fontSize: "0.88rem",
            }}
          >
            <option value="all">All Statuses</option>
            <option value="completed">Completed ({stats.completed})</option>
            <option value="incomplete">Incomplete / Null ({stats.incomplete})</option>
          </select>

          <div style={{ position: "relative", minWidth: "220px" }}>
            <Search
              size={16}
              aria-hidden="true"
              style={{
                position: "absolute",
                left: "0.85rem",
                top: "50%",
                transform: "translateY(-50%)",
                color: "var(--text-muted)",
                pointerEvents: "none",
              }}
            />
            <input
              type="search"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search ID, career, stream..."
              aria-label="Search quiz submissions"
              className="form-control"
              style={{
                paddingLeft: "2.4rem",
                height: "42px",
                fontSize: "0.88rem",
              }}
            />
          </div>
        </div>
      </div>

      {/* Submissions Table */}
      <div className="glass-panel" style={{ padding: 0, overflow: "hidden" }}>
        <div
          tabIndex={0}
          role="region"
          aria-label="Quiz submissions table"
          className="admin-table-wrapper"
        >
          <table
            className="admin-table-sticky"
            style={{
              width: "100%",
              textAlign: "left",
              borderCollapse: "collapse",
              fontSize: "0.9rem",
            }}
          >
            <thead>
              <tr>
                <th style={{ padding: "1rem 1.25rem", color: "var(--text-muted)" }}>
                  Readable ID
                </th>
                <th style={{ padding: "1rem 1.25rem", color: "var(--text-muted)" }}>
                  User Type
                </th>
                <th style={{ padding: "1rem 1.25rem", color: "var(--text-muted)" }}>
                  Status
                </th>
                <th style={{ padding: "1rem 1.25rem", color: "var(--text-muted)" }}>
                  Stream
                </th>
                <th style={{ padding: "1rem 1.25rem", color: "var(--text-muted)" }}>
                  Sectors &amp; Interests
                </th>
                <th style={{ padding: "1rem 1.25rem", color: "var(--text-muted)" }}>
                  Matched Careers
                </th>
                <th style={{ padding: "1rem 1.25rem", color: "var(--text-muted)" }}>
                  Timestamp
                </th>
              </tr>
            </thead>
            <tbody>
              {filtered.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      padding: "2rem 1.25rem",
                      textAlign: "center",
                      color: "var(--text-muted)",
                    }}
                  >
                    No quiz submissions match the selected filters.
                  </td>
                </tr>
              )}
              {filtered.map((s) => {
                const isAnon = s.userType === "anonymous";
                return (
                  <tr
                    key={s.id}
                    style={{ borderBottom: "1px solid var(--border)" }}
                  >
                    <td style={{ padding: "1rem 1.25rem" }}>
                      <code
                        style={{
                          display: "inline-block",
                          padding: "0.26rem 0.58rem",
                          borderRadius: "8px",
                          fontSize: "0.78rem",
                          fontWeight: 700,
                          background: isAnon
                            ? "rgba(245, 158, 11, 0.14)"
                            : "var(--primary-badge-bg)",
                          color: isAnon ? "#d97706" : "var(--primary)",
                          border: isAnon
                            ? "1px solid rgba(245, 158, 11, 0.35)"
                            : "1px solid var(--border)",
                        }}
                      >
                        {s.readableId}
                      </code>
                      {s.userEmail && (
                        <div
                          style={{
                            fontSize: "0.78rem",
                            color: "var(--text-muted)",
                            marginTop: "0.25rem",
                          }}
                        >
                          {s.userEmail}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "1rem 1.25rem", whiteSpace: "nowrap" }}>
                      <span
                        style={{
                          padding: "0.24rem 0.65rem",
                          borderRadius: "9999px",
                          fontSize: "0.76rem",
                          fontWeight: 700,
                          background: isAnon
                            ? "rgba(245, 158, 11, 0.12)"
                            : "var(--success-badge-bg)",
                          color: isAnon ? "#d97706" : "var(--success)",
                        }}
                      >
                        {isAnon ? "Anonymous" : "Registered"}
                      </span>
                    </td>
                    <td style={{ padding: "1rem 1.25rem", whiteSpace: "nowrap" }}>
                      {s.isCompleted ? (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.3rem",
                            padding: "0.24rem 0.65rem",
                            borderRadius: "9999px",
                            fontSize: "0.76rem",
                            fontWeight: 700,
                            background: "var(--success-badge-bg)",
                            color: "var(--success)",
                          }}
                        >
                          <CheckCircle2 size={13} aria-hidden="true" />
                          Completed
                        </span>
                      ) : (
                        <span
                          style={{
                            display: "inline-flex",
                            alignItems: "center",
                            gap: "0.3rem",
                            padding: "0.24rem 0.65rem",
                            borderRadius: "9999px",
                            fontSize: "0.76rem",
                            fontWeight: 700,
                            background: "rgba(245, 158, 11, 0.14)",
                            color: "#d97706",
                          }}
                        >
                          <Clock size={13} aria-hidden="true" />
                          Incomplete / Null
                          {s.currentStep ? ` (Step ${s.currentStep}/3)` : ""}
                        </span>
                      )}
                    </td>
                    <td style={{ padding: "1rem 1.25rem", fontWeight: 600 }}>
                      {s.stream || (
                        <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>
                          Null
                        </span>
                      )}
                    </td>
                    <td style={{ padding: "1rem 1.25rem", maxWidth: "240px" }}>
                      {s.sectors.length === 0 && s.tags.length === 0 ? (
                        <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>
                          Null
                        </span>
                      ) : (
                        <div style={{ display: "flex", flexWrap: "wrap", gap: "0.3rem" }}>
                          {s.sectors.map((sec) => (
                            <span key={sec} className="stream-badge" style={{ fontSize: "0.72rem" }}>
                              {sec}
                            </span>
                          ))}
                          {s.tags.slice(0, 3).map((tag) => (
                            <span
                              key={tag}
                              style={{
                                fontSize: "0.72rem",
                                padding: "0.18rem 0.5rem",
                                borderRadius: "6px",
                                background: "var(--bg-offset)",
                                border: "1px solid var(--border)",
                                color: "var(--text-muted)",
                              }}
                            >
                              {tag}
                            </span>
                          ))}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "1rem 1.25rem", maxWidth: "240px" }}>
                      {s.matchedCareers.length === 0 ? (
                        <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>
                          Null (Not submitted)
                        </span>
                      ) : (
                        <div style={{ fontSize: "0.82rem", color: "var(--text-main)", fontWeight: 500 }}>
                          {s.matchedCareers.join(" · ")}
                        </div>
                      )}
                    </td>
                    <td
                      style={{
                        padding: "1rem 1.25rem",
                        whiteSpace: "nowrap",
                        fontSize: "0.82rem",
                        color: "var(--text-muted)",
                      }}
                    >
                      {formatDateTime(s.completedAtIso || s.createdAtIso)}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}
