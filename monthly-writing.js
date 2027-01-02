(() => {
  const host = document.getElementById('monthly-writing')
  if (!host) return
  const counts = {"2014": [[0, 72], [0, 53], [0, 120], [0, 99], [0, 110], [0, 51], [0, 91], [0, 61], [0, 81], [0, 95], [0, 71], [0, 116]], "2015": [[0, 50], [0, 30], [0, 23], [0, 69], [0, 29], [1, 26], [1, 19], [0, 1], [0, 1], [1, 3], [0, 3], [0, 5]], "2016": [[0, 3], [1, 1], [0, 4], [0, 0], [1, 6], [0, 19], [0, 5], [1, 2], [0, 2], [0, 3], [1, 5], [0, 1]], "2017": [[1, 0], [0, 5], [0, 5], [1, 3], [1, 1], [0, 2], [0, 1], [0, 2], [1, 0], [0, 1], [1, 0], [1, 1]], "2018": [[4, 0], [0, 2], [3, 1], [3, 1], [1, 0], [1, 0], [1, 0], [4, 0], [0, 0], [0, 0], [0, 1], [0, 0]], "2019": [[0, 0], [0, 0], [0, 0], [2, 2], [0, 0], [0, 0], [0, 0], [2, 0], [1, 3], [4, 8], [0, 2], [0, 9]], "2020": [[7, 1], [7, 1], [1, 0], [0, 0], [0, 0], [2, 0], [1, 0], [0, 0], [0, 0], [1, 0], [2, 0], [0, 0]], "2021": [[1, 0], [0, 0], [0, 0], [1, 0], [1, 0], [1, 0], [0, 0], [0, 0], [0, 0], [1, 0], [0, 0], [1, 0]], "2022": [[1, 0], [2, 0], [4, 0], [1, 0], [0, 0], [1, 0], [2, 0], [1, 0], [1, 0], [0, 0], [1, 0], [1, 0]], "2023": [[0, 0], [0, 0], [2, 0], [2, 0], [1, 0], [0, 0], [0, 0], [0, 0], [0, 0], [3, 0], [1, 0], [1, 0]], "2024": [[1, 0], [0, 0], [3, 0], [8, 0], [13, 0], [2, 0], [5, 0], [3, 0], [2, 0], [5, 0], [18, 0], [15, 0]], "2025": [[8, 0], [11, 0], [2, 0], [4, 0], [2, 0], [26, 0], [4, 0], [11, 0], [3, 0], [0, 0], [0, 0], [3, 0]], "2026": [[3, 0], [2, 0], [6, 0], [1, 0], [6, 0], [1, 0], [0, 0], [0, 0], [2, 0], [6, 0], [5, 0], [7, 0]], "2027": [[2, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0], [0, 0]]}
  const chinese = document.documentElement.lang.startsWith('zh')
  const root = host.attachShadow({mode: 'open'})
  const levels = [0, 1, 3, 6, 12, 30, 75]
  const colors = ['#ebeff2','#c6eed1','#8add9e','#4ac573','#28a655','#14773e','#084c2a']
  const ranges = levels.map((min,index) => {
    if(index === levels.length-1) return `${min}+`
    const max = levels[index+1]-1
    return min === max ? String(min) : `${min}–${max}`
  })
  const yearList = Object.keys(counts)
  const split = Math.ceil(yearList.length / 2)
  root.innerHTML = `
    <style>
      :host{display:block;margin:0 0 34px;color:#526075;font:13px/1.5 system-ui,sans-serif;font-variant-numeric:tabular-nums}
      header,.scale,.summary{display:flex;align-items:center;gap:6px}
      header{justify-content:space-between;flex-wrap:wrap;gap:10px;border-top:1px solid #dce2eb;padding:17px 0 12px}
      h2{margin:0;font:600 17px/1.4 system-ui,sans-serif;color:#172238}
      .scale{font-size:12px;gap:10px}
      .bands{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));width:322px;gap:4px;text-align:center;white-space:nowrap}
      .bands span::before{content:"";display:block;background:var(--fill);height:10px;border-radius:3px;margin-bottom:3px;box-shadow:inset 0 0 0 1px #1722380c}
      .bands .active{color:#172238;font-weight:650}
      .bands .active::before{outline:1px solid #284fc0;outline-offset:1px}
      .charts{display:grid;grid-template-columns:1fr 1fr;gap:4%}
      .years{display:grid;grid-template-columns:38px repeat(12,minmax(0,1fr));gap:4px;align-content:start;align-items:center;text-align:center;font-size:12px}
      .year{text-align:left}
      button{display:block;background:var(--fill);border-radius:3px;box-shadow:inset 0 0 0 1px #17223809}
      button{border:none;padding:0;height:18px;cursor:pointer}
      button:is(:hover,:focus-visible,[aria-pressed=true]){outline:2px solid #284fc0;outline-offset:1px}
      .summary{height:20px;margin-top:6px}
      @media(max-width:760px){
        .charts{grid-template-columns:1fr;gap:12px}
        .years{grid-template-columns:34px repeat(12,minmax(0,1fr));gap:3px;font-size:12px}
        button{height:22px}
        :host{font-size:12px;margin-bottom:24px}
      }
      @media(max-width:640px){
        .scale{display:grid;width:100%;gap:5px}
        .bands{width:100%;gap:3px}
      }
      @media(max-width:370px){.bands{font-size:11px}}
    </style>
    <header><h2>${chinese ? '历年写作热力图' : 'All posts by month'}</h2>
    <div class="scale">${chinese ? '每月篇数（博客 + OI）' : 'Posts per month (blog + OI)'}
    <div class="bands">${colors.map((color,index) =>
      `<span style="--fill:${color}">${ranges[index]}</span>`).join('')}</div></div></header>
    <div class="charts"></div><div class="summary" aria-live="polite"></div>`
  const summary = root.querySelector('.summary')
  const bands = root.querySelectorAll('.bands span')
  const names = ['Jan','Feb','Mar','Apr','May','Jun','Jul','Aug','Sep','Oct','Nov','Dec']
  let selected
  function show(cell){
    summary.textContent = cell?.getAttribute('aria-label') || ''
    bands.forEach((band,index) => band.classList.toggle('active',cell?.dataset.level===String(index)))
  }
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
        const level = levels.filter(min => total >= min).length-1
        cell.dataset.level = level
        cell.style.setProperty('--fill',colors[level])
        cell.setAttribute('aria-label', detail)
        cell.setAttribute('aria-pressed','false')
        cell.onfocus = cell.onmouseenter = () => show(cell)
        cell.onblur = cell.onmouseleave = () => show(selected)
        cell.onclick = () => {
          selected?.setAttribute('aria-pressed','false')
          selected = selected === cell ? null : cell
          selected?.setAttribute('aria-pressed','true')
          show(selected)
        }
        grid.append(cell)
      })
    }
  }
})()
