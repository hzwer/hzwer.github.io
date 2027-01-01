const get = id => document.getElementById(id)
const course=get('course')
const sort=get('sort')
const query = get('query'), year = get('year'), group = get('group'), page = get('page')
const buttons = [...document.querySelectorAll('[data-kind]')]
const norm = value => value.normalize('NFKC').toLowerCase().replace(/\s+/g,'')
const rows = [...document.querySelectorAll('.records li')].map(node => ({
  node, type:node.dataset.type, groups:node.dataset.group.split('|'),
  year:node.querySelector('time').textContent.slice(0,4),
  text:norm(node.textContent.replace(node.querySelector('.legacy-pv')?.textContent||'','')+' '+node.dataset.search+' '+node.dataset.group),
  links:[...node.querySelectorAll('.jump a')]
}))
for(const value of [...new Set(rows.flatMap(row=>row.groups))].sort()) group.add(new Option(value,value))
for(const value of [...new Set(rows.map(row=>row.year))].sort().reverse()) year.add(new Option(value,value))
const params = new URL(location.href).searchParams
let kind = buttons.find(button=>button.dataset.kind===params.get('type'))?.dataset.kind || ''
query.value=params.get('q')||''
year.value=params.get('year')||''
group.value=params.get('group')||''
course.value=params.get('course')||''
sort.value=params.get('sort')==='popular'?'popular':'date'
function sortRows(){
  const sorted=sort.value==='popular'
    ? [...rows].sort((left,right)=>Number(right.node.dataset.pv)-Number(left.node.dataset.pv))
    : rows
  document.querySelector('.records').replaceChildren(...sorted.map(row=>row.node))
  return sorted
}
let ordered=sortRows()
let current=1
function show(request=1) {
  const inCourse=kind==='北大课程'
  course.hidden=!inCourse
  if(!inCourse) course.value=''
  const size=inCourse ? 30 : 25
  const needle=norm(query.value)
  const problem=needle.match(/^(?:cf)?(?:gym)?(\d+)([a-z]\d?)$/)
  const terms=query.value.trim().split(/\s+/).map(norm)
  const matches=[]
  for (const row of ordered) {
    let hit=false
    for(const link of row.links) {
      const active=!!problem && norm(link.getAttribute('aria-label'))===`cf${problem[1]}${problem[2]}`
      link.classList.toggle('active',active)
      if(active) hit=true
    }
    if ((!kind || (inCourse ? row.node.dataset.course && (!course.value || row.node.dataset.course===course.value) : kind==='AI 补解' ? row.node.dataset.supplement==='yes' : row.type===kind)) && (!year.value || row.year===year.value)
        && (!group.value || row.groups.includes(group.value))
        && (problem ? hit : terms.every(term=>row.text.includes(term)))) matches.push(row)
  }
  const pages=Math.ceil(matches.length/size)
  current=Math.max(1,Math.min(pages,request))
  const visible=new Set(matches.slice((current-1)*size,current*size))
  for(const row of rows) row.node.hidden=!visible.has(row)
  for(const button of buttons) button.setAttribute('aria-pressed',String(button.dataset.kind===kind))
  get('status').textContent=matches.length ? `共 ${matches.length} 篇` : '没有匹配的作品'
  get('clear').hidden=!(kind||query.value||year.value||group.value)
  page.replaceChildren(...Array.from({length:pages},(_,index)=>new Option(`第 ${index+1} / ${pages} 页`,index+1)))
  page.value=current
  get('prev').disabled=current===1
  get('next').disabled=current>=pages
  document.querySelector('.pager').hidden=pages<=1
  const url=new URL(location.href)
  for(const [name,value] of Object.entries({q:query.value,type:kind,course:course.value,year:year.value,group:group.value,sort:sort.value==='popular'?'popular':'',page:current>1?current:''})) {
    if(value) url.searchParams.set(name,value)
    else url.searchParams.delete(name)
  }
  try {history.replaceState(null,'',url)} catch {}
}
function turn(number) {
  show(number)
  get('browse').scrollIntoView()
}
for(const button of buttons) button.onclick=()=>{kind=button.dataset.kind;show()}
query.oninput=course.onchange=year.onchange=group.onchange=()=>show()
sort.onchange=()=>{ordered=sortRows();show()}
get('clear').onclick=()=>{year.value=group.value=query.value=kind='';show()}
get('prev').onclick=()=>turn(current-1)
get('next').onclick=()=>turn(current+1)
page.onchange=()=>turn(Number(page.value))
document.addEventListener('keydown',event=>{
  if(event.key==='/' && event.target!==query && !event.ctrlKey && !event.metaKey) {
    event.preventDefault()
    query.focus()
  }
})
document.querySelector('.filter').hidden=false
show(parseInt(params.get('page'),10)||1)
