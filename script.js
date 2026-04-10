// ==========================================
// 1. BLOQUEIO DE FUNÇÕES PERIGOSAS (Monkey Patching)
// ==========================================
document.write = function() {
    criarLinha("ERRO DE SEGURANÇA: document.write foi bloqueado.", "cmd-error");
};
document.writeln = function() {
    criarLinha("ERRO DE SEGURANÇA: document.writeln foi bloqueado.", "cmd-error");
};

// ==========================================
// 2. REFERÊNCIAS
// ==========================================
const inputComando = document.getElementById('comando');
const btnEnviar = document.getElementById('btnEnviar');
const output = document.getElementById('terminal-output');

// Pegamos o 'role' que foi salvo no momento do login
// Se não existir, tratamos como 'membro' por segurança
const userRole = localStorage.getItem('userRole') || 'membro';

// ==========================================
// 3. FUNÇÃO PRINCIPAL
// ==========================================
function enviarParaTerminal() {
    const texto = inputComando.value;
    if (texto.trim() === "") return;

    criarLinha(`> ${texto}`, 'cmd-user');

    // --- COMANDO ESPECIAL: ACESSO AO DATABASE ---
    if (texto.toLowerCase() === "goto db") {
        if (userRole === 'diretor') {
            criarLinha("IDENTIDADE CONFIRMADA: Redirecionando Comandante...", "cmd-ok");
            setTimeout(() => { window.location.href = "database.html"; }, 1000);
        } else {
            criarLinha("ACESSO NEGADO: Sua patente (membro) não permite acesso ao Database.", "cmd-error");
        }
        inputComando.value = "";
        return;
    }

    // --- BLACKLIST LOCAL (FRONT-END) ---
    const comandosProibidos = ['location.reload', 'window.close', 'document.body.innerHTML'];
    const encontrouProibido = comandosProibidos.some(cmd => texto.includes(cmd));

    if (encontrouProibido) {
        criarLinha("COMANDO NÃO AUTORIZADO: Viola as políticas de segurança locais.", "cmd-error");
        inputComando.value = "";
        return;
    }

    // --- EXECUÇÃO DO COMANDO (EVAL) ---
    try {
        const resultado = eval(texto);
        criarLinha(`Result: ${resultado}`, 'cmd-ok');
    } catch (erro) {
        criarLinha(`Error: ${erro.message}`, 'cmd-error');
    }

    // --- SALVAR LOG NO SERVIDOR (COM FILTRO DE ROLE) ---
    fetch('/salvar-log', {
        method: 'POST',
        headers: { 
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ comando: texto })
    })
    .then(async res => {
        const data = await res.json();
        if (res.status === 403) {
            criarLinha(`[FIREWALL]: ${data.motivo}`, 'cmd-error');
        }
    })
    .catch(err => {
        console.error("Erro de conexão:", err);
        criarLinha("ERRO: Servidor offline ou falha de conexão.", "cmd-error");
    });

    inputComando.value = "";
    output.scrollTop = output.scrollHeight;
}

// ==========================================
// 4. FUNÇÕES AUXILIARES E EVENTOS
// ==========================================
function criarLinha(conteúdo, classe) {
    const p = document.createElement('p');
    p.textContent = conteúdo;
    p.classList.add(classe);
    output.appendChild(p);
}

btnEnviar.addEventListener('click', enviarParaTerminal);
inputComando.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') enviarParaTerminal();
});

// Mensagem de boas-vindas baseada na patente
console.log(`[SISTEMA] Sessão iniciada como: ${userRole}`);