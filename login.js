async function fazerLogin() {
    const user = document.getElementById('user').value;
    const pass = document.getElementById('pass').value;
    const erroDiv = document.getElementById('mensagem-erro');

    // Limpa mensagens anteriores
    erroDiv.textContent = "";

    try {
        const res = await fetch('/api/login', {
            method: 'POST',
            // RESOLVE O ERRO DE UNDEFINED NO BACK-END:
            headers: { 
                'Content-Type': 'application/json' 
            },
            body: JSON.stringify({ 
                username: user, 
                password: pass 
            })
        });

        const data = await res.json();

        if (data.success) {
            // SALVANDO A PATENTE (Membro ou Diretor)
            // IMPORTANTE: Use o mesmo nome no script.js (ex: userRole)
            localStorage.setItem('userRole', data.role);
            localStorage.setItem('username', user); // Opcional: para exibir o nome no terminal
            
            console.log(`[AUTENTICAÇÃO] Sucesso! Nível de acesso: ${data.role}`);
            
            // Redireciona para o Terminal Principal
            window.location.href = "index.html"; 
        } else {
            // Exibe a mensagem de "Acesso Negado" do servidor
            erroDiv.textContent = data.message;
            erroDiv.style.color = "red";
        }
    } catch (err) {
        console.error("Erro de rede:", err);
        erroDiv.textContent = "ERRO TÁTICO: Servidor offline ou falha de conexão.";
    }
}

// Adiciona evento para o botão de login (caso não esteja no HTML)
document.getElementById('btnEntrar')?.addEventListener('click', fazerLogin);

// Atalho: Enter no campo de senha também loga
document.getElementById('pass')?.addEventListener('keypress', (e) => {
    if (e.key === 'Enter') fazerLogin();
});