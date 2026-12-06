import { MetadataRoute } from 'next'

export default function robots(): MetadataRoute.Robots {
  const publicAllows = [
    '/',
    '/careers',
    '/career/',
    '/colleges',
    '/college/',
    '/exams',
    '/compare',
    '/quiz',
    '/about',
  ]

  const privateDisallows = [
    '/admin/',
    '/admin-login',
    '/api/',
    '/results',
    '/bookmarks',
    '/onboarding',
  ]

  const crawlerAgents = [
    'OAI-SearchBot',
    'ChatGPT-User',
    'PerplexityBot',
    'Claude-SearchBot',
    'Googlebot',
    'Bingbot',
    '*',
  ]

  return {
    rules: crawlerAgents.map((userAgent) => ({
      userAgent,
      allow: publicAllows,
      disallow: privateDisallows,
    })),
    sitemap: 'https://12kebaad.in/sitemap.xml',
  }
}
