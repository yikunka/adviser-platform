'use client'

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties } from 'react'
import { Link } from '@/i18n/navigation'

const DURATION_MS = 7400
const RAIN_LOOP_S = 3.6
const RAIN_CROSSFADE_S = 0.75
const TILT_CLIP_S = 5.04
const TILT_WINDOW_S = 1.6
const TILT_BASE_RATE = TILT_CLIP_S / TILT_WINDOW_S

const ASSETS = {
  doors:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261117_063048_97fd9a70-adbe-46bd-bfce-ec1004f6c7d8.png&w=2000&q=85',
  aerial:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261117_063055_ee1debcd-d200-484f-b94f-fad6dcffd4eb.png&w=2000&q=85',
  back:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261117_063251_24fbd7cc-00df-49ec-8fbf-d8a0349b1e98.png&w=2000&q=85',
  mid:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261117_063252_b9f2fecf-9be0-485f-842f-3aa6bbc251f2.png&w=2000&q=85',
  front:
    'https://images.higgs.ai/?default=1&output=webp&url=https%3A%2F%2Fd8j0ntlcm91z4.cloudfront.net%2Fuser_38xzZboKViGWJOttwIXH07lWA1P%2Fhf_20261117_063151_7804d758-a2eb-4499-9b56-8f493edbb206.png&w=2000&q=85',
  tilt:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261117_063355_a600befc-45d6-4a32-9db6-9d6565a89609.mp4',
  rain:
    'https://d8j0ntlcm91z4.cloudfront.net/user_38xzZboKViGWJOttwIXH07lWA1P/hf_20261117_063703_04e54df7-2236-4dff-b95b-a9a34c1f78ec.mp4',
} as const

const LETTERS = ['S', 'u', 'm', 'm', 'i', 't'] as const

const NAV_LINKS = [
  { href: '/', label: 'Home', active: true },
  { href: '/services', label: 'Services', active: false },
  { href: '/about', label: 'About', active: false },
  { href: '/contact', label: 'Contact', active: false },
] as const

function prefersReducedMotion() {
  if (typeof window === 'undefined') return false
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches
}

function loadImage(src: string) {
  return new Promise<void>((resolve, reject) => {
    const img = new Image()
    img.onload = () => resolve()
    img.onerror = () => reject(new Error(`Failed to load ${src}`))
    img.src = src
  })
}

function waitCanPlayThrough(video: HTMLVideoElement) {
  return new Promise<void>(resolve => {
    if (video.readyState >= 4) {
      resolve()
      return
    }
    const onReady = () => {
      video.removeEventListener('canplaythrough', onReady)
      resolve()
    }
    video.addEventListener('canplaythrough', onReady)
  })
}

export default function TcspSummitHero() {
  const heroRef = useRef<HTMLElement>(null)
  const stageRef = useRef<HTMLDivElement>(null)
  const headlineRef = useRef<HTMLDivElement>(null)
  const wordRef = useRef<HTMLHeadingElement>(null)
  const kickerRef = useRef<HTMLParagraphElement>(null)
  const navRef = useRef<HTMLElement>(null)
  const leftDoorRef = useRef<HTMLDivElement>(null)
  const rightDoorRef = useRef<HTMLDivElement>(null)
  const openingRef = useRef<HTMLDivElement>(null)
  const tiltRef = useRef<HTMLVideoElement>(null)
  const backLayerRef = useRef<HTMLDivElement>(null)
  const midLayerRef = useRef<HTMLDivElement>(null)
  const frontLayerRef = useRef<HTMLDivElement>(null)
  const shadeRef = useRef<HTMLDivElement>(null)
  const rainARef = useRef<HTMLVideoElement>(null)
  const rainBRef = useRef<HTMLVideoElement>(null)
  const letterRefs = useRef<(HTMLSpanElement | null)[]>([])

  const [introClass, setIntroClass] = useState(true)
  const [u, setU] = useState(1)
  const [layout, setLayout] = useState({
    stageW: 1600,
    stageH: 900,
    wordSize: 290,
    baselinePct: 43,
    shortLandscape: false,
    narrow: false,
  })

  const measure = useCallback(() => {
    const vw = window.innerWidth
    const vh = window.innerHeight
    const nextU = Math.min(vw / 1440, vh / 900)
    const stageW = Math.max(vw, (vh * 16) / 9)
    const stageH = (stageW * 9) / 16
    const portrait = vh > vw * 1.2
    const baselinePct = portrait ? 36.2 : 43
    const shortLandscape = vh <= 500 && vw > vh
    const narrow = vw < 820

    let wordSize = 290
    if (wordRef.current) {
      const probe = wordRef.current
      const prev = probe.style.fontSize
      probe.style.fontSize = '100px'
      const widthAt100 = probe.getBoundingClientRect().width || 420
      probe.style.fontSize = prev
      const widthPerEm = widthAt100 / 100
      const navBottom = narrow
        ? shortLandscape
          ? 12 + 34 + vh * 0.035
          : 16 + 48 + 40 + 12 + vh * 0.035
        : 52 * nextU + 48 * nextU + vh * 0.035
      const gapToBaseline = (baselinePct / 100) * stageH - navBottom
      const fromStage = stageW * 0.625
      const fromViewport = vw * 0.92
      const fromGap = gapToBaseline / 0.88
      const targetWidth = Math.min(fromStage, fromViewport, fromGap)
      wordSize = Math.max(72, targetWidth / widthPerEm)
    }

    setU(nextU)
    setLayout({
      stageW,
      stageH,
      wordSize,
      baselinePct,
      shortLandscape,
      narrow,
    })
  }, [])

  useLayoutEffect(() => {
    measure()
    window.addEventListener('resize', measure)
    return () => window.removeEventListener('resize', measure)
  }, [measure])

  useEffect(() => {
    if (prefersReducedMotion()) {
      setIntroClass(false)
      return
    }

    let cancelled = false
    let raf = 0
    let rainActive: 'a' | 'b' = 'a'
    let rainStarted = false
    const animations: Animation[] = []
    const rainTimers: number[] = []

    const tiltEl = tiltRef.current
    const rainAEl = rainARef.current
    const rainBEl = rainBRef.current
    if (!tiltEl || !rainAEl || !rainBEl) return
    const tilt: HTMLVideoElement = tiltEl
    const rainA: HTMLVideoElement = rainAEl
    const rainB: HTMLVideoElement = rainBEl

    const easeDoorL = 'cubic-bezier(0.1, 0.2, 0.8, 1)'
    const easeDoorR = 'cubic-bezier(0.4, 0.6, 0.9, 1)'
    const easeOpenFade = 'cubic-bezier(0.45, 0, 0.55, 1)'
    const easeLetter = 'cubic-bezier(0.2, 0.65, 0.3, 1)'
    const easeBack = 'cubic-bezier(0.45, 0, 0.35, 1)'
    const easeMidUp = 'cubic-bezier(0.45, 0, 0.3, 1)'
    const easeMidDown = 'cubic-bezier(0.45, 0, 0.55, 1)'
    const easeHeadline = 'cubic-bezier(0.3, 0, 0.4, 1)'
    const easeFrontUp = 'cubic-bezier(0.2, 0.5, 0.2, 1)'
    const easeFrontSettle = 'cubic-bezier(0.45, 0, 0.55, 1)'

    function anim(
      el: Element | null,
      keyframes: Keyframe[],
      offsetTimes: number[],
      easings: string[],
    ) {
      if (!el) return
      const offsets = offsetTimes.map(t => t / DURATION_MS)
      const frames = keyframes.map((kf, i) => ({
        ...kf,
        offset: offsets[i],
        easing: easings[i] ?? 'linear',
      }))
      const a = el.animate(frames, { duration: DURATION_MS, fill: 'both' })
      a.pause()
      animations.push(a)
    }

    // Doors
    anim(
      leftDoorRef.current,
      [{ transform: 'translateX(0)' }, { transform: 'translateX(-101%)' }],
      [0.02 * 1000, 1.13 * 1000],
      [easeDoorL, 'linear'],
    )
    anim(
      rightDoorRef.current,
      [{ transform: 'translateX(0)' }, { transform: 'translateX(101%)' }],
      [0.02 * 1000, 1.24 * 1000],
      [easeDoorR, 'linear'],
    )

    // Tilt opacity
    anim(
      tilt,
      [{ opacity: 0 }, { opacity: 1 }],
      [1.19 * 1000, 1.47 * 1000],
      ['ease-in-out', 'linear'],
    )

    // Opening fade
    anim(
      openingRef.current,
      [{ opacity: 1 }, { opacity: 0 }],
      [2.45 * 1000, 2.95 * 1000],
      [easeOpenFade, 'linear'],
    )

    // Nav
    anim(
      navRef.current,
      [
        { opacity: 0, transform: 'translateY(-6px)' },
        { opacity: 1, transform: 'translateY(0)' },
      ],
      [2.45 * 1000, 2.75 * 1000],
      ['ease-out', 'linear'],
    )

    // Kicker
    anim(
      kickerRef.current,
      [
        { opacity: 0, transform: 'translate(0, 0.5em)' },
        { opacity: 1, transform: 'translate(0, 0)' },
      ],
      [2.45 * 1000, 3.1 * 1000],
      [easeLetter, 'linear'],
    )

    // Letters
    LETTERS.forEach((_, i) => {
      const start = (2.45 + i * 0.054) * 1000
      anim(
        letterRefs.current[i] ?? null,
        [
          { opacity: 0, transform: 'translateY(0.14em)' },
          { opacity: 1, transform: 'translateY(0)' },
        ],
        [start, start + 700],
        [easeLetter, 'linear'],
      )
    })

    // Shade
    anim(
      shadeRef.current,
      [{ opacity: 0 }, { opacity: 1 }],
      [2.9 * 1000, 3.7 * 1000],
      ['ease-in-out', 'linear'],
    )

    // Back layer
    anim(
      backLayerRef.current,
      [{ transform: 'translateY(0)' }, { transform: 'translateY(-1.5%)' }],
      [2.9 * 1000, 4.3 * 1000],
      [easeBack, 'linear'],
    )

    // Mid layer: rise, hold, sink
    anim(
      midLayerRef.current,
      [
        { transform: 'translateY(0)' },
        { transform: 'translateY(-4%)' },
        { transform: 'translateY(-4%)' },
        { transform: 'translateY(0)' },
      ],
      [2.9 * 1000, 4.3 * 1000, 4.6 * 1000, 6.9 * 1000],
      [easeMidUp, 'linear', easeMidDown, 'linear'],
    )

    // Headline rise
    anim(
      headlineRef.current,
      [{ transform: 'translateY(6%)' }, { transform: 'translateY(0)' }],
      [3.0 * 1000, 4.8 * 1000],
      [easeHeadline, 'linear'],
    )

    // Front layer
    anim(
      frontLayerRef.current,
      [
        { transform: 'translateY(66%)' },
        { transform: 'translateY(-2.5%)' },
        { transform: 'translateY(0)' },
      ],
      [3.35 * 1000, 6.0 * 1000, 7.3 * 1000],
      [easeFrontUp, easeFrontSettle, 'linear'],
    )

    function startRain() {
      if (rainStarted || cancelled) return
      rainStarted = true
      rainActive = 'a'
      rainA.currentTime = 0
      void rainA.play().catch(() => {})
      rainA.classList.add('is-on')
      rainB.classList.remove('is-on')
    }

    function onRainTimeUpdate(ev: Event) {
      const video = ev.currentTarget as HTMLVideoElement
      if (video.currentTime < RAIN_LOOP_S - RAIN_CROSSFADE_S) return
      const next = rainActive === 'a' ? rainB : rainA
      const cur = rainActive === 'a' ? rainA : rainB
      if (next.classList.contains('is-on')) return
      next.currentTime = 0
      void next.play().catch(() => {})
      next.classList.add('is-on')
      cur.classList.remove('is-on')
      rainActive = rainActive === 'a' ? 'b' : 'a'
      const pauseId = window.setTimeout(() => {
        cur.pause()
      }, 800)
      rainTimers.push(pauseId)
    }

    rainA.addEventListener('timeupdate', onRainTimeUpdate)
    rainB.addEventListener('timeupdate', onRainTimeUpdate)

    let startTs = 0
    let tiltPlaying = false

    function tick(now: number) {
      if (cancelled) return
      if (!startTs) startTs = now
      const elapsed = Math.min(now - startTs, DURATION_MS)

      for (const a of animations) {
        a.currentTime = elapsed
      }

      // Tilt playback window 1.25 → 2.85
      const tSec = elapsed / 1000
      if (tSec >= 1.25 && tSec <= 2.85) {
        if (!tiltPlaying) {
          tiltPlaying = true
          tilt.currentTime = 0
          tilt.playbackRate = TILT_BASE_RATE
          void tilt.play().catch(() => {})
        }
        const progress = (tSec - 1.25) / TILT_WINDOW_S
        const targetTime = progress * TILT_CLIP_S
        const drift = targetTime - tilt.currentTime
        const nudged = TILT_BASE_RATE * (1 + drift * 0.35)
        tilt.playbackRate = Math.min(TILT_BASE_RATE * 1.2, Math.max(TILT_BASE_RATE * 0.85, nudged))
      } else if (tSec > 2.85 && tiltPlaying) {
        tiltPlaying = false
        tilt.pause()
        try {
          tilt.currentTime = Math.min(tilt.duration || TILT_CLIP_S, TILT_CLIP_S)
        } catch {
          /* ignore seek errors */
        }
      }

      if (tSec >= 2.4) startRain()

      if (elapsed < DURATION_MS) {
        raf = requestAnimationFrame(tick)
      } else {
        setIntroClass(false)
        if (openingRef.current) openingRef.current.style.display = 'none'
        const doors = heroRef.current?.querySelector('.tcsp-summit-doors') as HTMLElement | null
        if (doors) doors.style.display = 'none'
      }
    }

    async function boot() {
      try {
        await Promise.all([
          loadImage(ASSETS.doors),
          loadImage(ASSETS.aerial),
          loadImage(ASSETS.back),
          loadImage(ASSETS.mid),
          loadImage(ASSETS.front),
          waitCanPlayThrough(tilt),
        ])
      } catch {
        /* start anyway */
      }
      if (cancelled) return
      await new Promise(r => setTimeout(r, 120))
      if (cancelled) return
      raf = requestAnimationFrame(tick)
    }

    const failsafe = window.setTimeout(() => {
      if (!startTs && !cancelled) {
        raf = requestAnimationFrame(tick)
      }
    }, 5000)

    void boot()

    return () => {
      cancelled = true
      cancelAnimationFrame(raf)
      window.clearTimeout(failsafe)
      for (const id of rainTimers) window.clearTimeout(id)
      for (const a of animations) a.cancel()
      rainA.removeEventListener('timeupdate', onRainTimeUpdate)
      rainB.removeEventListener('timeupdate', onRainTimeUpdate)
      rainA.pause()
      rainB.pause()
      tilt.pause()
    }
  }, [])

  const wordSize = layout.wordSize
  const kickerSize = wordSize * 0.118
  const baselineTop = `${layout.baselinePct}%`
  // kicker top = baseline - capHeight - 0.02em; cap height ≈ 0.727em of word
  const kickerOffset = wordSize * 0.727 + wordSize * 0.02

  const navStyle = layout.narrow
    ? undefined
    : ({
        ['--u' as string]: `${u}px`,
        top: `${52 * u}px`,
        height: `${48 * u}px`,
        paddingLeft: `${125 * u}px`,
        paddingRight: `${125 * u}px`,
        fontSize: `${15 * u}px`,
      } as CSSProperties)

  return (
    <section
      ref={heroRef}
      className={`tcsp-summit-hero${introClass ? ' is-intro' : ''}${layout.narrow ? ' is-narrow' : ''}${layout.shortLandscape ? ' is-short-landscape' : ''}`}
      aria-label="6AM Advisory — Claim Your Summit"
    >
      {/* Stage */}
      <div
        ref={stageRef}
        className="tcsp-summit-stage"
        style={{ width: layout.stageW, height: layout.stageH }}
      >
        {/* Back layer */}
        <div ref={backLayerRef} className="tcsp-summit-layer tcsp-summit-back">
          <img src={ASSETS.back} alt="" className="tcsp-summit-media" draggable={false} />
          <video
            ref={rainARef}
            className="tcsp-summit-media tcsp-summit-rain"
            src={ASSETS.rain}
            muted
            playsInline
            preload="auto"
            aria-hidden
          />
          <video
            ref={rainBRef}
            className="tcsp-summit-media tcsp-summit-rain"
            src={ASSETS.rain}
            muted
            playsInline
            preload="auto"
            aria-hidden
          />
          <div ref={shadeRef} className="tcsp-summit-shade" aria-hidden />
        </div>

        {/* Headline between back and mid */}
        <div
          ref={headlineRef}
          className="tcsp-summit-headline"
          style={{ top: baselineTop }}
        >
          <div className="tcsp-summit-headline-inner">
            <p
              ref={kickerRef}
              className="tcsp-summit-kicker"
              style={{
                fontSize: kickerSize,
                top: -kickerOffset,
              }}
            >
              Claim Your
            </p>
            <h1
              ref={wordRef}
              className="tcsp-summit-word"
              aria-label="Claim Your Summit"
              style={{ fontSize: wordSize }}
            >
              {LETTERS.map((ch, i) => (
                <span
                  key={`${ch}-${i}`}
                  ref={el => {
                    letterRefs.current[i] = el
                  }}
                  className="tcsp-summit-letter"
                >
                  {ch}
                </span>
              ))}
            </h1>
          </div>
        </div>

        {/* Mid layer */}
        <div ref={midLayerRef} className="tcsp-summit-layer tcsp-summit-mid">
          <img src={ASSETS.mid} alt="" className="tcsp-summit-media" draggable={false} />
        </div>

        {/* Front layer */}
        <div ref={frontLayerRef} className="tcsp-summit-layer tcsp-summit-front">
          <div className="tcsp-summit-glass" aria-hidden />
          <img src={ASSETS.front} alt="" className="tcsp-summit-media" draggable={false} />
        </div>
      </div>

      {/* Opening: aerial + tilt */}
      <div ref={openingRef} className="tcsp-summit-opening" aria-hidden>
        <img src={ASSETS.aerial} alt="" className="tcsp-summit-media" draggable={false} />
        <video
          ref={tiltRef}
          className="tcsp-summit-media tcsp-summit-tilt"
          src={ASSETS.tilt}
          muted
          playsInline
          preload="auto"
        />
      </div>

      {/* Doors */}
      <div className="tcsp-summit-doors" aria-hidden>
        <div
          ref={leftDoorRef}
          className="tcsp-summit-door tcsp-summit-door-left"
          style={{ backgroundImage: `url(${ASSETS.doors})` }}
        />
        <div
          ref={rightDoorRef}
          className="tcsp-summit-door tcsp-summit-door-right"
          style={{ backgroundImage: `url(${ASSETS.doors})` }}
        />
      </div>

      {/* Nav — viewport pinned */}
      <nav ref={navRef} className="tcsp-summit-nav" style={navStyle} aria-label="Primary">
        <Link href="/" className="tcsp-summit-wordmark">
          6AM ADVISORY
        </Link>

        <div className="tcsp-summit-pill">
          {NAV_LINKS.map(link => (
            <Link
              key={link.href}
              href={link.href}
              className={`tcsp-summit-pill-link${link.active ? ' is-active' : ''}`}
            >
              {link.label}
            </Link>
          ))}
        </div>

        <div className="tcsp-summit-nav-right">
          <span className="tcsp-summit-lang" aria-hidden>
            <svg className="tcsp-summit-globe" viewBox="0 0 24 24" fill="none" aria-hidden>
              <circle cx="12" cy="12" r="9" stroke="currentColor" strokeWidth="1.5" />
              <ellipse cx="12" cy="12" rx="4" ry="9" stroke="currentColor" strokeWidth="1.5" />
              <path d="M3 12h18" stroke="currentColor" strokeWidth="1.5" />
            </svg>
            <span>Eng</span>
          </span>
          <Link href="/contact" className="tcsp-summit-enquire">
            Enquire
          </Link>
        </div>
      </nav>
    </section>
  )
}
