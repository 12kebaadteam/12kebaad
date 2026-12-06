import { Metadata } from "next";
import { notFound } from "next/navigation";
import prisma from "@/lib/prisma";
import CareerDetailClient from "./CareerDetailClient";
import DetailFaqSection, { FaqItem } from "@/components/DetailFaqSection";
import {
  computeTypicalMidCareerLPA,
  formatLPA,
  formatSalaryRange,
  normalizeLPAValue,
} from "@/lib/formatters";
import { STREAM_LABELS, formatEntryExam } from "@/lib/quizTypes";

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  
  const career = await prisma.career.findUnique({
    where: { slug: slug }
  }) || await prisma.career.findUnique({
    where: { id: slug }
  });

  if (!career) return { title: "Career Not Found | 12kebaad" };

  const canonicalUrl = `https://12kebaad.in/career/${career.slug || career.id}`;

  return {
    title: `${career.name} Roadmap & Career Guide after Class 12 | 12kebaad`,
    description: `Discover how to become a ${career.name} in India. Complete step-by-step roadmap from Class 12, top colleges, entrance exams, and salary guide for ${career.stream} students.`,
    alternates: {
      canonical: canonicalUrl,
    },
    openGraph: {
      title: `${career.name} - Career Roadmap | 12kebaad`,
      description: `How to become a ${career.name} in India after Class 12. Salary, roadmap, and top colleges.`,
      url: canonicalUrl,
      type: 'article',
    },
  };
}

export default async function CareerDetailPage({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;

  const career = await prisma.career.findUnique({
    where: { slug: slug },
    include: {
      skills: true,
      roadmaps: { orderBy: { stepNumber: 'asc' } },
    }
  }) || await prisma.career.findUnique({
    where: { id: slug },
    include: {
      skills: true,
      roadmaps: { orderBy: { stepNumber: 'asc' } },
    }
  });

  if (!career) {
    notFound();
  }

  // Find related careers
  const related = await prisma.career.findMany({
    where: {
      OR: [
        { stream: career.stream },
        { sector: career.sector }
      ],
      NOT: { id: career.id }
    },
    take: 4,
    select: {
      id: true,
      name: true,
      slug: true,
      stream: true,
      salaryRangeMin: true,
      salaryRangeMax: true,
    }
  });

  const canonicalUrl = `https://12kebaad.in/career/${career.slug || career.id}`;

  const salaryRangeText = formatSalaryRange(career.salaryRangeMin, career.salaryRangeMax);
  const typicalPayText = formatLPA(
    computeTypicalMidCareerLPA(career.salaryRangeMin, career.salaryRangeMax)
  );
  const streamLabel = STREAM_LABELS[career.stream] || career.stream;
  const yearsToJob = career.years_to_first_job || 4;
  const topSkillsText = career.keySkills?.length
    ? career.keySkills.join(", ")
    : "analytical thinking, domain mastery, and communication";

  const faqItems: FaqItem[] = [
    {
      question: `What is the average salary of a ${career.name} in India?`,
      answer: `In India, a ${career.name} typically earns between ${salaryRangeText} per year across entry to senior levels, with a typical mid-career pay of around ${typicalPayText}.`,
    },
    {
      question: `Which Class 12 stream is required to become a ${career.name}?`,
      answer: `${
        career.stream === "Any"
          ? "Students from any Class 12 stream (Science, Commerce, or Arts)"
          : `Students from the ${streamLabel} stream`
      } can pursue ${career.name}, typically via ${
        career.degreeRequired || "a relevant Bachelor's degree"
      } and ${formatEntryExam(career.entryExam)}.`,
    },
    {
      question: `How many years does it take to become a ${career.name} after 12th?`,
      answer: `It typically takes ${yearsToJob} ${
        yearsToJob === 1 ? "year" : "years"
      } after Class 12 to complete the required qualification and transition into an entry-level ${career.name} role.`,
    },
    {
      question: `What are the top skills needed for a ${career.name}?`,
      answer: `Core skills needed for a ${career.name} include ${topSkillsText}.`,
    },
  ];

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Occupation",
        "@id": `${canonicalUrl}/#occupation`,
        "name": career.name,
        "description": career.description,
        "occupationalCategory": career.sector,
        "estimatedSalary": [
          {
            "@type": "MonetaryAmountDistribution",
            "name": "annual",
            "currency": "INR",
            "minValue": Math.round((normalizeLPAValue(career.salaryRangeMin) ?? 0) * 100000),
            "maxValue": Math.round((normalizeLPAValue(career.salaryRangeMax) ?? 0) * 100000)
          }
        ],
        "qualifications": career.degreeRequired || "Bachelor's Degree",
        "skills": career.keySkills?.length ? career.keySkills.join(", ") : undefined
      },
      {
        "@type": "FAQPage",
        "@id": `${canonicalUrl}/#faq`,
        "mainEntity": faqItems.map((item) => ({
          "@type": "Question",
          "name": item.question,
          "acceptedAnswer": {
            "@type": "Answer",
            "text": item.answer,
          },
        })),
      },
      {
        "@type": "BreadcrumbList",
        "itemListElement": [
          {
            "@type": "ListItem",
            "position": 1,
            "name": "Home",
            "item": "https://12kebaad.in"
          },
          {
            "@type": "ListItem",
            "position": 2,
            "name": "Careers",
            "item": "https://12kebaad.in/careers"
          },
          {
            "@type": "ListItem",
            "position": 3,
            "name": career.name,
            "item": canonicalUrl
          }
        ]
      }
    ]
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      <CareerDetailClient initialCareer={{ ...career, related }} />
      <DetailFaqSection items={faqItems} maxWidth="900px" />
    </>
  );
}
