'use client'

import { useState, useEffect, useRef } from 'react'
import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useSession, signOut } from 'next-auth/react'
import { LogOut, Menu, X, Sparkles, Bookmark, Compass, ChevronDown } from 'lucide-react'
import SearchBar from './SearchBar'

export default function NavBar() {
  const pathname = usePathname()
  const { data: session } = useSession()
  const [scrolled, setScrolled] = useState(false)
  const [hidden, setHidden] = useState(false)
  const [menuPathname, setMenuPathname] = useState<string | null>(null)
  const [isSearchOpen, setIsSearchOpen] = useState(false)
  const [profileMenuPathname, setProfileMenuPathname] = useState<string | null>(null)
  const lastScrollYRef = useRef(0)
  const profileMenuRef = useRef<HTMLDivElement>(null)

  const isMenuOpen = menuPathname === pathname
  const isProfileOpen = profileMenuPathname === pathname
  const toggleMenu = () => setMenuPathname((prev) => (prev === pathname ? null : pathname))
  const closeMenu = () => setMenuPathname(null)
  const toggleProfileMenu = () =>
    setProfileMenuPathname((prev) => (prev === pathname ? null : pathname))
  const closeProfileMenu = () => setProfileMenuPathname(null)

  useEffect(() => {
    if (!isProfileOpen) return

    const handlePointerDown = (e: MouseEvent) => {
      if (profileMenuRef.current && !profileMenuRef.current.contains(e.target as Node)) {
        setProfileMenuPathname(null)
      }
    }

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        setProfileMenuPathname(null)
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [isProfileOpen])

  useEffect(() => {
    let rafId: number | null = null
    lastScrollYRef.current = window.scrollY

    const updateNavOnScroll = () => {
      rafId = null
      const currentY = window.scrollY
      setScrolled(currentY > 20)

      if (isMenuOpen || isSearchOpen || isProfileOpen || currentY <= 80) {
        setHidden(false)
        lastScrollYRef.current = currentY
        return
      }

      const delta = currentY - lastScrollYRef.current
      if (Math.abs(delta) >= 10) {
        setHidden(delta > 0)
        lastScrollYRef.current = currentY
      }
    }

    const handleScroll = () => {
      if (rafId === null) {
        rafId = window.requestAnimationFrame(updateNavOnScroll)
      }
    }

    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => {
      window.removeEventListener('scroll', handleScroll)
      if (rafId !== null) window.cancelAnimationFrame(rafId)
    }
  }, [isMenuOpen, isSearchOpen, isProfileOpen])

  const desktopNavLinks = [
    { href: '/', label: 'Home' },
    { href: '/careers', label: 'Careers' },
    { href: '/colleges', label: 'Colleges' },
    { href: '/exams', label: 'Exams' },
    { href: '/compare', label: 'Compare' },
    { href: '/about', label: 'About' },
  ]

  const mobileNavLinks = [
    { href: '/', label: 'Home' },
    { href: '/careers', label: 'Careers' },
    { href: '/colleges', label: 'Colleges' },
    { href: '/exams', label: 'Exams' },
    { href: '/compare', label: 'Compare' },
    { href: '/bookmarks', label: 'Saved' },
    { href: '/about', label: 'About' },
  ]

  const isLinkActive = (href: string) =>
    href === '/' ? pathname === '/' : pathname === href || pathname.startsWith(`${href}/`)

  const isNavHidden = hidden && !isMenuOpen && !isSearchOpen && !isProfileOpen
  const avatarInitial = session?.user?.name?.trim()?.charAt(0)?.toUpperCase() || 'U'

  return (
    <>
      <nav className={`navbar ${scrolled ? 'navbar--scrolled' : ''} ${isNavHidden ? 'navbar--hidden' : ''}`}>
        <div className="navbar-container">
          <div className="navbar-top">
            <Link href="/" className="logo">
              <img src="/logo.png" alt="Logo" className="logo-img" />
              <span className="logo-text">12kebaad</span>
            </Link>

            <div className="nav-desktop-links">
              {desktopNavLinks.map((link) => (
                <Link
                  key={link.href}
                  href={link.href}
                  className={`nav-link ${isLinkActive(link.href) ? 'active' : ''}`}
                >
                  {link.label}
                </Link>
              ))}
            </div>

            <div className="nav-right">
              <div className="desktop-search-wrapper">
                <SearchBar onFocusChange={setIsSearchOpen} />
              </div>

              <Link href="/quiz" className="nav-quiz-cta hide-mobile">
                <Sparkles size={15} aria-hidden="true" />
                <span>Career Test</span>
              </Link>

              {session ? (
                <div className="nav-profile-menu-wrap hide-mobile" ref={profileMenuRef}>
                  <button
                    type="button"
                    onClick={toggleProfileMenu}
                    className="nav-avatar-trigger"
                    aria-expanded={isProfileOpen}
                    aria-haspopup="menu"
                    aria-label="Open profile menu"
                  >
                    <span className="nav-avatar inline-flex items-center justify-center w-9 h-9 rounded-lg leading-none">
                      {avatarInitial}
                    </span>
                    <ChevronDown
                      size={14}
                      aria-hidden="true"
                      className={`nav-avatar-chevron ${isProfileOpen ? 'open' : ''}`}
                    />
                  </button>

                  {isProfileOpen && (
                    <div className="nav-profile-dropdown" role="menu" aria-label="Account menu">
                      <div className="nav-profile-header">
                        <p className="nav-profile-name">
                          {session.user?.name || 'Student Account'}
                        </p>
                        {session.user?.email && (
                          <p className="nav-profile-email">{session.user.email}</p>
                        )}
                      </div>

                      <Link
                        href="/results"
                        role="menuitem"
                        onClick={closeProfileMenu}
                        className="nav-profile-item"
                      >
                        <Compass size={16} aria-hidden="true" />
                        <span>My Career Results</span>
                      </Link>

                      <Link
                        href="/bookmarks"
                        role="menuitem"
                        onClick={closeProfileMenu}
                        className="nav-profile-item"
                      >
                        <Bookmark size={16} aria-hidden="true" />
                        <span>Saved Items</span>
                      </Link>

                      <div className="nav-profile-divider" role="separator" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          closeProfileMenu()
                          signOut({ callbackUrl: '/' })
                        }}
                        className="nav-profile-item nav-profile-item--danger"
                      >
                        <LogOut size={16} aria-hidden="true" />
                        <span>Log Out</span>
                      </button>
                    </div>
                  )}
                </div>
              ) : (
                <Link href="/form" className="nav-signin-btn hide-mobile">
                  Start Now →
                </Link>
              )}

              <button
                className="hamburger-btn"
                onClick={toggleMenu}
                aria-label="Toggle Menu"
              >
                {isMenuOpen ? <X size={28} /> : <Menu size={28} />}
              </button>
            </div>
          </div>
        </div>
      </nav>

      {/* Mobile Menu Overlay */}
      <div className={`mobile-menu-overlay ${isMenuOpen ? 'open' : ''}`}>
        <div className="mobile-menu-content">
          <div className="mobile-menu-search">
            <SearchBar onFocusChange={setIsSearchOpen} />
          </div>

          <Link href="/quiz" className="nav-quiz-cta nav-quiz-cta--mobile" onClick={closeMenu}>
            <Sparkles size={16} aria-hidden="true" />
            <span>Take 60s Career Test</span>
          </Link>

          <div className="mobile-nav-links">
            {mobileNavLinks.map((link) => (
              <Link
                key={`mobile-${link.href}`}
                href={link.href}
                onClick={closeMenu}
                className={`mobile-nav-link ${isLinkActive(link.href) ? 'active' : ''}`}
              >
                {link.label}
              </Link>
            ))}
          </div>

          <div className="mobile-menu-footer">
            {session ? (
              <div className="mobile-auth-section">
                <Link href="/results" className="mobile-profile-link" onClick={closeMenu}>
                  <div className="nav-avatar inline-flex items-center justify-center w-9 h-9 rounded-lg leading-none">
                    {avatarInitial}
                  </div>
                  <span>My Results</span>
                </Link>
                <button onClick={() => signOut({ callbackUrl: '/' })} className="mobile-logout-btn">
                  <LogOut size={20} />
                  Logout
                </button>
              </div>
            ) : (
              <Link href="/form" className="mobile-signin-btn" onClick={closeMenu}>
                Start Now →
              </Link>
            )}
          </div>
        </div>
      </div>
    </>
  )
}
