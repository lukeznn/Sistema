const gerar=document.getElementById('gerar')
const canvas=document.getElementById('pdf-canvas')
const ctx=canvas.getContext('2d')
let pdfDoc=null, pageNum=1, pageCount=1
gerar.onclick=async()=>{
  const texto=document.getElementById('texto').value
  const assinatura=document.getElementById('assinatura').value
  const resp=await fetch('/gerar', {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({texto,assinatura})})
  const blob=await resp.blob()
  const arrayBuffer=await blob.arrayBuffer()
  pdfDoc=await pdfjsLib.getDocument({data:arrayBuffer}).promise
  pageCount=pdfDoc.numPages
  renderPage(pageNum)
}
async function renderPage(num){
  const page=await pdfDoc.getPage(num)
  const viewport=page.getViewport({scale:1.5})
  canvas.height=viewport.height
  canvas.width=viewport.width
  await page.render({canvasContext:ctx,viewport}).promise
  document.getElementById('page-num').textContent=`${num}/${pageCount}`
}
document.getElementById('prev').onclick=()=>{if(pageNum>1){pageNum--;renderPage(pageNum)}}
document.getElementById('next').onclick=()=>{if(pageNum<pageCount){pageNum++;renderPage(pageNum)}}
