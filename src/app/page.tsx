"use client";

import { useState, useEffect } from "react";
import { motion } from "framer-motion";
import Link from "next/link";
import { 
  ArrowRight, 
  Users, 
  BookOpen, 
  Trophy, 
  MessageSquare,
  MapPin,
  Compass,
  Atom,
  Award,
  Palette,
  ShieldCheck,
  TrendingUp,
  GraduationCap
} from "lucide-react";

interface TopCollegeItem {
  id: string;
  name: string;
  location: string;
  state: string;
  realityScore?: number | null;
}

export default function HomePage() {
  const [topColleges, setTopColleges] = useState<TopCollegeItem[]>([]);

  useEffect(() => {
    fetch('/api/colleges/top')
      .then(res => res.json())
      .then(data => {
        if (Array.isArray(data)) {
          setTopColleges(data);
        }
      })
      .catch(console.error);
  }, []);

  return (
    <main className="full-screen-layout">
      {/* Hero Section */}
      <section className="hero-section">
        <div style={{ maxWidth: '900px', margin: '0 auto' }}>
          <motion.div
            initial={{ opacity: 0, y: 30 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.8, ease: "easeOut" }}
          >
            <h1 className="hero-title">
              Feeling stuck after 12th? <br />
              <span className="text-accent">We&apos;ve been there. Let&apos;s fix it.</span>
            </h1>
            <p className="hero-subtitle">
              The pressure is real, and generic advice doesn&apos;t help. 
              Get a data-driven career roadmap based on your unique passions, not just your marks.
            </p>
            
            <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', flexWrap: 'wrap' }}>
              <Link href="/quiz" className="btn-primary" style={{ padding: '0.9rem 2.5rem' }}>
                Take 60s Career Match <ArrowRight size={20} />
              </Link>
              <Link href="/careers" className="btn-secondary" style={{ padding: '0.9rem 2rem' }}>
                Browse All Careers
              </Link>
            </div>
          </motion.div>
        </div>
      </section>

      {/* Stats Strip */}
      <section style={{ padding: '1.5rem 1rem', textAlign: 'center' }}>
        <div style={{ 
          background: 'var(--primary)', 
          color: 'white', 
          padding: '1.25rem 1.25rem', 
          borderRadius: '20px',
          display: 'flex',
          justifyContent: 'center',
          gap: '1.5rem 2.25rem',
          flexWrap: 'wrap',
          maxWidth: '780px',
          margin: '0 auto',
          boxShadow: '0 12px 30px rgba(30, 58, 95, 0.15)'
        }}>
          <div style={{ textAlign: 'center', minWidth: '80px' }}>
            <h3 style={{ fontSize: '1.4rem', fontWeight: '800', marginBottom: '0.1rem' }}>365+</h3>
            <p style={{ opacity: 0.85, fontSize: '0.75rem' }}>Careers</p>
          </div>
          <div style={{ textAlign: 'center', minWidth: '80px' }}>
            <h3 style={{ fontSize: '1.4rem', fontWeight: '800', marginBottom: '0.1rem' }}>158+</h3>
            <p style={{ opacity: 0.85, fontSize: '0.75rem' }}>Colleges</p>
          </div>
          <div style={{ textAlign: 'center', minWidth: '80px' }}>
            <h3 style={{ fontSize: '1.4rem', fontWeight: '800', marginBottom: '0.1rem' }}>75+</h3>
            <p style={{ opacity: 0.85, fontSize: '0.75rem' }}>Entrance Exams</p>
          </div>
          <div style={{ textAlign: 'center', minWidth: '80px' }}>
            <h3 style={{ fontSize: '1.4rem', fontWeight: '800', marginBottom: '0.1rem' }}>100% Free</h3>
            <p style={{ opacity: 0.85, fontSize: '0.75rem' }}>60s Career Match</p>
          </div>
        </div>
      </section>

      {/* How It Works Section */}
      <section style={{ padding: '3rem 1rem 2rem 1rem', maxWidth: '1100px', margin: '0 auto' }}>
        <h2 style={{ 
          fontSize: '2rem', 
          textAlign: 'center', 
          color: 'var(--primary)', 
          fontWeight: '800',
          marginBottom: '2rem'
        }}>
          How It Works
        </h2>
        
        <div className="grid-cards">
          <motion.div className="glass-panel" whileHover={{ y: -6 }}>
            <div style={{ 
              width: '50px', height: '50px', 
              background: 'rgba(30, 58, 95, 0.1)', 
              borderRadius: '14px', 
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: '1rem', color: 'var(--primary)'
            }}>
              <Users size={26} />
            </div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.75rem', color: 'var(--primary)' }}>1. Unpack your interests</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>Forget traditional stream limits. Tell us what actually excites you, from coding to content creation.</p>
          </motion.div>

          <motion.div className="glass-panel" whileHover={{ y: -6 }}>
            <div style={{ 
              width: '50px', height: '50px', 
              background: 'rgba(232, 99, 10, 0.1)', 
              borderRadius: '14px', 
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: '1rem', color: 'var(--accent)'
            }}>
              <Trophy size={26} />
            </div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.75rem', color: 'var(--primary)' }}>2. Pick your work-style vibe</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>Tap through 6 rapid binary cards on timeline, WFH, exams, and independence.</p>
          </motion.div>

          <motion.div className="glass-panel" whileHover={{ y: -6 }}>
            <div style={{ 
              width: '50px', height: '50px', 
              background: 'rgba(45, 158, 107, 0.1)', 
              borderRadius: '14px', 
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              marginBottom: '1rem', color: 'var(--success)'
            }}>
              <BookOpen size={26} />
            </div>
            <h3 style={{ fontSize: '1.2rem', marginBottom: '0.75rem', color: 'var(--primary)' }}>3. Get your top 3 roadmap</h3>
            <p style={{ color: 'var(--text-muted)', fontSize: '0.95rem' }}>See your #1 career match immediately, plus top colleges and step-by-step roadmaps.</p>
          </motion.div>
        </div>
      </section>

      {/* Popular Stream & Career Guides */}
      <section style={{ padding: '4rem 1rem', maxWidth: '1100px', margin: '0 auto' }}>
        <h2 style={{ 
          fontSize: '2.2rem', 
          textAlign: 'center', 
          color: 'var(--primary)', 
          fontWeight: '800',
          marginBottom: '0.75rem',
          letterSpacing: '-0.03em'
        }}>
          Popular Stream & Career Guides
        </h2>
        <p style={{ 
          textAlign: 'center', 
          color: 'var(--text-muted)', 
          fontSize: '1.05rem',
          maxWidth: '600px',
          margin: '0 auto 3rem auto'
        }}>
          Expert-curated, in-depth roadmaps to help you choose the right course and build a successful future.
        </p>

        <div className="grid-cards" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(280px, 1fr))' }}>
          {[
            {
              title: "Ultimate 12th Guide",
              desc: "The definitive master guide to career paths across all streams after Class 12.",
              link: "/courses-after-12th",
              color: "#3B82F6",
              icon: Compass,
            },
            {
              title: "Science Stream Options",
              desc: "Deep dive into engineering, medical, biotechnology, and modern technology pathways.",
              link: "/courses-after-12th-science",
              color: "#10B981",
              icon: Atom,
            },
            {
              title: "Commerce Stream Options",
              desc: "Expert paths for Finance, CA, CS, Actuarial Science, Fintech, and Business.",
              link: "/courses-after-12th-commerce",
              color: "#F59E0B",
              icon: Award,
            },
            {
              title: "Arts & Humanities Options",
              desc: "Creative careers, law, design, journalism, psychology, and liberal arts roadmaps.",
              link: "/courses-after-12th-arts",
              color: "#EC4899",
              icon: Palette,
            },
            {
              title: "High-Salary Courses",
              desc: "Discover the most rewarding and highly-compensated career options in India.",
              link: "/high-salary-courses-after-12th",
              color: "#8B5CF6",
              icon: Trophy,
            }
          ].map((guide, idx) => {
            const Icon = guide.icon;
            return (
              <Link 
                href={guide.link} 
                key={idx} 
                style={{ textDecoration: 'none' }}
              >
                <motion.div 
                  className="glass-panel" 
                  whileHover={{ y: -6 }}
                  style={{ 
                    height: '100%', 
                    display: 'flex', 
                    flexDirection: 'column', 
                    justifyContent: 'space-between',
                    borderLeft: `4px solid ${guide.color}`
                  }}
                >
                  <div>
                    <div style={{ 
                      width: '44px', height: '44px', 
                      background: `${guide.color}15`, 
                      borderRadius: '12px', 
                      display: 'flex', alignItems: 'center', justifyContent: 'center',
                      marginBottom: '1.25rem', color: guide.color
                    }}>
                      <Icon size={22} />
                    </div>
                    <h3 style={{ fontSize: '1.2rem', marginBottom: '0.75rem', color: 'var(--primary)', fontWeight: '700' }}>
                      {guide.title}
                    </h3>
                    <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', lineHeight: '1.5' }}>
                      {guide.desc}
                    </p>
                  </div>
                  <div style={{ marginTop: '1.5rem', display: 'flex', alignItems: 'center', gap: '0.25rem', color: guide.color, fontWeight: '600', fontSize: '0.9rem' }}>
                    Read Guide <ArrowRight size={16} />
                  </div>
                </motion.div>
              </Link>
            )
          })}
        </div>
      </section>

      {/* Trust & Data Transparency Section */}
      <section className="bg-offset" style={{ padding: '3.5rem 1rem' }}>
        <div style={{ maxWidth: '1100px', margin: '0 auto' }}>
          <div style={{ textAlign: 'center', marginBottom: '2.25rem' }}>
            <h2 style={{ 
              fontSize: '2rem', 
              color: 'var(--primary)', 
              fontWeight: '800',
              marginBottom: '0.6rem'
            }}>
              Built With Real Class 12 &amp; College Seniors
            </h2>
            <p style={{ color: 'var(--text-muted)', fontSize: '1rem', maxWidth: '680px', margin: '0 auto' }}>
              No inflated hype or paid college rankings—just grounded Indian compensation data, verified exam routes, and honest campus perspectives.
            </p>
          </div>

          <div className="grid-cards">
            <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{
                  width: '46px', height: '46px',
                  background: 'rgba(16, 185, 129, 0.12)',
                  borderRadius: '12px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: '1rem', color: 'var(--success)'
                }}>
                  <TrendingUp size={22} />
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: 'var(--primary)', marginBottom: '0.6rem' }}>
                  Verified Indian Salary Benchmarks
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: '1.6' }}>
                  Every career displays realistic entry-to-senior LPA ranges and typical mid-career pay benchmarked to Indian hiring markets—not outlier headlines.
                </p>
              </div>
            </div>

            <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <div style={{
                  width: '46px', height: '46px',
                  background: 'rgba(59, 130, 246, 0.12)',
                  borderRadius: '12px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: '1rem', color: 'var(--primary)'
                }}>
                  <GraduationCap size={22} />
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: 'var(--primary)', marginBottom: '0.6rem' }}>
                  75+ Entrance Exam Pathways
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: '1.6' }}>
                  Explore eligibility criteria, target degrees, and exam timelines across JEE, NEET, CUET UG, CLAT, IPMAT, CA, and design/merit routes.
                </p>
              </div>
            </div>

            <div className="glass-panel" style={{ display: 'flex', flexDirection: 'column', justifyContent: 'space-between', borderLeft: '4px solid var(--accent)' }}>
              <div>
                <div style={{
                  width: '46px', height: '46px',
                  background: 'rgba(232, 99, 10, 0.12)',
                  borderRadius: '12px',
                  display: 'flex', alignItems: 'center', justifyContent: 'center',
                  marginBottom: '1rem', color: 'var(--accent)'
                }}>
                  <ShieldCheck size={22} />
                </div>
                <h3 style={{ fontSize: '1.15rem', fontWeight: '700', color: 'var(--primary)', marginBottom: '0.6rem' }}>
                  Are You a College Senior?
                </h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.92rem', lineHeight: '1.6', marginBottom: '1.1rem' }}>
                  Help incoming Class 12 students avoid guesswork—share real placement realities, campus pros &amp; cons, or syllabus feedback.
                </p>
              </div>
              <Link href="/feedback" style={{ color: 'var(--accent)', fontWeight: '700', fontSize: '0.9rem', textDecoration: 'none', display: 'inline-flex', alignItems: 'center', gap: '0.35rem' }}>
                Contribute a Campus Review <ArrowRight size={15} />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Colleges Section */}
      <section style={{ padding: '4rem 1rem', maxWidth: '1100px', margin: '0 auto' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem', flexWrap: 'wrap', gap: '1rem' }}>
          <div>
            <h2 style={{ fontSize: '2rem', color: 'var(--primary)', fontWeight: '800' }}>Explore Top Colleges</h2>
            <p style={{ color: 'var(--text-muted)' }}>Find the best institutions for your chosen career path.</p>
          </div>
          <Link href="/colleges" className="btn-secondary" style={{ padding: '0.6rem 1.5rem', fontSize: '0.9rem' }}>
            View All Colleges
          </Link>
        </div>

        <div className="grid-cards">
          {topColleges.length > 0 ? topColleges.map((college, i) => (
            <Link href={`/college/${college.id}`} key={i} className="glass-panel" style={{ textDecoration: 'none', transition: 'all 0.3s', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
              <div>
                <p style={{ color: 'var(--success)', fontWeight: '700', fontSize: '0.8rem', textTransform: 'uppercase', marginBottom: '0.5rem' }}>
                  {college.realityScore ? `Score: ${college.realityScore}/10` : 'Top College'}
                </p>
                <h3 style={{ fontSize: '1.2rem', color: 'var(--primary)', marginBottom: '0.75rem' }}>{college.name}</h3>
                <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem', display: 'flex', alignItems: 'center', gap: '4px' }}>
                  <MapPin size={14} /> {college.location}, {college.state}
                </p>
              </div>
            </Link>
          )) : (
            <>
              {[
                { name: "Engineering Excellence", desc: "Top IITs, NITs and private universities for technical education.", count: "100+ Colleges" },
                { name: "Business & Management", desc: "Premium IIMs and B-Schools for future leaders.", count: "50+ Colleges" },
                { name: "Medical & Science", desc: "Leading medical colleges and research institutes.", count: "40+ Colleges" }
              ].map((cat, i) => (
                <Link href="/colleges" key={i} className="glass-panel" style={{ textDecoration: 'none', transition: 'all 0.3s' }}>
                  <p style={{ color: 'var(--accent)', fontWeight: '700', fontSize: '0.8rem', textTransform: 'uppercase', marginBottom: '0.5rem' }}>{cat.count}</p>
                  <h3 style={{ fontSize: '1.2rem', color: 'var(--primary)', marginBottom: '0.75rem' }}>{cat.name}</h3>
                  <p style={{ color: 'var(--text-muted)', fontSize: '0.9rem' }}>{cat.desc}</p>
                </Link>
              ))}
              <div style={{ gridColumn: '1 / -1', textAlign: 'center', marginTop: '1rem', color: 'var(--text-muted)', fontSize: '0.9rem' }}>
                * We aggregate data from top Indian institutions based on recent placement and reality scores.
              </div>
            </>
          )}
        </div>
      </section>

      {/* CTA Bottom Section */}
      <section style={{ padding: '2rem 1rem', textAlign: 'center' }}>
        <div style={{ 
          maxWidth: '700px', 
          margin: '0 auto',
          background: 'var(--primary)', 
          color: 'white',
          padding: '2.5rem 1.5rem',
          borderRadius: '24px',
          boxShadow: '0 20px 40px rgba(30, 58, 95, 0.2)'
        }}>
          <h2 style={{ fontSize: '1.8rem', fontWeight: '800', marginBottom: '0.75rem' }}>
            Tired of guessing your future?
          </h2>
          <p style={{ fontSize: '0.95rem', opacity: 0.9, maxWidth: '480px', margin: '0 auto 1.5rem auto' }}>
            Get your Top 3 personalized career matches, verified Indian salary benchmarks, and step-by-step roadmaps in under 60 seconds.
          </p>
          <Link href="/quiz" className="btn-primary" style={{ padding: '0.9rem 2.5rem', fontSize: '1rem', background: 'white', color: 'var(--primary)', display: 'inline-flex', alignItems: 'center', gap: '0.5rem' }}>
            Take 60s Career Match <ArrowRight size={18} />
          </Link>
        </div>
      </section>

      {/* Quick Feedback Link */}
      <section style={{ padding: '1.5rem 1rem', textAlign: 'center' }}>
        <p style={{ color: 'var(--text-muted)', display: 'flex', alignItems: 'center', justifyContent: 'center', gap: '0.5rem', fontSize: '0.85rem' }}>
          <MessageSquare size={14} /> Have suggestions? 
          <Link href="/feedback" style={{ color: 'var(--primary)', fontWeight: '600', textDecoration: 'none' }}>
            Give Feedback
          </Link>
        </p>
        <p style={{ color: 'var(--text-muted)', fontSize: '0.8rem', marginTop: '1rem', opacity: 0.8 }}>
          Disclaimer: 12kebaad is a data-driven tool to aid your decision making. It is not a replacement for professional human career counselors. Please consult a professional before making major life decisions.
        </p>
      </section>
    </main>
  );
}
