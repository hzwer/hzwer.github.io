(() => {
  const host = document.getElementById('monthly-writing')
  if (!host) return
  const counts = {"2023": [0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 1, 1], "2024": [0, 0, 2, 8, 11, 1, 3, 2, 1, 3, 15, 10], "2025": [3, 5, 2, 2, 2, 20, 4, 9, 1, 0, 0, 3], "2026": [2, 2, 6, 1, 6, 1, 0, 0, 2, 6, 5, 5], "2027": [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]}
  const chinese = document.documentElement.lang.startsWith('zh')
  const root = host.attachShadow({mode: 'open'})
  const levels = [0, 1, 2, 4, 6, 10, 15]
  const colors = ['#ebeff2','#c6eed1','#8add9e','#4ac573','#28a655','#14773e','#084c2a']
  const months = [6,7,8,9,10,11,0,1,2,3,4,5]
  root.innerHTML = `
    <style>
      :host{display:block;margin:0 0 34px;color:#526075;font:13px/1.5 system-ui,sans-serif;font-variant-numeric:tabular-nums}
      header,.scale,.summary{display:flex;align-items:center;gap:6px}
      header{justify-content:space-between;border-top:1px solid #dce2eb;padding:17px 0 10px}
      h2{margin:0;font:600 17px/1.4 system-ui,sans-serif;color:#172238}
      .years{display:grid;grid-template-columns:62px repeat(12,minmax(0,1fr));gap:4px;align-items:center;text-align:center;font-size:12px}
      .year{text-align:left}
      button,i{display:block;background:var(--fill);border-radius:3px;box-shadow:inset 0 0 0 1px #17223809}
      i{width:12px;height:12px}
      button{border:none;padding:0;height:24px;cursor:pointer}
      button:is(:hover,:focus-visible,[aria-pressed=true]){outline:2px solid #284fc0;outline-offset:1px}
      .summary{height:20px;margin-top:6px}
      @media(max-width:760px){
        .years{grid-template-columns:46px repeat(12,minmax(0,1fr));gap:3px;font-size:11px}
        button{height:22px}
        .scale{gap:4px}
        i{width:10px;height:10px}
        :host{font-size:12px;margin-bottom:24px}
      }
    </style>
    <header><h2>${chinese ? '历年写作热力图' : 'All posts by month'}</h2>
    <div class="scale">${chinese ? '少' : 'Less'}${colors.map((color,index) =>
      `<i style="--fill:${color}" title="${levels[index]}${index ? '+' : ''}"></i>`).join('')}${chinese ? '多' : 'More'}</div></header>
    <div class="years"></div><div class="summary" aria-live="polite"></div>`
  const summary = root.querySelector('.summary')
  const names = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  let selected
  const grid = root.querySelector('.years')
  grid.innerHTML = '<span></span>' + months.map(month =>
    `<span>${chinese ? month+1 : names[month]}</span>`).join('')
  for (let start = 2023; start <= 2026; start++) {
      const label = document.createElement('span')
      label.className = 'year'
      label.textContent = `${start}–${String(start+1).slice(-2)}`
      grid.append(label)
      for (const month of months) {
        const year = month >= 6 ? start : start+1
        const total = counts[year]?.[month] ?? 0
        const cell = document.createElement('button')
        const detail = chinese ? `${year} 年 ${month+1} 月 · ${total} 篇` :
          `${names[month]} ${year} · ${total} ${total === 1 ? 'entry' : 'entries'}`
        cell.type = 'button'
        cell.style.setProperty('--fill',colors[levels.filter(min => total >= min).length-1])
        cell.setAttribute('aria-label', detail)
        cell.setAttribute('aria-pressed','false')
        cell.onfocus = cell.onmouseenter = () => { summary.textContent = detail }
        cell.onblur = cell.onmouseleave = () => {
          summary.textContent = selected?.getAttribute('aria-label') || ''
        }
        cell.onclick = () => {
          selected?.setAttribute('aria-pressed','false')
          selected = selected === cell ? null : cell
          selected?.setAttribute('aria-pressed','true')
          summary.textContent = selected ? detail : ''
        }
        grid.append(cell)
      }
  }
})()
