'use client'

import { useState, useEffect } from 'react'
import { useParams } from 'next/navigation'
import { 
  ArrowLeft, 
  Map, 
  ChevronRight, 
  GraduationCap,
  Sparkles,
  Globe,
  Users2,
  Calendar,
  Award,
  Zap as ZapIcon,
  ShieldCheck,
  Activity as ActivityIcon
} from 'lucide-react'
import Link from 'next/link'
import FeedbackSection from '@/components/FeedbackSection'
import CommentSection from '@/components/CommentSection'
import { formatEntryExam, formatTopCollegesList } from '@/lib/quizTypes'
import {
  computeTypicalMidCareerLPA,
  formatLPA,
  formatSalaryRange,
  normalizeLPAValue,
} from '@/lib/formatters'

interface RelatedCareerItem {
  id: string
  name: string
  slug?: string | null
  stream: string
}

interface CareerDetailData {
  id: string
  name: string
  slug?: string | null
  description: string
  stream: string
  sector: string
  salaryRangeMin: number
  salaryRangeMax: number
  demand: number
  growth: number
  avg_salary_lpa?: number | null
  work_from_home_possible?: string | null
  job_demand_trend?: string | null
  interestTags?: string[]
  roadmapSteps?: string[]
  entryExam?: string | null
  degreeRequired?: string | null
  keySkills?: string[]
  gender_diversity_index?: number | null
  years_to_first_job?: number | null
  self_employment_possible?: string | null
  physical_demand?: string | null
  state_specific_relevance?: string | null
  certifications_recommended?: string[]
  topColleges?: string | null
  related?: RelatedCareerItem[]
}

export default function CareerDetailClient({ initialCareer }: { initialCareer?: CareerDetailData }) {
  const { slug } = useParams()
  const [career, setCareer] = useState<CareerDetailData | null>(initialCareer || null)
  const [loading, setLoading] = useState(!initialCareer)

  useEffect(() => {
    if (!initialCareer && slug) {
      const fetchCareer = async () => {
        try {
          const res = await fetch(`/api/career/${slug}`)
          const data = await res.json()
          setCareer(data)
        } catch (error) {
          console.error(error)
        } finally {
          setLoading(false)
        }
      }
      fetchCareer()
    }
  }, [slug, initialCareer])

  if (loading) return null
  if (!career) return <div style={{ padding: '3rem', textAlign: 'center' }}>Career not found</div>

  return (
    <>
      <div style={{ maxWidth: '900px', margin: '0 auto' }}>
      <Link href="/results" className="back-link">
        <ArrowLeft size={16} style={{ marginRight: '8px', verticalAlign: 'middle' }} /> Back to recommendations
      </Link>

      {/* Header */}
      <section style={{ marginBottom: '2rem' }}>
        <h1 style={{ fontSize: '2rem', fontWeight: '800', color: 'var(--primary)', marginBottom: '1rem', lineHeight: '1.2' }}>
          {career.name}
        </h1>
        <p style={{ fontSize: '1.05rem', color: 'var(--text-muted)', lineHeight: '1.6' }}>
          {career.description}
        </p>
      </section>

      {/* At a Glance */}
      <div className="glass-panel" style={{ marginBottom: '2rem', background: 'var(--bg-offset)' }}>
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(150px, 1fr))', gap: '2rem' }}>
          <div>
            <p style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>SALARY RANGE</p>
            <p style={{ fontWeight: '700', color: 'var(--primary)', fontSize: '1.2rem' }}>{formatSalaryRange(career.salaryRangeMin, career.salaryRangeMax)} /yr</p>
          </div>
          <div>
            <p style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>DEMAND</p>
            <p style={{ fontWeight: '700', color: 'var(--primary)', fontSize: '1.2rem' }}>{career.demand}/10</p>
          </div>
          <div>
            <p style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>GROWTH</p>
            <p style={{ fontWeight: '700', color: 'var(--primary)', fontSize: '1.2rem' }}>{career.growth}/10</p>
          </div>
          <div>
            <p style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>STREAM</p>
            <p style={{ fontWeight: '700', color: 'var(--primary)', fontSize: '1.2rem' }}>{career.stream}</p>
          </div>
          <div>
            <p style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>SECTOR</p>
            <p style={{ fontWeight: '700', color: 'var(--primary)', fontSize: '1.2rem' }}>{career.sector}</p>
          </div>
          <div>
            <p style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>TYPICAL MID-CAREER PAY</p>
            <p style={{ fontWeight: '700', color: 'var(--primary)', fontSize: '1.2rem' }}>{formatLPA(computeTypicalMidCareerLPA(career.salaryRangeMin, career.salaryRangeMax))}</p>
          </div>
          <div>
            <p style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>WFH POSSIBLE</p>
            <p style={{ fontWeight: '700', color: 'var(--primary)', fontSize: '1.2rem' }}>{career.work_from_home_possible || "No"}</p>
          </div>
          <div>
            <p style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>TREND</p>
            <p style={{ fontWeight: '700', color: 'var(--primary)', fontSize: '1.2rem' }}>{career.job_demand_trend || "Stable"}</p>
          </div>
          <div>
            <p style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--text-muted)', marginBottom: '0.5rem' }}>ENTRY EXAM</p>
            <p style={{ fontWeight: '700', color: 'var(--primary)', fontSize: '1rem' }}>{formatEntryExam(career.entryExam)}</p>
          </div>
        </div>
      </div>

      {/* Interest Tags */}
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.5rem', marginBottom: '2rem' }}>
        {career.interestTags?.map((tag: string, i: number) => (
          <span key={i} style={{ fontSize: '0.8rem', background: 'rgba(232, 99, 10, 0.1)', color: 'var(--accent)', padding: '0.3rem 0.8rem', borderRadius: '8px', fontWeight: '600' }}>
            #{tag}
          </span>
        ))}
      </div>

      {/* Roadmap Section */}
      <section style={{ marginBottom: '3rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
          <Map size={24} style={{ color: 'var(--accent)' }} />
          <h2 style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--primary)' }}>Your Success Roadmap</h2>
        </div>

        <div style={{ display: 'flex', flexDirection: 'column', gap: '2rem', position: 'relative', paddingLeft: '2rem' }}>
          <div style={{ 
            position: 'absolute', left: '0', top: '10px', bottom: '10px', 
            width: '2px', background: 'var(--border)', zIndex: 0 
          }} />
          
          {((career.roadmapSteps?.length ?? 0) > 0 ? career.roadmapSteps! : [
            "Complete Class 12 in " + career.stream + " stream",
            "Prepare for admission via " + formatEntryExam(career.entryExam),
            "Pursue a " + (career.degreeRequired || "Bachelor's degree") + " in a related field",
            "Build core skills like " + (career.keySkills?.join(", ") || "Technical/Soft skills"),
            "Apply for internships or entry-level positions",
            "Climb the ladder to senior roles or specialization"
          ]).map((step: string, i: number) => (
            <div key={i} style={{ position: 'relative', zIndex: 1 }}>
              <div style={{ 
                position: 'absolute', left: '-2.5rem', top: '0', 
                width: '16px', height: '16px', borderRadius: '50%', 
                background: 'var(--bg-main)', border: '4px solid var(--primary)'
              }} />
              <h3 style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--primary)', marginBottom: '0.5rem' }}>
                Step {i + 1}: {step.split(":")[0]}
              </h3>
              <p style={{ color: 'var(--text-muted)', lineHeight: '1.6' }}>
                {step.includes(":") ? step.split(":")[1] : step}
              </p>
            </div>
          ))}
        </div>
      </section>
      {/* Market Insights & AI Analysis */}
      <section style={{ marginBottom: '3rem' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.75rem', marginBottom: '2rem' }}>
          <Sparkles size={24} style={{ color: 'var(--accent)' }} />
          <h2 style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--primary)' }}>Market Analysis & Insights</h2>
        </div>
        
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1.5rem' }}>
          <div className="glass-panel" style={{ padding: '1.5rem', background: 'var(--bg-offset)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--primary)' }}>
              <Users2 size={18} />
              <span style={{ fontWeight: '700', fontSize: '0.85rem' }}>GENDER DIVERSITY</span>
            </div>
            <p style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--primary)' }}>{career.gender_diversity_index || 50}%</p>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Inclusive work environment</p>
          </div>

          <div className="glass-panel" style={{ padding: '1.5rem', background: 'var(--bg-offset)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--primary)' }}>
              <Calendar size={18} />
              <span style={{ fontWeight: '700', fontSize: '0.85rem' }}>YEARS TO JOB</span>
            </div>
            <p style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--primary)' }}>{career.years_to_first_job || 4} Years</p>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Post-Class 12 preparation</p>
          </div>

          <div className="glass-panel" style={{ padding: '1.5rem', background: 'var(--bg-offset)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--primary)' }}>
              <ZapIcon size={18} />
              <span style={{ fontWeight: '700', fontSize: '0.85rem' }}>SELF EMPLOYMENT</span>
            </div>
            <p style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--primary)' }}>{career.self_employment_possible || "Possible"}</p>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Entrepreneurial opportunities</p>
          </div>

          <div className="glass-panel" style={{ padding: '1.5rem', background: 'var(--bg-offset)' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '1rem', color: 'var(--primary)' }}>
              <ActivityIcon size={18} />
              <span style={{ fontWeight: '700', fontSize: '0.85rem' }}>PHYSICAL DEMAND</span>
            </div>
            <p style={{ fontSize: '1.2rem', fontWeight: '800', color: 'var(--primary)' }}>{career.physical_demand || "Low"}</p>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-muted)', marginTop: '0.5rem' }}>Nature of day-to-day work</p>
          </div>
        </div>

        {career.state_specific_relevance && (
          <div style={{ marginTop: '1.5rem', padding: '1.25rem', background: 'var(--accent-badge-bg)', borderRadius: '16px', border: '1px solid rgba(232, 99, 10, 0.2)' }}>
             <p style={{ fontSize: '0.9rem', color: 'var(--text-main)', lineHeight: '1.5' }}>
              <Globe size={16} style={{ display: 'inline', marginRight: '8px', verticalAlign: 'text-bottom', color: 'var(--accent)' }} />
              <strong>Regional Relevance:</strong> {career.state_specific_relevance}
            </p>
          </div>
        )}

        {(career.certifications_recommended?.length ?? 0) > 0 && (
          <div style={{ marginTop: '1.5rem' }}>
            <h4 style={{ fontSize: '1rem', fontWeight: '700', color: 'var(--primary)', marginBottom: '1rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
              <Award size={18} style={{ color: 'var(--accent)' }} /> Recommended Certifications
            </h4>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
              {career.certifications_recommended!.map((cert: string, i: number) => (
                <span key={i} style={{ background: 'var(--bg-card)', border: '1px solid var(--border)', padding: '0.5rem 1rem', borderRadius: '10px', fontSize: '0.85rem', color: 'var(--text-main)' }}>
                  {cert}
                </span>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Details Grid */}
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(250px, 1fr))', gap: '2rem', marginBottom: '3rem' }}>
        <div>
          <h3 style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--primary)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <Sparkles size={20} style={{ color: 'var(--accent)' }} /> Key Skills Required
          </h3>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: '0.75rem' }}>
            {(career.keySkills || ["Critical Thinking", "Problem Solving", "Communication", "Time Management"]).map((skill: string, i: number) => (
              <span key={i} style={{ background: 'var(--primary-badge-bg)', color: 'var(--primary)', padding: '0.6rem 1.2rem', borderRadius: '12px', fontSize: '0.9rem', fontWeight: '600' }}>
                {skill}
              </span>
            ))}
          </div>
        </div>

        <div>
          <h3 style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--primary)', marginBottom: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
            <GraduationCap size={20} style={{ color: 'var(--accent)' }} /> Top Colleges in India
          </h3>
          <div style={{ display: 'flex', flexDirection: 'column', gap: '0.75rem' }}>
            {formatTopCollegesList(career.topColleges, 10).map((college: string, i: number) => (
              <div key={i} style={{ padding: '1rem', background: 'var(--bg-offset)', borderRadius: '12px', border: '1px solid var(--border)', fontWeight: '600', color: 'var(--text-main)' }}>
                {college}
              </div>
            ))}
          </div>
        </div>
      </div>

      {/* Typical Day */}
      <section style={{ marginBottom: '3rem' }}>
        <h3 style={{ fontSize: '1.25rem', fontWeight: '800', color: 'var(--primary)', marginBottom: '1rem' }}>
          A Typical Day in This Career
        </h3>
        <div className="glass-panel">
          <p style={{ color: 'var(--text-muted)', lineHeight: '1.7', fontSize: '0.95rem' }}>
            As a {career.name}, your day typically begins with {career.stream === 'Science' ? 'analyzing technical data and coordination meetings.' : 'strategic planning and client interactions.'} You&apos;ll spend most of your time solving complex problems and collaborating with team members. No two days are exactly alike, making it a dynamic and fulfilling choice for those who love to learn.
          </p>
        </div>
      </section>

      {/* Structured Data for SEO */}
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: JSON.stringify({
            "@context": "https://schema.org",
            "@type": "EducationalOccupationalProgram",
            "name": career.name,
            "description": career.description,
            "occupationalCategory": career.sector,
            "salaryRange": {
              "@type": "MonetaryAmount",
              "currency": "INR",
              "minValue": Math.round((normalizeLPAValue(career.salaryRangeMin) ?? 0) * 100000),
              "maxValue": Math.round((normalizeLPAValue(career.salaryRangeMax) ?? 0) * 100000)
            }
          })
        }}
      />

      {/* CTA Section */}
      <section style={{ 
        background: 'var(--primary)', 
        padding: '2rem 1.5rem', 
        borderRadius: '20px', 
        textAlign: 'center', 
        color: '#fff',
        marginBottom: '3rem'
      }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: '800', marginBottom: '0.75rem' }}>This could be your future.</h2>
        <p style={{ opacity: 0.9, fontSize: '0.95rem', maxWidth: '500px', margin: '0 auto' }}>
          Save this career to your profile or download the full report to share with your parents or mentors.
        </p>
      </section>

      {/* Related Careers - Internal Linking Boost */}
      {(career.related?.length ?? 0) > 0 && (
        <section style={{ marginBottom: '3rem' }}>
          <h3 style={{ fontSize: '1.5rem', fontWeight: '800', color: 'var(--primary)', marginBottom: '2rem' }}>
            Similar Career Paths
          </h3>
          <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: '1rem' }}>
            {career.related!.map((rel: RelatedCareerItem) => (
              <Link 
                key={rel.id} 
                href={`/career/${rel.slug || rel.id}`}
                className="glass-panel"
                style={{ padding: '1.5rem', textDecoration: 'none', transition: 'transform 0.2s' }}
              >
                <p style={{ fontSize: '0.75rem', fontWeight: '700', color: 'var(--accent)', marginBottom: '0.5rem' }}>{rel.stream}</p>
                <h4 style={{ fontSize: '1.1rem', fontWeight: '700', color: 'var(--primary)', marginBottom: '0.5rem' }}>{rel.name}</h4>
                <div style={{ display: 'flex', alignItems: 'center', gap: '0.4rem', color: 'var(--text-muted)', fontSize: '0.85rem' }}>
                  Explore roadmap <ChevronRight size={14} />
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}

      {/* Editorial Transparency & Fact-Checking */}
      <section className="glass-panel" style={{ marginBottom: '3rem', padding: '1.5rem', background: 'var(--bg-offset)', borderLeft: '4px solid var(--primary)' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem', marginBottom: '0.5rem' }}>
          <ShieldCheck size={18} style={{ color: 'var(--primary)' }} />
          <h4 style={{ fontSize: '0.95rem', fontWeight: '700', color: 'var(--primary)', margin: 0 }}>
            Editorial Policy & Data Sources
          </h4>
        </div>
        <p style={{ fontSize: '0.85rem', color: 'var(--text-muted)', lineHeight: '1.6', margin: 0 }}>
          Maintained by the <strong>12kebaad Editorial &amp; Research Team</strong>. Career benchmarks, salary brackets, and educational requirements are compiled from official regulatory portals, UGC/AICTE notifications, and verified industry hiring reports. Last reviewed: 2026. Have an update or correction? Contact us at <a href="mailto:12kebaad.team@gmail.com" style={{ color: 'var(--primary)' }}>12kebaad.team@gmail.com</a>.
        </p>
      </section>

      {/* Feedback & Comments */}
      <section style={{ marginBottom: '3rem' }}>
        <FeedbackSection careerId={career.id} />
      </section>

      <CommentSection careerId={career.id} />
    </div>
    </>
  )
}
