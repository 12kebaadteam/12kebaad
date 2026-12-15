"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Trash2, Search, UserCheck, UserX, Users } from "lucide-react";
import { deleteUser } from "./actions";

export type UserFilterType = "all" | "anonymous" | "registered";

export interface AdminUserRow {
  id: string;
  readableId: string;
  userType: "anonymous" | "registered";
  name: string | null;
  email: string | null;
  state: string | null;
  stream: string | null;
  quizStatus: "Completed" | "Incomplete / Null" | "Not Started";
  quizStep: number | null;
  quizAttemptsCount: number;
  topCareerPreview: string | null;
  createdAtIso: string;
  lastActivityIso: string;
}

function formatTimestamp(iso: string): string {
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

export default function AdminUsersClient({
  users,
  initialFilter = "all",
}: {
  users: AdminUserRow[];
  initialFilter?: UserFilterType;
}) {
  const router = useRouter();
  const [filter, setFilter] = useState<UserFilterType>(initialFilter);
  const [search, setSearch] = useState("");
  const [pendingDeleteId, setPendingDeleteId] = useState<string | null>(null);
  const [, startTransition] = useTransition();

  const counts = useMemo(() => {
    let anonymous = 0;
    let registered = 0;
    for (const u of users) {
      if (u.userType === "anonymous") anonymous++;
      else registered++;
    }
    return {
      all: users.length,
      anonymous,
      registered,
    };
  }, [users]);

  const handleFilterChange = (next: UserFilterType) => {
    setFilter(next);
    const url = next === "all" ? "/admin/users" : `/admin/users?type=${next}`;
    router.replace(url, { scroll: false });
  };

  const filteredUsers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return users.filter((u) => {
      if (filter === "anonymous" && u.userType !== "anonymous") return false;
      if (filter === "registered" && u.userType !== "registered") return false;
      if (!q) return true;
      return (
        u.readableId.toLowerCase().includes(q) ||
        (u.name || "").toLowerCase().includes(q) ||
        (u.email || "").toLowerCase().includes(q) ||
        (u.stream || "").toLowerCase().includes(q) ||
        u.quizStatus.toLowerCase().includes(q)
      );
    });
  }, [users, filter, search]);

  const handleDelete = (userId: string, label: string) => {
    if (!confirm(`Permanently delete user data for ${label}?`)) return;
    setPendingDeleteId(userId);
    startTransition(async () => {
      try {
        await deleteUser(userId);
        router.refresh();
      } finally {
        setPendingDeleteId(null);
      }
    });
  };

  return (
    <>
      <div
        style={{
          display: "flex",
          flexWrap: "wrap",
          gap: "1rem",
          alignItems: "center",
          justifyContent: "space-between",
          marginBottom: "1.5rem",
        }}
      >
        {/* Filter Tabs */}
        <div
          role="group"
          aria-label="Filter users by account type"
          style={{ display: "flex", flexWrap: "wrap", gap: "0.6rem" }}
        >
          <button
            type="button"
            className="admin-filter-pill"
            aria-pressed={filter === "all"}
            onClick={() => handleFilterChange("all")}
          >
            <Users size={15} aria-hidden="true" />
            All ({counts.all})
          </button>
          <button
            type="button"
            className="admin-filter-pill"
            aria-pressed={filter === "anonymous"}
            onClick={() => handleFilterChange("anonymous")}
          >
            <UserX size={15} aria-hidden="true" />
            Anonymous ({counts.anonymous})
          </button>
          <button
            type="button"
            className="admin-filter-pill"
            aria-pressed={filter === "registered"}
            onClick={() => handleFilterChange("registered")}
          >
            <UserCheck size={15} aria-hidden="true" />
            Registered ({counts.registered})
          </button>
        </div>

        {/* Dropdown + Search */}
        <div
          style={{
            display: "flex",
            flexWrap: "wrap",
            gap: "0.75rem",
            alignItems: "center",
          }}
        >
          <select
            aria-label="Filter user type dropdown"
            value={filter}
            onChange={(e) => handleFilterChange(e.target.value as UserFilterType)}
            className="form-control"
            style={{
              height: "42px",
              minWidth: "170px",
              padding: "0 0.85rem",
              fontSize: "0.88rem",
            }}
          >
            <option value="all">All Users ({counts.all})</option>
            <option value="anonymous">Anonymous ({counts.anonymous})</option>
            <option value="registered">Registered ({counts.registered})</option>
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
              placeholder="Search ID, email, stream..."
              aria-label="Search users"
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

      <div className="glass-panel" style={{ padding: 0, overflow: "hidden" }}>
        <div
          tabIndex={0}
          role="region"
          aria-label="Users and anonymous quiz tracking table"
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
                  Name / Email
                </th>
                <th style={{ padding: "1rem 1.25rem", color: "var(--text-muted)" }}>
                  Stream &amp; State
                </th>
                <th style={{ padding: "1rem 1.25rem", color: "var(--text-muted)" }}>
                  Quiz Completion Status
                </th>
                <th style={{ padding: "1rem 1.25rem", color: "var(--text-muted)" }}>
                  Timestamp
                </th>
                <th style={{ padding: "1rem 1.25rem", color: "var(--text-muted)" }}>
                  Actions
                </th>
              </tr>
            </thead>
            <tbody>
              {filteredUsers.length === 0 && (
                <tr>
                  <td
                    colSpan={7}
                    style={{
                      padding: "2rem 1.25rem",
                      textAlign: "center",
                      color: "var(--text-muted)",
                    }}
                  >
                    No matching users found.
                  </td>
                </tr>
              )}
              {filteredUsers.map((u) => {
                const isAnon = u.userType === "anonymous";
                return (
                  <tr
                    key={u.id}
                    style={{ borderBottom: "1px solid var(--border)" }}
                  >
                    <td style={{ padding: "1rem 1.25rem", whiteSpace: "nowrap" }}>
                      <code
                        style={{
                          display: "inline-block",
                          padding: "0.28rem 0.6rem",
                          borderRadius: "8px",
                          fontSize: "0.8rem",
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
                        {u.readableId}
                      </code>
                    </td>
                    <td style={{ padding: "1rem 1.25rem", whiteSpace: "nowrap" }}>
                      <span
                        style={{
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.35rem",
                          padding: "0.25rem 0.65rem",
                          borderRadius: "9999px",
                          fontSize: "0.78rem",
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
                    <td style={{ padding: "1rem 1.25rem" }}>
                      <div style={{ fontWeight: 600, color: "var(--text-main)" }}>
                        {u.name || (isAnon ? "Anonymous Visitor" : "N/A")}
                      </div>
                      <div
                        style={{
                          fontSize: "0.8rem",
                          color: "var(--text-muted)",
                        }}
                      >
                        {u.email || "Null (Not logged in)"}
                      </div>
                    </td>
                    <td style={{ padding: "1rem 1.25rem" }}>
                      <div style={{ fontWeight: 600 }}>
                        {u.stream || (
                          <span style={{ color: "var(--text-muted)", fontStyle: "italic" }}>
                            Null
                          </span>
                        )}
                      </div>
                      <div style={{ fontSize: "0.8rem", color: "var(--text-muted)" }}>
                        {u.state || "—"}
                      </div>
                    </td>
                    <td style={{ padding: "1rem 1.25rem" }}>
                      {u.quizStatus === "Completed" ? (
                        <div>
                          <span
                            style={{
                              display: "inline-block",
                              padding: "0.22rem 0.6rem",
                              borderRadius: "9999px",
                              fontSize: "0.76rem",
                              fontWeight: 700,
                              background: "var(--success-badge-bg)",
                              color: "var(--success)",
                              marginBottom: u.topCareerPreview ? "0.25rem" : 0,
                            }}
                          >
                            Completed ({u.quizAttemptsCount})
                          </span>
                          {u.topCareerPreview && (
                            <div
                              style={{
                                fontSize: "0.78rem",
                                color: "var(--text-muted)",
                              }}
                            >
                              {u.topCareerPreview}
                            </div>
                          )}
                        </div>
                      ) : u.quizStatus === "Incomplete / Null" ? (
                        <div>
                          <span
                            style={{
                              display: "inline-block",
                              padding: "0.22rem 0.6rem",
                              borderRadius: "9999px",
                              fontSize: "0.76rem",
                              fontWeight: 700,
                              background: "rgba(245, 158, 11, 0.14)",
                              color: "#d97706",
                            }}
                          >
                            Incomplete / Null
                          </span>
                          <div
                            style={{
                              fontSize: "0.76rem",
                              color: "var(--text-muted)",
                              marginTop: "0.2rem",
                            }}
                          >
                            {u.quizStep ? `Stopped at Step ${u.quizStep}/3` : "Partial attempt"}
                          </div>
                        </div>
                      ) : (
                        <span
                          style={{
                            display: "inline-block",
                            padding: "0.22rem 0.6rem",
                            borderRadius: "9999px",
                            fontSize: "0.76rem",
                            fontWeight: 600,
                            background: "var(--bg-offset)",
                            color: "var(--text-muted)",
                            border: "1px solid var(--border)",
                          }}
                        >
                          No Quiz Attempt
                        </span>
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
                      <div>{formatTimestamp(u.lastActivityIso)}</div>
                      {u.lastActivityIso !== u.createdAtIso && (
                        <div style={{ fontSize: "0.74rem", opacity: 0.8 }}>
                          Joined: {formatTimestamp(u.createdAtIso)}
                        </div>
                      )}
                    </td>
                    <td style={{ padding: "1rem 1.25rem" }}>
                      <button
                        type="button"
                        disabled={pendingDeleteId === u.id}
                        onClick={() => handleDelete(u.id, u.readableId)}
                        style={{
                          background: "none",
                          border: "none",
                          color: "#ef4444",
                          cursor: pendingDeleteId === u.id ? "wait" : "pointer",
                          display: "inline-flex",
                          alignItems: "center",
                          gap: "0.35rem",
                          fontWeight: 600,
                          fontSize: "0.84rem",
                        }}
                        title="Delete User Data"
                      >
                        <Trash2 size={15} aria-hidden="true" />
                        {pendingDeleteId === u.id ? "Deleting..." : "Delete"}
                      </button>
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
