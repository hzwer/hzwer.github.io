;(()=>{
  const lookup=document.querySelector('#lookup')
  const list=document.querySelector('#tag-list')
  const toggle=document.querySelector('#toggle-tags')
  const search=document.querySelector('#query')
  const normalize=text=>text.normalize('NFKC').toLowerCase().replace(/[\s-]/g,'')
  function expand(open){
    list.hidden=!open
    toggle.setAttribute('aria-expanded',String(open))
    lookup.closest('.lookup').hidden=!open
  }
  function perform(){
    search.value=lookup.value
    search.dispatchEvent(new Event('input'))
    document.querySelector('#browse').scrollIntoView()
    search.focus({preventScroll:true})
  }
  toggle.onclick=()=>expand(list.hidden)
  lookup.oninput=()=>{
    const term=normalize(lookup.value)
    for(const link of list.querySelectorAll('.topics a,#generic-tags a')){
      link.hidden=!normalize(link.dataset.match||link.textContent).includes(term)
    }
    for(const block of list.querySelectorAll('.family,#generic-tags')){
      block.hidden=!block.querySelector('.topics a:not([hidden]),#generic-tags a:not([hidden])')
    }
    document.querySelector('#no-topic').hidden=!!list.querySelector('.topics a:not([hidden]),#generic-tags a:not([hidden])')
  }
  lookup.onkeydown=event=>{
    event.stopPropagation()
    if(event.key==='Enter'&&!event.isComposing) perform()
  }
  document.querySelector('#search-posts').onclick=perform
  function position(){
    if(location.hash==='#algorithms') expand(true)
    else if(location.hash==='#browse'||location.hash==='#query'||location.search) expand(false)
  }
  window.addEventListener('hashchange',position)
  position()
})()
