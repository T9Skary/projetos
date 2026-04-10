const express = require('express');
const sqlite3 = require('sqlite3').verbose();
const fs = require('fs');
const ini = require('ini');
const path = require('path');

const app = express();

// ==========================================
// 1. CONFIGURAÇÃO VIA .INI
// ==========================================
const configPath = path.join(__dirname, 'config.ini');
const config = ini.parse(fs.readFileSync(configPath, 'utf-8'));

const dbFile = config.database.filename;
const blacklistString = config.security.blacklist;
const blacklist = blacklistString.split(',').map(item => item.trim().toLowerCase());

// ==========================================
// 2. CONEXÃO E CRIAÇÃO DE TABELAS
// ==========================================
const db = new sqlite3.Database(path.join(__dirname, dbFile));

db.serialize(() => {
    db.run(`CREATE TABLE IF NOT EXISTS logs (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        comando TEXT, 
        data TEXT
    )`);

    db.run(`CREATE TABLE IF NOT EXISTS usuarios (
        id INTEGER PRIMARY KEY AUTOINCREMENT, 
        username TEXT UNIQUE, 
        password TEXT, 
        role TEXT
    )`, () => {
        db.get("SELECT count(*) as count FROM usuarios", (err, row) => {
            if (row && row.count === 0) {
                // Criando a hierarquia: Membro vs Diretor (Admin)
                db.run("INSERT INTO usuarios (username, password, role) VALUES ('user', '1234', 'membro')");
                db.run("INSERT INTO usuarios (username, password, role) VALUES ('admin', 'root', 'diretor')");
                console.log("[DATABASE] Usuários padrão criados com sucesso.");
            }
        });
    });
});

// ==========================================
// 3. MIDDLEWARES (Obrigatório vir antes das rotas!)
// ==========================================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// --- NOVO: MIDDLEWARE DE PROTEÇÃO (A GUARITA) ---
const verificarAdmin = (req, res, next) => {
    // Para teste rápido, vamos usar um Header chamado 'role'
    // Em um sistema real, usaríamos o Token JWT ou Sessão
    const userRole = req.headers['x-user-role']; 

    if (userRole === 'diretor') {
        console.log(`[SEGURANÇA] Acesso autorizado para: ${userRole}`);
        next(); // Libera a passagem
    } else {
        console.log(`[ALERTA] Tentativa de acesso não autorizado! Role: ${userRole}`);
        res.status(403).json({ 
            success: false, 
            message: "ACESSO NEGADO: Esta área é restrita ao Diretor (Admin)." 
        });
    }
};

// ==========================================
// 4. CONTROLE DE ACESSO E ARQUIVOS
// ==========================================

app.get('/', (req, res) => {
    res.redirect('/login.html');
});

app.use(express.static(path.join(__dirname, '.')));

// ==========================================
// 5. ROTAS DA API
// ==========================================

app.post('/api/login', (req, res) => {
    const { username, password } = req.body;

    if (!username || !password) {
        return res.status(400).json({ success: false, message: "Campos incompletos." });
    }

    db.get("SELECT * FROM usuarios WHERE username = ? AND password = ?", [username, password], (err, row) => {
        if (err) return res.status(500).json({ success: false, message: "Erro no banco." });
        
        if (row) {
            // Retornamos o role para o Front-end saber quem logou
            res.json({ success: true, message: `Bem-vindo, ${row.username}!`, role: row.role });
        } else {
            res.status(401).json({ success: false, message: "Acesso Negado." });
        }
    });
});

app.post('/salvar-log', (req, res) => {
    const { comando } = req.body;
    if (!comando) return res.status(400).send("Comando vazio.");

    const comandoProibido = blacklist.find(item => comando.toLowerCase().includes(item));
    if (comandoProibido) {
        console.log(`[ALERTA] Bloqueio via Firewall: ${comando}`);
        return res.status(403).json({ 
            status: "BLOQUEADO", 
            motivo: `O comando '${comandoProibido}' viola a política.` 
        });
    }

    const dataHora = new Date().toLocaleString('pt-BR');
    db.run("INSERT INTO logs (comando, data) VALUES (?, ?)", [comando, dataHora], function(err) {
        if (err) return res.status(500).json({ error: "Erro ao gravar log" });
        res.json({ id: this.lastID, status: "Sucesso" });
    });
});

// --- ROTA PROTEGIDA: Somente o Diretor vê os logs ---
app.get('/api/logs', verificarAdmin, (req, res) => {
    db.all("SELECT * FROM logs ORDER BY id DESC", [], (err, rows) => {
        if (err) return res.status(500).json({ error: err.message });
        res.json(rows);
    });
});

// ==========================================
// 6. INICIALIZAÇÃO
// ==========================================
const PORTA = 3000;
app.listen(PORTA, () => {
    console.log(`\n========================================`);
    console.log(`🚀 TERMINAL HACKER ONLINE`);
    console.log(`🛡️  Proteção Ativa: Apenas 'diretor' acessa logs.`);
    console.log(`📡 Endereço: http://localhost:${PORTA}`);
    console.log(`========================================\n`);
});