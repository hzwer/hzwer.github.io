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
window.addEventListener('hashchange', locate)
locate()
