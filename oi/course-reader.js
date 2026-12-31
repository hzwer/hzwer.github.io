for (const button of document.querySelectorAll('.copy')) {
  button.onclick = async () => {
    const code = button.nextElementSibling
    try {
      await navigator.clipboard.writeText(code.textContent)
      button.textContent = '已复制'
    } catch {
      const range = document.createRange()
      range.selectNodeContents(code)
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(range)
      button.textContent = '已选中，请手动复制'
    }
    setTimeout(() => { button.textContent = '复制代码' }, 2400)
  }
}
function locate() {
  const target = document.getElementById(location.hash.slice(1))
  if (!target) return
  const parent = target.closest('details')
  if (parent) parent.open = true
  target.scrollIntoView()
}
function prepareContents(article) {
  let contents=article.querySelector('.contents')
  const jump=article.querySelector('.jump')
  if(!contents && jump && jump.children.length>1) {
    contents=document.createElement('details')
    contents.className='contents'
    const summary=document.createElement('summary')
    summary.textContent='本场题目'
    const list=document.createElement('div')
    for(const original of jump.children) {
      const link=original.cloneNode(true)
      const heading=document.getElementById(link.hash.slice(1))
      if(heading) link.textContent=heading.textContent.replace(/原题\s*↗\s*$/,'').trim()
      list.append(link)
    }
    contents.append(summary,list)
    jump.after(contents)
    jump.hidden=true
  }
  if(!contents) return
  const wide=window.matchMedia('(min-width:1000px)')
  const resize=()=>{contents.open=wide.matches}
  resize()
  wide.addEventListener('change',resize)
  contents.onclick=event=>{
    if(event.target.closest('a') && !wide.matches) contents.open=false
  }
  const links=[...contents.querySelectorAll('a')]
  const headings=links.map(link=>document.getElementById(link.hash.slice(1)))
  let current=-1
  function track() {
    if(!article.isConnected) {
      window.removeEventListener('scroll',track)
      wide.removeEventListener('change',resize)
      return
    }
    let index=headings.length-1
    while(index>=0 && (!headings[index] || headings[index].getBoundingClientRect().top>90)) index--
    if(index===current) return
    links[current]?.removeAttribute('aria-current')
    current=index
    if(index<0) return
    const link=links[index]
    link.setAttribute('aria-current','location')
    const list=link.parentNode
    const offset=link.getBoundingClientRect().top-list.getBoundingClientRect().top
    if(offset<0 || offset+link.offsetHeight>list.clientHeight) list.scrollTop+=offset-list.clientHeight/3
  }
  window.addEventListener('scroll',track,{passive:true})
  track()
}
prepareContents(document.querySelector('article'))
window.addEventListener('hashchange', locate)
locate()
