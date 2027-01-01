;(()=>{
  const selector='pre > code, #comment-intro pre'
  let library
  function language(source,code){
    const explicit=code.className.match(/language-([\w+-]+)/)
    if(explicit) return explicit[1]
    if(/^\s*(?:import java\.|public class )/m.test(source)) return 'java'
    if(/^(?:import |from \w+ import |def |w=open\(|#!.*python)/m.test(source)) return 'python'
    if(/#include\s*[<"]|using namespace std|^\s*(?:int|bool|void)\s+\w+\s*\(|^private:/m.test(source)) return 'cpp'
    if(/\$wpdb|<\?php/.test(source)) return 'php'
    if(/^<!--|^<script\b/.test(source)) return 'xml'
    if(/^(?:npm |codex |message send )/m.test(source)) return 'bash'
    if(/^## /.test(source)) return 'markdown'
    return 'plaintext'
  }
  function load(){
    if(!library) library=new Promise((resolve,reject)=>{
      const script=document.createElement('script')
      script.src='/highlight-11.11.1.min.js'
      script.onload=()=>resolve(window.hljs)
      script.onerror=reject
      document.head.append(script)
    })
    return library
  }
  function format(element){
    const pre=element.closest('pre')
    if(!pre || pre.dataset.lines || pre.closest('details:not([open])')) return
    const source=element.textContent
    if(!source.trim()) return
    const lang=language(source,element)
    let code=element
    if(element===pre){
      code=document.createElement('code')
      code.textContent=source
      pre.replaceChildren(code)
    }
    const count=source.replace(/\n$/,'').split('\n').length
    pre.classList.add('source-code')
    pre.dataset.lines=Array.from({length:count},(_,index)=>index+1).join('\n')
    pre.dataset.lang=lang
    pre.tabIndex=0
    if(lang==='plaintext') return
    const paint=()=>{
      if(!code.isConnected) return
      load().then(engine=>{
        if(!code.isConnected || !engine.getLanguage(lang)) return
        const template=document.createElement('template')
        template.innerHTML=engine.highlight(source,{language:lang,ignoreIllegals:true}).value
        if(template.content.textContent===source) code.replaceChildren(template.content)
      }).catch(()=>{})
    }
    if(!('IntersectionObserver' in window)) return paint()
    const observer=new IntersectionObserver(entries=>{
      if(!pre.isConnected) return observer.disconnect()
      if(!entries.some(entry=>entry.isIntersecting)) return
      observer.disconnect()
      paint()
    },{rootMargin:'300px'})
    observer.observe(pre)
  }
  function scan(root){
    if(root.matches(selector)) format(root)
    for(const element of root.querySelectorAll(selector)) format(element)
  }
  document.addEventListener('toggle',event=>{
    if(event.target.matches('details[open]')) scan(event.target)
  },true)
  scan(document.body)
  const reader=document.getElementById('copy-body')
  if(reader) new MutationObserver(()=>scan(reader)).observe(reader,{childList:true})
})()
