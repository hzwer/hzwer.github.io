(() => {
  const host = document.getElementById('monthly-writing')
  if (!host) return
  const counts = {"2013": [[0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 123], [0, 80]], "2014": [[0, 71], [0, 53], [0, 119], [0, 99], [0, 109], [0, 51], [0, 91], [0, 61], [0, 80], [0, 95], [0, 71], [0, 113]], "2015": [[0, 50], [0, 29], [0, 21], [0, 66], [0, 29], [0, 26], [1, 18], [0, 1], [0, 1], [0, 3], [0, 3], [0, 5]], "2016": [[0, 3], [1, 1], [0, 4], [0, 0], [0, 6], [0, 18], [0, 5], [1, 2], [0, 2], [0, 3], [0, 5], [0, 1]], "2017": [[1, 0], [0, 5], [0, 5], [1, 3], [1, 1], [0, 2], [0, 1], [0, 2], [0, 0], [0, 1], [1, 0], [1, 1]], "2018": [[3, 0], [0, 2], [2, 1], [2, 1], [1, 0], [0, 0], [1, 0], [2, 0], [0, 0], [0, 0], [0, 1], [0, 0]], "2019": [[0, 0], [0, 0], [0, 0], [2, 2], [0, 0], [0, 0], [0, 0], [1, 0], [1, 3], [3, 8], [0, 2], [0, 9]], "2020": [[5, 1], [7, 1], [0, 0], [0, 0], [0, 0], [1, 0], [1, 0], [0, 0], [0, 0], [1, 0], [0, 0], [0, 0]], "2021": [[0, 0], [0, 0], [0, 0], [1, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [1, 0]], "2022": [[1, 0], [2, 0], [3, 0], [1, 0], [0, 0], [1, 0], [1, 0], [1, 0], [0, 0], [0, 0], [1, 0], [1, 0]], "2023": [[0, 0], [0, 0], [2, 0], [0, 0], [1, 0], [0, 0], [0, 0], [0, 0], [0, 0], [1, 0], [1, 0], [1, 0]], "2024": [[0, 0], [0, 0], [2, 0], [8, 0], [11, 0], [1, 0], [3, 0], [2, 0], [1, 0], [3, 0], [15, 0], [10, 0]], "2025": [[3, 0], [5, 0], [2, 0], [2, 0], [2, 0], [20, 0], [4, 0], [9, 0], [1, 0], [0, 0], [0, 0], [3, 0]], "2026": [[2, 0], [2, 0], [6, 0], [1, 0], [6, 0], [1, 0], [0, 0], [0, 0], [2, 0], [6, 0], [5, 0], [5, 0]]}
  const chinese = document.documentElement.lang.startsWith('zh')
  const root = host.attachShadow({mode: 'open'})
  const levels = [0, 1, 3, 6, 12, 30, 75]
  const colors = ['#ebeff2','#c6eed1','#8add9e','#4ac573','#28a655','#14773e','#084c2a']
  const yearList = Object.keys(counts)
  const split = Math.ceil(yearList.length / 2)
  root.innerHTML = `
    <style>
      :host{display:block;margin:0 0 34px;color:#526075;font:13px/1.5 system-ui,sans-serif;font-variant-numeric:tabular-nums}
      header,.scale,.summary{display:flex;align-items:center;gap:6px}
      header{justify-content:space-between;border-top:1px solid #dce2eb;padding:17px 0 10px}
      h2{margin:0;font:600 17px/1.4 system-ui,sans-serif;color:#172238}
      .charts{display:grid;grid-template-columns:1fr 1fr;gap:4%}
      .years{display:grid;grid-template-columns:38px repeat(12,minmax(0,1fr));gap:4px;align-content:start;align-items:center;text-align:center;font-size:12px}
      .year{text-align:left}
      button,i{display:block;background:var(--fill);border-radius:3px;box-shadow:inset 0 0 0 1px #17223809}
      i{width:12px;height:12px}
      button{border:none;padding:0;height:18px;cursor:pointer}
      button:is(:hover,:focus-visible,[aria-pressed=true]){outline:2px solid #284fc0;outline-offset:1px}
      .summary{margin-top:10px;min-height:20px}
      @media(max-width:760px){
        .charts{grid-template-columns:1fr;gap:12px}
        .years{grid-template-columns:34px repeat(12,minmax(0,1fr));gap:3px}
        button{height:22px}
        .scale{gap:4px}
        i{width:10px;height:10px}
        :host{font-size:12px;margin-bottom:24px}
      }
    </style>
    <header><h2>${chinese ? '历年写作热力图' : 'Writing by month'}</h2>
    <div class="scale">${chinese ? '少' : 'Less'}${colors.map((color,index) =>
      `<i style="--fill:${color}" title="${levels[index]}${index ? '+' : ''}"></i>`).join('')}${chinese ? '多' : 'More'}</div></header>
    <div class="charts"></div><div class="summary" aria-live="polite"></div>`
  const summary = root.querySelector('.summary')
  const names = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  const initial = chinese ? '按收录日期统计博客与 OI 作品集，英文译文不重复计入。' :
    'Blog and OI entries by date, excluding translations.'
  let selected
  summary.textContent = initial
  for (const years of [yearList.slice(0,split), yearList.slice(split)]) {
    const grid = document.createElement('div')
    grid.className = 'years'
    grid.innerHTML = '<span></span>' + names.map((name,index) =>
      `<span>${chinese ? index + 1 + '月' : name}</span>`).join('')
    root.querySelector('.charts').append(grid)
    for (const year of years) {
      const label = document.createElement('span')
      label.className = 'year'
      label.textContent = year
      grid.append(label)
      counts[year].forEach(([blog,oi],month) => {
        const total = blog + oi
        const cell = document.createElement('button')
        const detail = chinese ? `${year} 年 ${month+1} 月 · ${total} 篇（博客 ${blog}，OI ${oi}）` :
          `${names[month]} ${year} · ${total} ${total === 1 ? 'entry' : 'entries'} (Blog: ${blog}, OI: ${oi})`
        cell.type = 'button'
        cell.style.setProperty('--fill',colors[levels.filter(min => total >= min).length-1])
        cell.setAttribute('aria-label', detail)
        cell.setAttribute('aria-pressed','false')
        cell.onfocus = cell.onmouseenter = () => { summary.textContent = detail }
        cell.onblur = cell.onmouseleave = () => {
          summary.textContent = selected?.getAttribute('aria-label') || initial
        }
        cell.onclick = () => {
          selected?.setAttribute('aria-pressed','false')
          selected = selected === cell ? null : cell
          selected?.setAttribute('aria-pressed','true')
          summary.textContent = selected ? detail : initial
        }
        grid.append(cell)
      })
    }
  }
})()
