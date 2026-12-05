import { RankedCareerMatch, STREAM_LABELS } from './quizTypes'
import { formatSalaryRange } from './formatters'

export interface RankedCareerResult extends RankedCareerMatch {
  matchPercentage?: number
}

const CANVAS_WIDTH = 1080
const CANVAS_HEIGHT = 1920
const FONT_FAMILY =
  'Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif'

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.min(radius, width / 2, height / 2)
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.lineTo(x + width - r, y)
  ctx.quadraticCurveTo(x + width, y, x + width, y + r)
  ctx.lineTo(x + width, y + height - r)
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height)
  ctx.lineTo(x + r, y + height)
  ctx.quadraticCurveTo(x, y + height, x, y + height - r)
  ctx.lineTo(x, y + r)
  ctx.quadraticCurveTo(x, y, x + r, y)
  ctx.closePath()
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const words = (text || '').trim().split(/\s+/).filter(Boolean)
  if (words.length === 0) return []

  const lines: string[] = []
  let currentLine = ''

  for (let i = 0; i < words.length; i++) {
    const word = words[i]
    const testLine = currentLine ? `${currentLine} ${word}` : word
    if (ctx.measureText(testLine).width <= maxWidth) {
      currentLine = testLine
    } else {
      if (currentLine) {
        lines.push(currentLine)
        currentLine = word
      } else {
        // Single very long word
        lines.push(word)
        currentLine = ''
      }

      if (lines.length === maxLines) {
        // Truncate the last allowed line with ellipsis if more words remain
        let truncated = lines[maxLines - 1]
        while (truncated.length > 1 && ctx.measureText(`${truncated}…`).width > maxWidth) {
          truncated = truncated.slice(0, -1).trimEnd()
        }
        lines[maxLines - 1] = `${truncated}…`
        return lines
      }
    }
  }

  if (currentLine && lines.length < maxLines) {
    lines.push(currentLine)
  } else if (currentLine && lines.length === maxLines) {
    let last = `${lines[maxLines - 1]} ${currentLine}`
    while (last.length > 1 && ctx.measureText(`${last}…`).width > maxWidth) {
      last = last.slice(0, -1).trimEnd()
    }
    lines[maxLines - 1] = `${last}…`
  }

  return lines
}

function drawCenteredTextWithSpacing(
  ctx: CanvasRenderingContext2D,
  text: string,
  centerX: number,
  y: number,
  letterSpacing: number
) {
  const chars = Array.from(text)
  const widths = chars.map((ch) => ctx.measureText(ch).width)
  const totalWidth =
    widths.reduce((sum, w) => sum + w, 0) + Math.max(0, chars.length - 1) * letterSpacing
  let cursorX = centerX - totalWidth / 2

  const prevAlign = ctx.textAlign
  ctx.textAlign = 'left'
  for (let i = 0; i < chars.length; i++) {
    ctx.fillText(chars[i], cursorX, y)
    cursorX += widths[i] + letterSpacing
  }
  ctx.textAlign = prevAlign
}

export async function generateCareerStoryImage(
  career: RankedCareerResult
): Promise<File> {
  if (typeof document === 'undefined') {
    throw new Error('Story card generation requires a browser environment.')
  }

  // Ensure web fonts (Inter) are settled if available
  if (document.fonts?.ready) {
    await Promise.race([
      document.fonts.ready,
      new Promise((resolve) => setTimeout(resolve, 400)),
    ])
  }

  const canvas = document.createElement('canvas')
  canvas.width = CANVAS_WIDTH
  canvas.height = CANVAS_HEIGHT
  const ctx = canvas.getContext('2d')
  if (!ctx) {
    throw new Error('Could not initialize 2D canvas context.')
  }

  const matchPercentage = Math.round(
    career.matchPercentage ?? career.matchScore ?? 95
  )
  const streamLabel = STREAM_LABELS[career.stream] || career.stream || 'All Streams'
  const sectorLabel = career.sector || 'Career Path'
  const yearsText =
    career.years_to_first_job !== null &&
    career.years_to_first_job !== undefined &&
    career.years_to_first_job > 0
      ? `${career.years_to_first_job} ${career.years_to_first_job === 1 ? 'Year' : 'Years'} to First Job`
      : '3–4 Years to First Job'
  const topReason =
    career.matchReasons?.[0] ||
    career.whyItFits ||
    'Strongly aligned with your stream, interests, and work-style vibe'

  // 1. Dark Navy Gradient Background
  const bgGrad = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT)
  bgGrad.addColorStop(0, '#070B14')
  bgGrad.addColorStop(0.5, '#0B0F19')
  bgGrad.addColorStop(1, '#111A2E')
  ctx.fillStyle = bgGrad
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  // Ambient Spotify-Wrapped radial glows (Electric Blue + Warm Amber)
  const glowBlueTop = ctx.createRadialGradient(210, 320, 40, 210, 320, 620)
  glowBlueTop.addColorStop(0, 'rgba(76, 110, 245, 0.30)')
  glowBlueTop.addColorStop(1, 'rgba(76, 110, 245, 0)')
  ctx.fillStyle = glowBlueTop
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  const glowAmberMid = ctx.createRadialGradient(890, 740, 30, 890, 740, 560)
  glowAmberMid.addColorStop(0, 'rgba(255, 158, 100, 0.22)')
  glowAmberMid.addColorStop(1, 'rgba(255, 158, 100, 0)')
  ctx.fillStyle = glowAmberMid
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  const glowBlueBottom = ctx.createRadialGradient(540, 1700, 40, 540, 1700, 650)
  glowBlueBottom.addColorStop(0, 'rgba(76, 110, 245, 0.20)')
  glowBlueBottom.addColorStop(1, 'rgba(76, 110, 245, 0)')
  ctx.fillStyle = glowBlueBottom
  ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT)

  // Subtle decorative arcs
  ctx.save()
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.04)'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(960, 220, 260, 0, Math.PI * 2)
  ctx.stroke()
  ctx.beginPath()
  ctx.arc(120, 1480, 310, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()

  // Outer card frame
  ctx.save()
  drawRoundedRect(ctx, 36, 36, CANVAS_WIDTH - 72, CANVAS_HEIGHT - 72, 48)
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.09)'
  ctx.lineWidth = 2
  ctx.stroke()
  ctx.restore()

  // 2. Top Brand Header: 12KEBAAD.IN • 60-SECOND CAREER MATCH
  const headerPillW = 730
  const headerPillH = 66
  const headerPillX = (CANVAS_WIDTH - headerPillW) / 2
  const headerPillY = 108

  ctx.save()
  drawRoundedRect(ctx, headerPillX, headerPillY, headerPillW, headerPillH, 33)
  ctx.fillStyle = 'rgba(19, 26, 44, 0.9)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(76, 110, 245, 0.45)'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.font = `800 22px ${FONT_FAMILY}`
  ctx.fillStyle = '#CBD5E1'
  ctx.textBaseline = 'middle'
  drawCenteredTextWithSpacing(
    ctx,
    '12KEBAAD.IN • 60-SECOND CAREER MATCH',
    CANVAS_WIDTH / 2,
    headerPillY + headerPillH / 2 + 1,
    2.2
  )
  ctx.restore()

  // 3. Glowing Match Badge: ${matchPercentage}% MATCH
  const matchBadgeW = 420
  const matchBadgeH = 92
  const matchBadgeX = (CANVAS_WIDTH - matchBadgeW) / 2
  const matchBadgeY = 238

  ctx.save()
  ctx.shadowColor = 'rgba(76, 110, 245, 0.65)'
  ctx.shadowBlur = 40
  drawRoundedRect(ctx, matchBadgeX, matchBadgeY, matchBadgeW, matchBadgeH, 46)
  const badgeGrad = ctx.createLinearGradient(
    matchBadgeX,
    matchBadgeY,
    matchBadgeX + matchBadgeW,
    matchBadgeY + matchBadgeH
  )
  badgeGrad.addColorStop(0, '#4C6EF5')
  badgeGrad.addColorStop(1, '#FF9E64')
  ctx.fillStyle = badgeGrad
  ctx.fill()
  ctx.restore()

  ctx.save()
  ctx.font = `900 44px ${FONT_FAMILY}`
  ctx.fillStyle = '#0B0F19'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(
    `${matchPercentage}% MATCH`,
    CANVAS_WIDTH / 2,
    matchBadgeY + matchBadgeH / 2 + 2
  )
  ctx.restore()

  // 4. Bold Centered Career Title + Stream/Sector Pill
  const titleMaxWidth = 900
  let titleFontSize = 76
  if (career.name.length > 34) titleFontSize = 58
  else if (career.name.length > 22) titleFontSize = 66

  ctx.save()
  ctx.font = `800 ${titleFontSize}px ${FONT_FAMILY}`
  const titleLines = wrapTextLines(ctx, career.name, titleMaxWidth, 3)
  const titleLineHeight = titleFontSize * 1.18
  const titleStartY = titleLines.length === 1 ? 455 : titleLines.length === 2 ? 430 : 405

  ctx.fillStyle = '#F8FAFC'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  titleLines.forEach((line, idx) => {
    ctx.fillText(line, CANVAS_WIDTH / 2, titleStartY + idx * titleLineHeight)
  })
  ctx.restore()

  // Stream / Sector Pill
  const pillText = `${streamLabel}  •  ${sectorLabel}`
  ctx.save()
  ctx.font = `700 28px ${FONT_FAMILY}`
  const pillTextW = ctx.measureText(pillText).width
  const streamPillW = Math.min(880, pillTextW + 72)
  const streamPillH = 60
  const streamPillX = (CANVAS_WIDTH - streamPillW) / 2
  const streamPillY = titleStartY + titleLines.length * titleLineHeight + 28

  drawRoundedRect(ctx, streamPillX, streamPillY, streamPillW, streamPillH, 30)
  ctx.fillStyle = 'rgba(76, 110, 245, 0.18)'
  ctx.fill()
  ctx.strokeStyle = 'rgba(116, 143, 252, 0.45)'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.fillStyle = '#93B4FF'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(pillText, CANVAS_WIDTH / 2, streamPillY + streamPillH / 2 + 1)
  ctx.restore()

  // 5. Three Clean Stat Cards
  const cardX = 84
  const cardW = CANVAS_WIDTH - 168 // 912px
  const cardGap = 28
  const cardsStartY = Math.max(820, streamPillY + streamPillH + 64)

  const drawStatCard = (
    y: number,
    height: number,
    accentColor: string,
    label: string,
    drawContent: (innerX: number, innerY: number, innerW: number) => void
  ) => {
    ctx.save()
    drawRoundedRect(ctx, cardX, y, cardW, height, 28)
    ctx.fillStyle = 'rgba(19, 26, 44, 0.92)'
    ctx.fill()
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.10)'
    ctx.lineWidth = 2
    ctx.stroke()

    // Left accent strip
    drawRoundedRect(ctx, cardX + 20, y + 26, 8, height - 52, 4)
    ctx.fillStyle = accentColor
    ctx.fill()

    // Label
    ctx.font = `800 22px ${FONT_FAMILY}`
    ctx.fillStyle = '#94A3B8'
    ctx.textAlign = 'left'
    ctx.textBaseline = 'top'
    ctx.fillText(label, cardX + 56, y + 32)

    drawContent(cardX + 56, y + 76, cardW - 96)
    ctx.restore()
  }

  // Stat Card 1: Salary Range
  const salaryCardH = 186
  drawStatCard(cardsStartY, salaryCardH, '#FF9E64', 'SALARY RANGE', (ix, iy) => {
    ctx.font = `800 54px ${FONT_FAMILY}`
    ctx.fillStyle = '#FF9E64'
    ctx.textBaseline = 'top'
    ctx.fillText(formatSalaryRange(career.salaryRangeMin, career.salaryRangeMax), ix, iy)
  })

  // Stat Card 2: Timeline
  const timelineCardY = cardsStartY + salaryCardH + cardGap
  const timelineCardH = 186
  drawStatCard(timelineCardY, timelineCardH, '#4C6EF5', 'TIMELINE', (ix, iy) => {
    ctx.font = `800 46px ${FONT_FAMILY}`
    ctx.fillStyle = '#F1F5F9'
    ctx.textBaseline = 'top'
    ctx.fillText(yearsText, ix, iy + 4)
  })

  // Stat Card 3: Top Match Reason
  const reasonCardY = timelineCardY + timelineCardH + cardGap
  const reasonCardH = 264
  drawStatCard(reasonCardY, reasonCardH, '#34D399', 'TOP MATCH REASON', (ix, iy, iw) => {
    ctx.font = `600 34px ${FONT_FAMILY}`
    ctx.fillStyle = '#E2E8F0'
    ctx.textBaseline = 'top'
    const reasonLines = wrapTextLines(ctx, topReason, iw, 3)
    reasonLines.forEach((line, idx) => {
      ctx.fillText(line, ix, iy + idx * 46)
    })
  })

  // 6. Bottom Viral CTA
  const ctaX = 84
  const ctaW = CANVAS_WIDTH - 168
  const ctaH = 212
  const ctaY = 1624

  ctx.save()
  drawRoundedRect(ctx, ctaX, ctaY, ctaW, ctaH, 32)
  const ctaBg = ctx.createLinearGradient(ctaX, ctaY, ctaX + ctaW, ctaY + ctaH)
  ctaBg.addColorStop(0, 'rgba(76, 110, 245, 0.22)')
  ctaBg.addColorStop(1, 'rgba(255, 158, 100, 0.16)')
  ctx.fillStyle = ctaBg
  ctx.fill()
  ctx.strokeStyle = 'rgba(116, 143, 252, 0.40)'
  ctx.lineWidth = 2
  ctx.stroke()

  ctx.font = `700 32px ${FONT_FAMILY}`
  ctx.fillStyle = '#F1F5F9'
  ctx.textAlign = 'center'
  ctx.textBaseline = 'top'
  ctx.fillText("What's your 12th-ke-baad career?", CANVAS_WIDTH / 2, ctaY + 38)

  const ctaPillText = 'Take the 60s test → 12kebaad.in/quiz'
  ctx.font = `800 30px ${FONT_FAMILY}`
  const ctaPillW = ctx.measureText(ctaPillText).width + 72
  const ctaPillH = 66
  const ctaPillX = (CANVAS_WIDTH - ctaPillW) / 2
  const ctaPillY = ctaY + 104

  drawRoundedRect(ctx, ctaPillX, ctaPillY, ctaPillW, ctaPillH, 33)
  ctx.fillStyle = '#FF9E64'
  ctx.fill()

  ctx.fillStyle = '#0B0F19'
  ctx.textBaseline = 'middle'
  ctx.fillText(ctaPillText, CANVAS_WIDTH / 2, ctaPillY + ctaPillH / 2 + 1)
  ctx.restore()

  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob((b) => resolve(b), 'image/png', 1.0)
  )

  if (!blob) {
    throw new Error('Failed to generate share image PNG.')
  }

  return new File([blob], '12kebaad-career-match.png', { type: 'image/png' })
}
