;(()=>{
  const list=document.querySelector('#tag-list')
  const toggle=document.querySelector('#toggle-tags')
  function expand(open){
    list.hidden=!open
    toggle.setAttribute('aria-expanded',String(open))
  }
  toggle.onclick=()=>expand(list.hidden)
  function position(){
    if(location.hash==='#algorithms') expand(true)
    else if(location.hash==='#browse'||location.hash==='#query'||location.search) expand(false)
  }
  window.addEventListener('hashchange',position)
  position()
})()
