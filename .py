from flask import Flask, request, send_file, render_template
from io import BytesIO
from reportlab.pdfgen import canvas as pdfcanvas
from reportlab.lib.pagesizes import A4

app=Flask(__name__,static_folder='static')

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/gerar',methods=['POST'])
def gerar():
    data=request.get_json()
    texto=data.get('texto','')
    assinatura=data.get('assinatura','')
    buffer=BytesIO()
    c=pdfcanvas.Canvas(buffer,pagesize=A4)
    width,height=A4
    c.setFont('Helvetica',12)
    textobject=c.beginText(40, height-80)
    for line in texto.splitlines():
        textobject.textLine(line)
    c.drawText(textobject)
    c.setFont('Helvetica-Oblique',10)
    c.drawString(40,40,assinatura)
    c.showPage()
    c.save()
    buffer.seek(0)
    return send_file(buffer, mimetype='application/pdf')

if __name__=='__main__':
    app.run()
