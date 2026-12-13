"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { MapPin } from "lucide-react";

interface TopCollegeItem {
  id: string;
  name: string;
  location: string;
  state: string;
  realityScore?: number | null;
}

const FALLBACK_CATEGORIES = [
  { name: "Engineering Excellence", desc: "Top IITs, NITs and private universities for technical education.", count: "100+ Colleges" },
  { name: "Business & Management", desc: "Premium IIMs and B-Schools for future leaders.", count: "50+ Colleges" },
  { name: "Medical & Science", desc: "Leading medical colleges and research institutes.", count: "40+ Colleges" },
];

export default function TopCollegesGrid() {
  const [topColleges, setTopColleges] = useState<TopCollegeItem[]>([]);

  useEffect(() => {
    fetch("/api/colleges/top")
      .then((res) => res.json())
      .then((data) => {
        if (Array.isArray(data)) {
          setTopColleges(data);
        }
      })
      .catch(console.error);
  }, []);

  return (
    <div className="grid-cards">
      {topColleges.length > 0 ? (
        topColleges.map((college) => (
          <Link
            href={`/college/${college.id}`}
            key={college.id}
            className="glass-panel"
            style={{ textDecoration: "none", transition: "all 0.3s", display: "flex", flexDirection: "column", justifyContent: "space-between" }}
          >
            <div>
              <p style={{ color: "var(--success)", fontWeight: "700", fontSize: "0.8rem", textTransform: "uppercase", marginBottom: "0.5rem" }}>
                {college.realityScore ? `Score: ${college.realityScore}/10` : "Top College"}
              </p>
              <h3 style={{ fontSize: "1.2rem", color: "var(--primary)", marginBottom: "0.75rem" }}>{college.name}</h3>
              <p style={{ color: "var(--text-muted)", fontSize: "0.9rem", display: "flex", alignItems: "center", gap: "4px" }}>
                <MapPin size={14} /> {college.location}, {college.state}
              </p>
            </div>
          </Link>
        ))
      ) : (
        <>
          {FALLBACK_CATEGORIES.map((cat) => (
            <Link href="/colleges" key={cat.name} className="glass-panel" style={{ textDecoration: "none", transition: "all 0.3s" }}>
              <p style={{ color: "var(--accent)", fontWeight: "700", fontSize: "0.8rem", textTransform: "uppercase", marginBottom: "0.5rem" }}>{cat.count}</p>
              <h3 style={{ fontSize: "1.2rem", color: "var(--primary)", marginBottom: "0.75rem" }}>{cat.name}</h3>
              <p style={{ color: "var(--text-muted)", fontSize: "0.9rem" }}>{cat.desc}</p>
            </Link>
          ))}
          <div style={{ gridColumn: "1 / -1", textAlign: "center", marginTop: "1rem", color: "var(--text-muted)", fontSize: "0.9rem" }}>
            * We aggregate data from top Indian institutions based on recent placement and reality scores.
          </div>
        </>
      )}
    </div>
  );
}
