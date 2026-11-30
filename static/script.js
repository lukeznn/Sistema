
// ======================================
// PDF STUDIO - GERADOR DE PDF
// ======================================

// IMPORTANTE:
// Coloque aqui a URL do servidor onde app.py está hospedado.
// Para teste local, utilize http://localhost:5000

const API_BASE_URL = "http://localhost:5000";

const API_URL = `${API_BASE_URL}/api/gerar`;

// Elementos HTML
const textoInput = document.getElementById("texto");
const assinaturaInput = document.getElementById("assinatura");

const gerarBtn = document.getElementById("gerar");

const canvas = document.getElementById("pdf-canvas");
const ctx = canvas.getContext("2d");

const prevBtn = document.getElementById("prev");
const nextBtn = document.getElementById("next");

const pageNum = document.getElementById("page-num");
const preview = document.querySelector(".preview");

// Estado do PDF
let pdfDocument = null;
let currentPage = 1;
let totalPages = 1;
let renderTask = null;
let pdfBlobUrl = null;

// Configuração do PDF.js
pdfjsLib.GlobalWorkerOptions.workerSrc =
    "https://cdnjs.cloudflare.com/ajax/libs/pdf.js/2.14.305/pdf.worker.min.js";

// Mensagem de status
const statusMessage = document.createElement("p");

statusMessage.style.cssText = `
    font-size: 13px;
    color: #94a3b8;
    text-align: center;
    margin-top: 8px;
`;

preview.appendChild(statusMessage);

// Link de download
const downloadLink = document.createElement("a");

downloadLink.textContent = "↓ Baixar PDF";
downloadLink.download = "documento.pdf";

downloadLink.style.cssText = `
    display: none;
    color: #ffffff;
    background: #3978f6;
    text-decoration: none;
    padding: 12px 20px;
    border-radius: 10px;
    font-size: 14px;
    font-weight: 600;
    text-align: center;
`;

preview.appendChild(downloadLink);

// Atualizar interface de páginas
function atualizarPaginacao() {
    pageNum.textContent = `${currentPage}/${totalPages}`;

    prevBtn.disabled = currentPage <= 1;
    nextBtn.disabled = currentPage >= totalPages;

    prevBtn.style.opacity = prevBtn.disabled ? "0.4" : "1";
    nextBtn.style.opacity = nextBtn.disabled ? "0.4" : "1";
}

// Renderizar página
async function renderizarPagina(numero) {
    if (!pdfDocument) return;

    if (renderTask) {
        try {
            renderTask.cancel();
        } catch (error) {
            // Renderização anterior já finalizada.
        }
    }

    try {
        const pagina = await pdfDocument.getPage(numero);

        const larguraMaxima = Math.min(
            preview.clientWidth - 30,
            750
        );

        const escalaBase = larguraMaxima / pagina.getViewport({
            scale: 1
        }).width;

        const escala = Math.min(escalaBase, 1.5);

        const viewport = pagina.getViewport({
            scale: escala
        });

        const pixelRatio = window.devicePixelRatio || 1;

        canvas.width = Math.floor(viewport.width * pixelRatio);
        canvas.height = Math.floor(viewport.height * pixelRatio);

        canvas.style.width = `${viewport.width}px`;
        canvas.style.height = `${viewport.height}px`;

        renderTask = pagina.render({
            canvasContext: ctx,
            viewport: viewport,
            transform: pixelRatio !== 1
                ? [pixelRatio, 0, 0, pixelRatio, 0, 0]
                : null
        });

        await renderTask.promise;

        currentPage = numero;
        atualizarPaginacao();

    } catch (error) {
        if (error.name !== "RenderingCancelledException") {
            console.error("Erro ao renderizar página:", error);
            statusMessage.textContent =
                "Não foi possível visualizar esta página.";
        }
    }
}

// Gerar documento
async function gerarPDF() {
    const texto = textoInput.value.trim();
    const assinatura = assinaturaInput.value.trim();

    if (!texto) {
        alert("Digite o conteúdo do documento.");
        textoInput.focus();
        return;
    }

    if (!assinatura) {
        alert("Digite sua assinatura.");
        assinaturaInput.focus();
        return;
    }

    gerarBtn.disabled = true;
    gerarBtn.textContent = "Gerando PDF...";

    statusMessage.textContent = "Preparando documento...";

    try {
        const response = await fetch(API_URL, {
            method: "POST",

            headers: {
                "Content-Type": "application/json"
            },

            body: JSON.stringify({
                texto: texto,
                assinatura: assinatura
            })
        });

        if (!response.ok) {
            let mensagem = "Erro ao gerar o PDF.";

            try {
                const dados = await response.json();
                mensagem = dados.erro || mensagem;
            } catch (error) {
                // Resposta não contém JSON.
            }

            throw new Error(mensagem);
        }

        const blob = await response.blob();

        if (blob.type !== "application/pdf") {
            throw new Error("O servidor não retornou um PDF válido.");
        }

        // Liberar PDF anterior
        if (pdfBlobUrl) {
            URL.revokeObjectURL(pdfBlobUrl);
        }

        pdfBlobUrl = URL.createObjectURL(blob);

        // Configurar download
        downloadLink.href = pdfBlobUrl;
        downloadLink.style.display = "block";

        // Carregar PDF.js
        statusMessage.textContent = "Carregando visualização...";

        const arrayBuffer = await blob.arrayBuffer();

        const carregamento = pdfjsLib.getDocument({
            data: new Uint8Array(arrayBuffer)
        });

        pdfDocument = await carregamento.promise;

        totalPages = pdfDocument.numPages;
        currentPage = 1;

        await renderizarPagina(1);

        statusMessage.textContent =
            "PDF gerado com sucesso!";

    } catch (error) {
        console.error(error);

        statusMessage.textContent = error.message;

        alert(
            "Não foi possível gerar o PDF.\n\n" +
            error.message
        );

    } finally {
        gerarBtn.disabled = false;

        gerarBtn.innerHTML =
            "<span>Gerar PDF</span><span>→</span>";
    }
}

// Navegação
prevBtn.addEventListener("click", () => {
    if (pdfDocument && currentPage > 1) {
        renderizarPagina(currentPage - 1);
    }
});

nextBtn.addEventListener("click", () => {
    if (pdfDocument && currentPage < totalPages) {
        renderizarPagina(currentPage + 1);
    }
});

// Evento de geração
gerarBtn.addEventListener("click", gerarPDF);

// Ajustar visualização ao redimensionar a tela
let resizeTimeout;

window.addEventListener("resize", () => {
    if (!pdfDocument) return;

    clearTimeout(resizeTimeout);

    resizeTimeout = setTimeout(() => {
        renderizarPagina(currentPage);
    }, 200);
});

// Estado inicial
atualizarPaginacao();

statusMessage.textContent =
    "Digite seu documento para começar.";
      
