;(()=>{
  const get=id=>document.getElementById(id)
  const reader=get('reader'), paper=get('paper'), body=get('copy-body'), outline=get('outline')
  const modal=reader.tagName==='DIALOG'
  const title=document.title
  const listing=[...document.querySelectorAll('.post[data-read], .meta a[data-read]')]
  const paths=new Set([...document.querySelectorAll('a[data-read]')].map(link=>link.pathname))
  const originPath=location.pathname
  const currentUrl=()=>location.pathname+location.search+location.hash
  let sections=[],active=-1,request
  function toggleOutline(open){
    outline.classList.toggle('visible',open)
    get('toc-toggle').setAttribute('aria-expanded',String(open))
  }
  function track(){
    if(!sections.length) return
    const distance=paper.scrollHeight-paper.clientHeight
    get('reading-progress').style.transform=`scaleX(${distance>0?paper.scrollTop/distance:0})`
    const edge=paper.getBoundingClientRect().top+64
    let index=sections.length-1
    while(index>0 && sections[index].heading.getBoundingClientRect().top>edge) index--
    if(distance>0 && paper.scrollTop>=distance-1) index=sections.length-1
    if(active===index) return
    sections[active]?.button.removeAttribute('aria-current')
    active=index
    const button=sections[index].button
    button.setAttribute('aria-current','location')
    const offset=button.getBoundingClientRect().top-outline.getBoundingClientRect().top
    if(offset<0 || offset+button.offsetHeight>outline.clientHeight) outline.scrollTop+=offset-outline.clientHeight/3
  }
  function setup(){
    const headings=[...body.querySelectorAll('h1,h2,h3,h4')]
    const nested=headings.some(heading=>heading.tagName==='H2')
    outline.replaceChildren()
    get('toc-toggle').hidden=!headings.length
    if(headings.length){
      const label=document.createElement('b')
      label.textContent='目录'
      outline.append(label)
    }
    sections=[get('read-title'),...headings].map((heading,index)=>{
      const button=document.createElement('button')
      button.textContent=index?heading.textContent:'开篇'
      if(nested && heading.matches('h3,h4')) button.className='sub'
      button.onclick=()=>{
        toggleOutline(false)
        paper.scrollTop=index?paper.scrollTop+heading.getBoundingClientRect().top-paper.getBoundingClientRect().top-24:0
        paper.focus({preventScroll:true})
      }
      if(headings.length) outline.append(button)
      return {heading,button}
    })
    toggleOutline(false)
    active=-1
    paper.scrollTop=outline.scrollTop=0
    if(modal) paper.focus({preventScroll:true})
    track()
  }
  function failed(image){
    if(image.tagName!=='IMG' || !body.contains(image)) return
    const link=document.createElement('a')
    link.href=get('read-source').href
    link.target='_blank'
    link.rel='noopener noreferrer'
    link.className='failed-image'
    link.textContent='配图未能加载，查看原文 ↗'
    image.replaceWith(link)
  }
  get('toc-toggle').onclick=()=>toggleOutline(!outline.classList.contains('visible'))
  paper.addEventListener('click',()=>toggleOutline(false))
  paper.onscroll=track
  body.addEventListener('load',track,true)
  body.addEventListener('error',event=>failed(event.target),true)
  for(const image of body.querySelectorAll('img')) if(image.complete && !image.naturalWidth) failed(image)
  if(!modal){
    setup()
    return
  }
  if(!reader.showModal) return
  function render(doc,path){
    const legacy=path==='/7492.html'
    const content=doc.querySelector(legacy?'article':'#copy-body')
    if(!content) throw new Error('Missing article')
    get('read-title').textContent=doc.querySelector(legacy?'article h1':'#read-title').textContent
    get('read-meta').textContent=legacy?'黄哲威 · 2015 年发表 · 2016 年修订':doc.querySelector('#read-meta').textContent
    if(legacy){
      content.querySelector('h1').remove()
      content.querySelector('.byline').remove()
    }
    const english=legacy?'/goodbye-oi.html':doc.querySelector('#read-en').getAttribute('href')
    get('read-en').hidden=!english || english===originPath
    get('read-en').href=english||'/en/'
    get('read-source').href=legacy?path:doc.querySelector('#read-source').getAttribute('href')
    get('read-source').textContent=legacy?'独立页 ↗':'知乎原文 ↗'
    body.replaceChildren(...content.childNodes)
    for(const link of body.querySelectorAll('a[data-read]')){
      if(link.origin===location.origin && /^\/zh\/read\/\d+\.html$/.test(link.pathname)) paths.add(link.pathname)
    }
    paper.querySelector('.endnote')?.remove()
    const position=listing.findIndex(link=>link.pathname===path)
    const next=position>=0 && listing[position+1]
    if(next){
      const end=document.createElement('div')
      end.className='endnote'
      const link=document.createElement('a')
      link.href=next.href
      link.dataset.read=''
      link.textContent=(next.title || next.querySelector('h2').textContent)+' →'
      end.append('下一篇',link)
      paper.append(end)
    }
    document.title=doc.title
    if(!reader.open) reader.showModal()
    setup()
    const counter=doc.querySelector('[data-visit]')?.cloneNode(true) || document.createElement('span')
    get('read-meta').append(counter)
    counter.dispatchEvent(new CustomEvent('article-open',{bubbles:true,detail:path}))
  }
  async function load(path,restore=false){
    request?.abort()
    const controller=new AbortController()
    request=controller
    const origin=currentUrl()
    document.body.style.cursor='progress'
    try{
      const response=await fetch(path,{signal:controller.signal})
      if(!response.ok) throw new Error('Article unavailable')
      const doc=new DOMParser().parseFromString(await response.text(),'text/html')
      if(controller.signal.aborted || currentUrl()!==origin) return
      if(!restore){
        history[reader.open?'replaceState':'pushState']({reading:path},'',path)
      }
      render(doc,path)
    }catch(error){
      if(controller.signal.aborted) return
      const original=listing.find(link=>link.pathname===path)?.parentNode.querySelector('.meta a[href*="zhihu.com"]')
      if(original && confirm('本站正文暂时无法载入。要打开知乎原文吗？')) location.assign(original.href)
      else if(!original) location.assign(path)
    }finally{
      if(request===controller) document.body.style.cursor=''
    }
  }
  function close(){
    request?.abort()
    if(history.state?.reading) history.back()
    else reader.close()
  }
  document.addEventListener('click',event=>{
    const link=event.target.closest('a[data-read]')
    if(!link || link.origin!==location.origin || !paths.has(link.pathname) || event.defaultPrevented || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return
    event.preventDefault()
    load(link.pathname)
  })
  reader.onkeydown=event=>event.stopPropagation()
  reader.oncancel=event=>{event.preventDefault();close()}
  reader.onclick=event=>{if(event.target===reader) close()}
  get('dismiss').onclick=close
  window.addEventListener('popstate',event=>{
    request?.abort()
    if(paths.has(event.state?.reading)){
      load(event.state.reading,true)
    }else if(reader.open){
      reader.close()
      document.title=title
    }
  })
})()
