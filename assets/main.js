(() => {
  const THEME_KEY = 'goploy-site-theme'
  const LANG_KEY = 'goploy-site-lang'
  const STARS_CACHE_KEY = 'goploy-gh-stars-v1'
  const root = document.documentElement

  // 1. Theme toggle (default: light, persisted in localStorage)
  function applyTheme(theme) {
    if (theme === 'dark') {
      root.setAttribute('data-theme', 'dark')
    } else {
      root.removeAttribute('data-theme')
    }
    document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
      btn.setAttribute('aria-pressed', String(theme === 'dark'))
    })
  }

  const savedTheme = localStorage.getItem(THEME_KEY)
  applyTheme(savedTheme === 'dark' ? 'dark' : 'light')

  document.querySelectorAll('[data-theme-toggle]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const next = root.getAttribute('data-theme') === 'dark' ? 'light' : 'dark'
      localStorage.setItem(THEME_KEY, next)
      applyTheme(next)
    })
  })

  // 2. Remember explicit language selection + gentle Chinese browser hint on EN root
  document.querySelectorAll('[data-lang-choice]').forEach((link) => {
    link.addEventListener('click', () => {
      const choice = link.getAttribute('data-lang-choice')
      if (choice) localStorage.setItem(LANG_KEY, choice)
    })
  })

  const langBanner = document.getElementById('lang-banner')
  if (langBanner) {
    const savedLang = localStorage.getItem(LANG_KEY)
    const browserLang = (navigator.language || '').toLowerCase()
    if (!savedLang && browserLang.startsWith('zh')) {
      langBanner.classList.add('is-visible')
    }
    const dismissBtn = langBanner.querySelector('[data-lang-dismiss]')
    dismissBtn?.addEventListener('click', () => {
      localStorage.setItem(LANG_KEY, 'en')
      langBanner.classList.remove('is-visible')
    })
  }

  // 3. Live GitHub Star count (cached 6h in localStorage, silent fallback)
  function formatStars(count) {
    if (typeof count !== 'number' || Number.isNaN(count)) return ''
    if (count >= 1000) return `${(count / 1000).toFixed(1)}k`
    return String(count)
  }

  function renderStars(count) {
    const label = formatStars(count)
    if (!label) return
    document.querySelectorAll('[data-gh-stars]').forEach((el) => {
      const textEl = el.querySelector('[data-gh-stars-text]')
      if (textEl) textEl.textContent = label
      el.classList.add('is-loaded')
    })
  }

  try {
    const raw = localStorage.getItem(STARS_CACHE_KEY)
    const cached = raw ? JSON.parse(raw) : null
    const fresh = cached && Date.now() - cached.ts < 6 * 3600 * 1000
    if (cached && typeof cached.stars === 'number') {
      renderStars(cached.stars)
    }
    if (!fresh) {
      fetch('https://api.github.com/repos/zhenorzz/goploy', {
        headers: { Accept: 'application/vnd.github+json' },
      })
        .then((res) => (res.ok ? res.json() : null))
        .then((data) => {
          if (data && typeof data.stargazers_count === 'number') {
            renderStars(data.stargazers_count)
            localStorage.setItem(
              STARS_CACHE_KEY,
              JSON.stringify({ stars: data.stargazers_count, ts: Date.now() })
            )
          }
        })
        .catch(() => {})
    }
  } catch {
    // ignore storage/network errors
  }

  // 4. Mobile drawer navigation
  const menuBtn = document.querySelector('[data-mobile-menu-btn]')
  const drawer = document.getElementById('mobile-drawer')
  if (menuBtn && drawer) {
    const closeDrawer = () => {
      drawer.classList.remove('is-open')
      menuBtn.setAttribute('aria-expanded', 'false')
    }
    menuBtn.addEventListener('click', () => {
      const open = drawer.classList.toggle('is-open')
      menuBtn.setAttribute('aria-expanded', String(open))
    })
    drawer.querySelectorAll('a').forEach((link) => {
      link.addEventListener('click', closeDrawer)
    })
    window.addEventListener('resize', () => {
      if (window.innerWidth > 920) closeDrawer()
    })
  }

  // 5. Product showcase tabs
  const showcaseTabs = document.querySelectorAll('[data-showcase-tab]')
  const showcasePanels = document.querySelectorAll('[data-showcase-panel]')
  const urlBar = document.querySelector('[data-browser-url]')
  const demoLink = document.querySelector('[data-browser-demo-link]')

  showcaseTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-showcase-tab')
      const hashPath = tab.getAttribute('data-demo-hash') || '#/deploy/index'
      showcaseTabs.forEach((t) => {
        const active = t === tab
        t.classList.toggle('is-active', active)
        t.setAttribute('aria-selected', String(active))
      })
      showcasePanels.forEach((panel) => {
        panel.classList.toggle(
          'is-active',
          panel.getAttribute('data-showcase-panel') === target
        )
      })
      if (urlBar) urlBar.textContent = `demo.goploy.cn/${hashPath}`
      if (demoLink)
        demoLink.setAttribute('href', `https://demo.goploy.cn/${hashPath}`)
    })
  })

  // 6. Quick Start code tabs + copy button
  const codeTabs = document.querySelectorAll('[data-code-tab]')
  const codePanels = document.querySelectorAll('[data-code-panel]')
  const codeFilename = document.querySelector('[data-code-filename]')
  const copyBtn = document.querySelector('[data-copy-btn]')
  const copyLabel = copyBtn?.querySelector('[data-copy-label]')
  let copyTimer = null

  codeTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.getAttribute('data-code-tab')
      const filename = tab.getAttribute('data-filename') || ''
      codeTabs.forEach((t) => {
        const active = t === tab
        t.classList.toggle('is-active', active)
        t.setAttribute('aria-selected', String(active))
      })
      codePanels.forEach((panel) => {
        panel.classList.toggle(
          'is-active',
          panel.getAttribute('data-code-panel') === target
        )
      })
      if (codeFilename) codeFilename.textContent = filename
    })
  })

  if (copyBtn) {
    const defaultText = copyLabel ? copyLabel.textContent : 'Copy'
    const copiedText = copyBtn.getAttribute('data-copied-text') || 'Copied'
    copyBtn.addEventListener('click', async () => {
      const activeCode = document.querySelector(
        '[data-code-panel].is-active code'
      )
      if (!activeCode) return
      const text = activeCode.textContent || ''
      try {
        await navigator.clipboard.writeText(text)
      } catch {
        const area = document.createElement('textarea')
        area.value = text
        area.style.position = 'fixed'
        area.style.opacity = '0'
        document.body.appendChild(area)
        area.select()
        document.execCommand('copy')
        area.remove()
      }
      copyBtn.classList.add('is-copied')
      if (copyLabel) copyLabel.textContent = copiedText
      window.clearTimeout(copyTimer)
      copyTimer = window.setTimeout(() => {
        copyBtn.classList.remove('is-copied')
        if (copyLabel) copyLabel.textContent = defaultText
      }, 1800)
    })
  }

  // 7. Screenshot lightbox
  const lightbox = document.getElementById('lightbox')
  const lightboxImg = document.getElementById('lightbox-img')
  const lightboxClose = document.getElementById('lightbox-close')

  function closeLightbox() {
    if (!lightbox) return
    lightbox.classList.remove('is-open')
    document.body.style.overflow = ''
  }

  document.querySelectorAll('[data-lightbox-src]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      if (!lightbox || !lightboxImg) return
      const src = trigger.getAttribute('data-lightbox-src')
      const alt = trigger.getAttribute('data-lightbox-alt') || ''
      if (!src) return
      lightboxImg.setAttribute('src', src)
      lightboxImg.setAttribute('alt', alt)
      lightbox.classList.add('is-open')
      document.body.style.overflow = 'hidden'
      lightboxClose?.focus()
    })
  })

  lightboxClose?.addEventListener('click', closeLightbox)
  lightbox?.addEventListener('click', (e) => {
    if (e.target === lightbox) closeLightbox()
  })
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && lightbox?.classList.contains('is-open')) {
      closeLightbox()
    }
  })

  // 8. Subtle Scroll Reveal (respects prefers-reduced-motion)
  const revealItems = document.querySelectorAll('[data-reveal]')
  const reducedMotion = window.matchMedia(
    '(prefers-reduced-motion: reduce)'
  ).matches
  if (revealItems.length > 0 && !reducedMotion && 'IntersectionObserver' in window) {
    root.classList.add('js-ready')
    const observer = new IntersectionObserver(
      (entries) => {
        entries.forEach((entry) => {
          if (entry.isIntersecting) {
            entry.target.classList.add('is-revealed')
            observer.unobserve(entry.target)
          }
        })
      },
      { threshold: 0.08, rootMargin: '0px 0px -24px 0px' }
    )
    revealItems.forEach((el) => observer.observe(el))
  }
})()
