(() => {
  const origin = 'https://hzwer.github.io'
  if (location.origin !== origin || navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return
  const endpoint = 'https://events.vercount.one/api/v2/log'
  const visit = document.querySelector('[data-visit]')

  async function count(element, url, record) {
    if (url.origin !== origin || !/^\/[a-z0-9-]+\.html$/.test(url.pathname)) return
    const address = origin + url.pathname
    const request = record ? endpoint : `${endpoint}?url=${encodeURIComponent(address)}`
    const options = { credentials: 'omit', referrerPolicy: 'no-referrer', cache: 'no-store' }
    if (record) {
      options.method = 'POST'
      options.headers = { 'Content-Type': 'application/json' }
      options.body = JSON.stringify({ url: address, isNewUv: false })
      options.keepalive = true
    }
    try {
      const response = await fetch(request, options)
      if (!response.ok) return
      const result = await response.json()
      const views = result.data?.page_pv
      if (result.status !== 'success' || !Number.isSafeInteger(views) || views < 0) return
      const label = document.documentElement.lang.startsWith('zh')
        ? `${views.toLocaleString('zh-CN')} 次阅读`
        : `${views.toLocaleString('en-US')} ${views === 1 ? 'view' : 'views'}`
      element.textContent = `${record ? ' · ' : ''}${label}`
      element.hidden = false
    } catch {
      return
    }
  }

  if (visit) {
    const record = () => {
      if (document.visibilityState !== 'visible') return
      document.removeEventListener('visibilitychange', record)
      count(visit, new URL(document.querySelector('link[rel="canonical"]').href), true)
    }
    document.addEventListener('visibilitychange', record)
    record()
  } else if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        observer.unobserve(entry.target)
        const element = entry.target.querySelector('[data-count]')
        count(element, new URL(element.dataset.count, origin), false)
      }
    }, { rootMargin: '120px' })
    document.querySelectorAll('[data-count]').forEach(element => observer.observe(element.parentElement))
  }
})()
