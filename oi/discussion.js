;(()=>{
  const nav = document.querySelector('.blog-header nav')
  const guestbook = nav?.querySelector('a[href="/guestbook.html"]')
  if (guestbook && !nav.querySelector('a[href="/comment-picks.html"]')) {
    const picks = document.createElement('a')
    picks.href = '/comment-picks.html'
    picks.lang = 'zh-CN'
    picks.textContent = '评论精选'
    guestbook.before(picks)
  }
  const get=id=>document.getElementById(id)
  const section=get('comments')
  const list=get('thread-list')
  const editor=get('thread-editor')
  const box=get('giscus')
  const status=get('thread-status')
  const write=get('thread-write')
  const repo='hzwer/hzwer.github.io'
  const slug=section.dataset.term.split(' / ')[1]
  const storageKey='oi-reply:'+slug
  const nodes=new Map()
  let selected, previousTotal, refreshTimer, loadingTimer, savedTarget
  const parentName=node=>node.querySelector('strong').textContent

  function register(node){
    nodes.set(node.id,node)
    const reply=document.createElement('button')
    reply.type='button'
    reply.className='respond'
    reply.textContent='回复'
    reply.setAttribute('aria-label','回复 '+parentName(node))
    reply.onclick=()=>compose(node)
    node.querySelector('p').before(reply)
  }
  for(const node of list.querySelectorAll('.old')) register(node)

  function create(note){
    const node=document.createElement('div')
    node.id='github-'+note.id
    node.className='old'
    const name=document.createElement('strong')
    name.textContent=note.name
    node.append(name)
    if(note.owner){
      const badge=document.createElement('span')
      badge.className='badge'
      badge.textContent=' 博主'
      node.append(badge)
    }
    const meta=document.createElement('small')
    const date=document.createElement('a')
    date.href='#'+node.id
    date.textContent=note.date.slice(0,16).replace('T',' ')
    meta.append(date)
    const text=document.createElement('p')
    text.textContent=note.text
    node.append(meta,text)
    register(node)
    return node
  }

  function merge(notes){
    const waiting=new Map()
    for(const note of notes){
      const key='github-'+note.id
      if(!nodes.has(key)) waiting.set(key,note)
    }
    const pending=new Set()
    function place(key){
      if(nodes.has(key)) return nodes.get(key)
      if(pending.has(key)||!waiting.has(key)) return null
      pending.add(key)
      const note=waiting.get(key)
      const parent=note.parent && place(note.parent)
      const node=create(note)
      if(parent) parent.append(node)
      else list.prepend(node)
      pending.delete(key)
      return node
    }
    for(const key of waiting.keys()) place(key)
    get('thread-count').textContent=nodes.size
    if(!nodes.size && editor.hidden) status.textContent='还没有留言。'
    if(nodes.size && status.textContent==='还没有留言。') status.textContent=''
    if(savedTarget && nodes.has(savedTarget)){
      const node=nodes.get(savedTarget)
      savedTarget=null
      compose(node)
    }
  }

  async function read(url){
    const response=await fetch(url,{credentials:'omit',referrerPolicy:'no-referrer',
      headers:{Accept:'application/vnd.github.raw+json'},signal:AbortSignal.timeout(6500)})
    if(!response.ok) throw new Error('Comments unavailable')
    const data=await response.json()
    return Object.hasOwn(data,slug)?data[slug]:[]
  }

  async function load(fresh=false){
    const api=`https://api.github.com/repos/${repo}/contents/oi/live-comments.json?ref=main`
    const raw=`https://raw.githubusercontent.com/${repo}/main/oi/live-comments.json`
    const notes=fresh ? await read(api+'&t='+Date.now()).catch(()=>read(raw))
      : await read(raw).catch(()=>read(api)).catch(()=>read('/oi/live-comments.json'))
    merge(notes)
    return notes
  }

  function fallback(label,number){
    const link=document.createElement('a')
    link.href=`https://github.com/${repo}/discussions`+(Number.isInteger(number)?'/'+number:'')
    link.textContent='前往 GitHub 讨论区 ↗'
    link.target='_blank'
    link.rel='noopener noreferrer'
    status.replaceChildren(label+' ',link)
  }

  function closeEditor(){
    editor.hidden=true
    clearTimeout(loadingTimer)
    box.replaceChildren()
    try {sessionStorage.removeItem(storageKey)} catch {}
    if(!nodes.size && !status.textContent) status.textContent='还没有留言。'
  }

  function compose(node){
    closeEditor()
    selected=node?.id||''
    previousTotal=undefined
    try {sessionStorage.setItem(storageKey,selected)} catch {}
    editor.hidden=false
    if(status.textContent==='还没有留言。') status.textContent=''
    get('thread-label').textContent=node?'回复 '+parentName(node):'写留言'
    if(node) node.querySelector('p').after(editor)
    else status.before(editor)
    box.textContent='正在连接 GitHub…'
    const client=document.createElement('script')
    client.src='https://giscus.app/client.js'
    client.async=true
    client.crossOrigin='anonymous'
    Object.assign(client.dataset,{
      repo,repoId:'R_kgDOWo8moA',category:'Announcements',categoryId:'DIC_kwDOWo8moM4DO2lr',
      mapping:'specific',term:section.dataset.term+(selected?' / '+selected:''),strict:'1',
      inputPosition:'top',lang:'zh-CN',reactionsEnabled:'0',emitMetadata:'1',
      theme:'https://hzwer.github.io/guestbook-giscus.css'
    })
    const failed=()=>{
      if(box.contains(client)) fallback('留言组件暂时不可用。')
    }
    client.onerror=failed
    loadingTimer=setTimeout(failed,18000)
    client.onload=()=>{
      const frame=box.querySelector('iframe')
      if(frame){
        clearTimeout(loadingTimer)
        if(box.firstChild.nodeType===Node.TEXT_NODE) box.firstChild.remove()
      }
    }
    box.append(client)
    editor.scrollIntoView({block:'nearest'})
  }

  async function refresh(parent,number,attempt){
    const known=new Set(nodes.keys())
    const notes=await load(true).catch(()=>[])
    const added=notes.find(note=>!known.has('github-'+note.id) && (note.parent||'')===parent)
    if(added){
      const link=document.createElement('a')
      link.href='#github-'+added.id
      link.textContent='查看新留言 →'
      status.replaceChildren('已同步。',link)
    }else if(attempt<5){
      refreshTimer=setTimeout(()=>refresh(parent,number,attempt+1),[5000,10000,15000,25000,40000][attempt])
    }else fallback('留言仍在同步。',number)
  }

  window.addEventListener('message',event=>{
    if(event.origin!=='https://giscus.app'||!event.source||event.source!==box.querySelector('iframe')?.contentWindow) return
    const data=event.data?.giscus
    if(!data || !('discussion' in data)) return
    const count=data.discussion?.totalCommentCount??0
    if(count>previousTotal){
      clearTimeout(refreshTimer)
      fallback('新留言正在同步。',data.discussion?.number)
      refresh(selected,data.discussion?.number,0)
    }
    previousTotal=count
  })

  write.hidden=false
  write.onclick=()=>compose(null)
  get('thread-close').onclick=closeEditor
  const params=new URLSearchParams(location.search)
  if(params.has('giscus')||location.hash==='#giscus'){
    try {savedTarget=sessionStorage.getItem(storageKey)} catch {}
    if(!savedTarget) compose(null)
    else if(nodes.has(savedTarget)){
      compose(nodes.get(savedTarget))
      savedTarget=null
    }
  }
  async function start(){
    try {
      await load()
      if(location.hash.startsWith('#github-')) nodes.get(location.hash.slice(1))?.scrollIntoView()
    }catch{
      fallback('暂时无法同步新留言。')
    }
  }
  if('IntersectionObserver' in window && !savedTarget && !location.hash.startsWith('#github-')){
    const observer=new IntersectionObserver(entries=>{
      if(entries.some(entry=>entry.isIntersecting)){
        observer.disconnect()
        start()
      }
    },{rootMargin:'600px'})
    observer.observe(section)
  }else start()
})()
