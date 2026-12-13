import Link from "next/link";
import type { ReactNode } from "react";
import { SOCIAL_LINKS, type SocialLinkItem } from "../lib/socialLinks";

const SOCIAL_ICONS: Record<SocialLinkItem["name"], ReactNode> = {
  Instagram: (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M7.8 2h8.4C19.4 2 22 4.6 22 7.8v8.4a5.8 5.8 0 0 1-5.8 5.8H7.8C4.6 22 2 19.4 2 16.2V7.8A5.8 5.8 0 0 1 7.8 2m-.2 2A3.6 3.6 0 0 0 4 7.6v8.8C4 18.39 5.61 20 7.6 20h8.8a3.6 3.6 0 0 0 3.6-3.6V7.6C20 5.61 18.39 4 16.4 4H7.6m9.65 1.5a1.25 1.25 0 0 1 1.25 1.25A1.25 1.25 0 0 1 17.25 8 1.25 1.25 0 0 1 16 6.75a1.25 1.25 0 0 1 1.25-1.25M12 7a5 5 0 0 1 5 5 5 5 0 0 1-5 5 5 5 0 0 1-5-5 5 5 0 0 1 5-5m0 2a3 3 0 0 0-3 3 3 3 0 0 0 3 3 3 3 0 0 0 3-3 3 3 0 0 0-3-3z" />
    </svg>
  ),
  YouTube: (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M23.498 6.186a3.016 3.016 0 0 0-2.122-2.136C19.505 3.545 12 3.545 12 3.545s-7.505 0-9.377.505A3.017 3.017 0 0 0 .502 6.186C0 8.07 0 12 0 12s0 3.93.502 5.814a3.016 3.016 0 0 0 2.122 2.136c1.871.505 9.376.505 9.376.505s7.505 0 9.377-.505a3.015 3.015 0 0 0 2.122-2.136C24 15.93 24 12 24 12s0-3.93-.502-5.814zM9.545 15.568V8.432L15.818 12l-6.273 3.568z" />
    </svg>
  ),
  LinkedIn: (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M19 3a2 2 0 0 1 2 2v14a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h14m-.5 15.5v-5.3a3.26 3.26 0 0 0-3.26-3.26c-.85 0-1.84.52-2.28 1.3v-1.11h-2.79v8.37h2.79v-4.93c0-.77.62-1.4 1.39-1.4a1.4 1.4 0 0 1 1.4 1.4v4.93h2.75M6.88 8.56a1.68 1.68 0 0 0 1.68-1.68c0-.93-.75-1.69-1.68-1.69a1.69 1.69 0 0 0-1.69 1.69c0 .93.76 1.68 1.69 1.68m1.39 9.94v-8.37H5.5v8.37h2.77z" />
    </svg>
  ),
  Quora: (
    <svg xmlns="http://www.w3.org/2000/svg" width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path transform="translate(1 1.85)" d="M12.738 16.61c-.85-1.564-1.747-3.133-3.44-3.133-.487 0-.968.122-1.404.355l-.553-1.158c.898-.58 1.94-.915 3.01-.915 2.008 0 3.218 1.113 4.104 2.526.74-1.178 1.163-2.752 1.163-4.811 0-4.122-1.696-6.774-4.63-6.774-2.95 0-4.633 2.652-4.633 6.774 0 4.072 1.682 6.737 4.632 6.737.603 0 1.176-.095 1.737-.275.005.237.01.472.014.674zm5.792 2.416c-.424.544-1.083 1.07-2.094 1.07-1.27 0-2.104-.725-2.768-1.833-.81.304-1.688.468-2.633.468-5.043 0-8.485-3.748-8.485-9.257C2.55 3.972 6 0.22 11.035.22c5.05 0 8.497 3.752 8.497 9.254 0 2.912-1.011 5.394-2.732 7.058.532.86 1.041 1.437 1.68 1.437.454 0 .73-.237.916-.585l1.134.568z" />
    </svg>
  ),
};

export default function Footer() {
  return (
    <footer style={{ 
      background: 'var(--bg-offset)', 
      borderTop: '1px solid var(--border)',
      padding: '3rem 1rem 2rem 1rem'
    }}>
      <div style={{ maxWidth: '1100px', width: '100%', margin: '0 auto' }}>
        <div style={{ 
          display: 'flex', 
          justifyContent: 'space-between', 
          flexWrap: 'wrap', 
          gap: '3rem',
          marginBottom: '4rem'
        }}>
          {/* Brand Column */}
          <div style={{ flex: '1', minWidth: '250px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '0.8rem', marginBottom: '1.5rem' }}>
              <img src="/logo.png" alt="12kebaad Logo" style={{ height: '36px', borderRadius: '6px' }} />
              <h3 style={{ color: "var(--primary)", margin: 0, fontWeight: '800', fontSize: '1.5rem' }}>12kebaad</h3>
            </div>
            <p style={{ color: "var(--text-muted)", fontSize: "0.95rem", lineHeight: "1.6", maxWidth: '300px' }}>
              The definitively smarter way to navigate your career after Class 12. Decision-first guidance for a brighter future.
            </p>
            <div style={{ display: 'flex', gap: '1rem', alignItems: 'center', marginTop: '1.25rem' }}>
              {SOCIAL_LINKS.map((item) => (
                <a
                  key={item.name}
                  href={item.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  style={{ color: 'var(--text-muted)', transition: 'color 0.2s', display: 'inline-flex', padding: '0.25rem' }}
                  aria-label={item.name}
                >
                  {SOCIAL_ICONS[item.name]}
                </a>
              ))}
            </div>
          </div>

          {/* Links Columns */}
          <div style={{ display: 'flex', gap: '4rem', flexWrap: 'wrap' }}>
            <div>
              <h4 style={{ color: "var(--primary)", marginBottom: "1.5rem", fontWeight: '700' }}>Platform</h4>
              <ul style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: "0.8rem" }}>
                <li><Link href="/" style={{ color: "var(--text-muted)", textDecoration: "none", fontSize: "0.95rem" }}>Home</Link></li>
                <li><Link href="/quiz" style={{ color: "var(--text-muted)", textDecoration: "none", fontSize: "0.95rem" }}>Career Quiz</Link></li>
                <li><Link href="/careers" style={{ color: "var(--text-muted)", textDecoration: "none", fontSize: "0.95rem" }}>Browse Careers</Link></li>
                <li><Link href="/colleges" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.95rem' }}>Colleges</Link></li>
                <li><Link href="/exams" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.95rem' }}>Exams</Link></li>
                <li><Link href="/compare" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.95rem' }}>Compare Careers</Link></li>
                <li><Link href="/bookmarks" style={{ color: 'var(--text-muted)', textDecoration: 'none', fontSize: '0.95rem' }}>My Bookmarks</Link></li>
                <li><Link href="/parents" style={{ color: "var(--accent)", textDecoration: "none", fontSize: "0.95rem", fontWeight: "600" }}>For Parents</Link></li>
                <li><Link href="/about" style={{ color: "var(--text-muted)", textDecoration: "none", fontSize: "0.95rem" }}>About Us</Link></li>
              </ul>
            </div>

            <div>
              <h4 style={{ color: "var(--primary)", marginBottom: "1.5rem", fontWeight: '700' }}>Legal</h4>
              <ul style={{ listStyle: "none", padding: 0, display: "flex", flexDirection: "column", gap: "0.8rem" }}>
                <li><Link href="/privacy" style={{ color: "var(--text-muted)", textDecoration: "none", fontSize: "0.95rem" }}>Privacy Policy</Link></li>
                <li><Link href="/terms" style={{ color: "var(--text-muted)", textDecoration: "none", fontSize: "0.95rem" }}>Terms & Conditions</Link></li>
              </ul>
            </div>
          </div>
        </div>

        <div style={{ 
          borderTop: '1px solid var(--border)', 
          paddingTop: '2rem',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <p style={{ 
            fontSize: 'clamp(0.75rem, 3.3vw, 0.9rem)', 
            color: 'var(--text-muted)',
            whiteSpace: 'nowrap',
            margin: 0
          }}>
            © 2026 <span style={{ fontWeight: '600', color: 'var(--primary)' }}>12kebaad</span> · Built by <span style={{ fontWeight: '600', color: 'var(--primary)' }}>MyPaperTrail</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
