;(() => {
  const primary = 'https://hzwer.com'
  const legacy = 'https://hzwer.github.io'
  if (![primary, legacy, 'https://www.hzwer.com'].includes(location.origin)) return
  if (navigator.doNotTrack === '1' || navigator.globalPrivacyControl) return
  const endpoint = 'https://events.vercount.one/api/v2/log'
  const pending = new Map()
  function render(element, path, views, record) {
    const base = Number(element.dataset.legacyPv || 0)
    if (!Number.isSafeInteger(base + views) || base < 0) return
    let label
    if (element.hasAttribute('data-legacy-pv')) {
      label = `${(base + views).toLocaleString('zh-CN')} 次浏览`
      element.title = `旧站 ${base.toLocaleString('zh-CN')} 次 · 新站 ${views.toLocaleString('zh-CN')} 次`
    } else if (path.startsWith('/zh/read/')) {
      label = `${views.toLocaleString('zh-CN')} 次阅读`
    } else {
      label = `${views.toLocaleString('en-US')} ${views === 1 ? 'view' : 'views'}`
    }
    element.textContent = (record ? ' · ' : '') + label
    element.hidden = false
  }
  async function count(element, path, record) {
    if (!/^\/(?:zh\/read\/\d+|(?:oi\/)?[a-z0-9-]+)\.html$/.test(path)) return
    const address = (path.startsWith('/zh/read/') ? primary : legacy) + path
    const key = 'hzwer.views:' + path
    if (!record) {
      try {
        const saved = JSON.parse(sessionStorage.getItem(key))
        if (saved && Date.now()-saved.time < 300000 && Number.isSafeInteger(saved.views) && saved.views >= 0) {
          render(element,path,saved.views,false)
          return
        }
      } catch {}
    }
    const request = record ? endpoint : `${endpoint}?url=${encodeURIComponent(address)}`
    const options = {credentials:'omit', referrerPolicy:'no-referrer', cache:'no-store'}
    if (record) Object.assign(options, {
      method:'POST', headers:{'Content-Type':'application/json'},
      body:JSON.stringify({url:address,isNewUv:false}), keepalive:true
    })
    try {
      const response = await fetch(request, options)
      if (!response.ok) return
      const result = await response.json()
      const views = result.data?.page_pv
      if (result.status !== 'success' || !Number.isSafeInteger(views) || views < 0) return
      try { sessionStorage.setItem(key,JSON.stringify({time:Date.now(),views})) } catch {}
      if (element.isConnected) render(element, path, views, record)
      if (record) {
        for (const badge of document.querySelectorAll('[data-count]')) {
          if (new URL(badge.dataset.count,primary).pathname === path) render(badge,path,views,false)
        }
      }
    } catch {
      return
    }
  }
  function record(element, path) {
    if (document.visibilityState !== 'visible') pending.set(element,path)
    else count(element,path,true)
  }
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState !== 'visible') return
    for (const [element,path] of pending) {
      if (element.isConnected && !element.closest('dialog:not([open])')) count(element,path,true)
    }
    pending.clear()
  })
  document.addEventListener('article-open', event => record(event.target,event.detail))
  let visit = document.querySelector('[data-visit]')
  const meta = document.querySelector('#reader.standalone #read-meta')
  if (!visit && meta) {
    visit = document.createElement('span')
    visit.hidden = true
    meta.append(visit)
  }
  if (visit) record(visit,location.pathname)
  if ('IntersectionObserver' in window) {
    const observer = new IntersectionObserver(entries => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue
        observer.unobserve(entry.target)
        let element = entry.target.querySelector('[data-count]')
        if (!element) {
          const post = entry.target.parentElement.querySelector('a.post[href^="/zh/read/"]')
          const topic = entry.target.querySelector('.topic')
          if (!post || !topic) continue
          element = document.createElement('span')
          element.dataset.count = post.pathname
          element.hidden = true
          topic.after(element)
        }
        if (element.hidden || element.hasAttribute('data-legacy-pv')) {
          count(element,new URL(element.dataset.count,primary).pathname,false)
        }
      }
    }, {rootMargin:'120px'})
    document.querySelectorAll('#writing article .meta').forEach(meta => observer.observe(meta))
    document.querySelectorAll('[data-count]').forEach(element => observer.observe(element.parentElement))
  }
})()
