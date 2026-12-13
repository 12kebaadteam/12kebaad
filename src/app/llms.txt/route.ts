import { NextResponse } from "next/server";
import { getPlatformStats } from "@/lib/stats";

export const revalidate = 3600;

export async function GET() {
  const stats = await getPlatformStats();

  const body = `# 12kebaad.in

> Free, data-backed career, college, and entrance exam guidance platform for Class 12 students across India, featuring realistic LPA salary ranges and a 60-second career match quiz.

## Core Tools
- [60-Second Career Match Quiz](https://12kebaad.in/quiz): Personalized Top 3 career recommendations calibrated to Class 12 stream, budget, and work-style preferences.
- [Compare Careers Side-by-Side](https://12kebaad.in/compare): Direct comparison of Indian career paths, required entrance exams, skills, and entry-to-senior LPA salaries.

## Directories
- [${stats.careersLabel} Careers After Class 12](https://12kebaad.in/careers): Complete database of Science, Commerce, and Arts career paths with Indian salary benchmarks.
- [${stats.collegesLabel} Colleges in India](https://12kebaad.in/colleges): Verified placement statistics, location details, and course offerings across Indian universities.
- [${stats.examsLabel} Entrance Exams](https://12kebaad.in/exams): Eligibility criteria, exam schedules, and official application links for CUET, JEE, NEET, CLAT, IPMAT, and more.
- [High Salary Courses After 12th](https://12kebaad.in/high-salary-courses-after-12th): Curated guide to high-ROI degrees and professional pathways in India.
`;

  return new NextResponse(body, {
    headers: {
      "Content-Type": "text/plain; charset=utf-8",
    },
  });
}
