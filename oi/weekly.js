;(()=>{
  const get=id=>document.getElementById(id)
  const calendar=get('calendar'),search=get('log-search')
  const buttons=[...calendar.querySelectorAll('[data-month]')]
  const months=buttons.map(button=>button.dataset.month)
  const weeks=[...document.querySelectorAll('.week')].map(node=>({
    node,month:node.dataset.period,title:node.querySelector('h2'),lines:[...node.querySelectorAll('p')]
  }))
  const wide=matchMedia('(min-width:851px)')
  const stamp=month=>month.slice(0,4)+' 年 '+Number(month.slice(5))+' 月'
  const norm=text=>text.normalize('NFKC').toLowerCase().replace(/\s+/g,'')
  let current=0,all=false
  function resize(){calendar.open=wide.matches}
  function track(){
    const links=[...get('week-links').children]
    let active=links[0]
    for(const link of links){
      if(get(link.hash.slice(1)).getBoundingClientRect().top>90) break
      active=link
    }
    for(const link of links) link.toggleAttribute('aria-current',link===active)
  }
  function draw(){
    const term=norm(search.value)
    const month=months[current]
    const links=[]
    let hits=0
    for(const week of weeks){
      const full=term && norm(week.title.textContent).includes(term)
      let count=0
      for(const line of week.lines){
        line.hidden=!!term && !full && !norm(line.textContent).includes(term)
        if(!line.hidden) count++
      }
      week.node.hidden=term?!count:!all&&week.month!==month
      if(week.node.hidden) continue
      hits+=count
      const link=week.title.firstElementChild.cloneNode(true)
      if(all||term) link.prepend(week.month.slice(0,4)+' · ')
      links.push(link)
    }
    get('week-links').replaceChildren(...links)
    for(const button of buttons) button.setAttribute('aria-pressed',String(!term&&!all&&button.dataset.month===month))
    get('period').textContent=term?`${links.length} 周 · ${hits} 条匹配`:all?'全部记录':stamp(month)
    calendar.querySelector('summary').textContent=wide.matches?'年月目录':'目录 · '+get('period').textContent
    get('view-all').textContent=term?'清除搜索':all?'按月阅读':'展开全文'
    for(const id of ['older','continue-old','newer','continue-new']){
      const older=id==='older'||id==='continue-old'
      get(id).hidden=!!term||all
      get(id).disabled=!months[current+(older?1:-1)]
    }
    track()
  }
  function go(index,expanded=false){
    if(!months[index]) return
    search.value=''
    all=expanded
    current=index
    if(!wide.matches) calendar.open=false
    const url=new URL(location.href)
    url.hash=all?'all':'month-'+months[index]
    history.pushState(null,'',url)
    draw()
    document.querySelector('.log-tools').scrollIntoView()
  }
  function locate(){
    const hash=location.hash.slice(1)
    const month=months.indexOf(hash.replace(/^month-/,''))
    const target=get(hash)
    const week=target?.closest('.week')
    if(week||month!==-1||hash==='all'||!hash){
      if(!wide.matches) calendar.open=false
      if(week && !week.hidden && hash!=='' && (all||search.value)){
        target.scrollIntoView()
        return
      }
      search.value=''
      all=hash==='all'
      current=week?months.indexOf(week.dataset.period):Math.max(0,month)
      draw()
      if(week) target.scrollIntoView()
      else if(hash) document.querySelector('.log-tools').scrollIntoView()
    }
  }
  for(const node of document.querySelectorAll('.log-tools,.month-tools,#calendar')) node.hidden=false
  buttons.forEach((button,index)=>button.onclick=()=>go(index))
  get('older').onclick=get('continue-old').onclick=()=>go(current+1)
  get('newer').onclick=get('continue-new').onclick=()=>go(current-1)
  get('view-all').onclick=()=>go(current,!search.value&&!all)
  search.oninput=()=>{if(!wide.matches)calendar.open=false;draw()}
  calendar.addEventListener('click',event=>{if(event.target.closest('a')&&!wide.matches) calendar.open=false})
  wide.addEventListener('change',()=>{resize();draw()})
  window.addEventListener('hashchange',locate)
  window.addEventListener('scroll',track,{passive:true})
  resize()
  draw()
  locate()
})()
