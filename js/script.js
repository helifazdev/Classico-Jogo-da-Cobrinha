const canvas = document.getElementById("snake");
const context = canvas.getContext("2d");
const box = 32;
const casas = canvas.width / box; // 16 casas por lado

let snake, direction, proximaDirecao, food, pontos, velocidade, jogo, estado;
let recorde = lerRecorde();

// ---------- Recorde salvo no navegador ----------
function lerRecorde() {
    try { return Number(localStorage.getItem("recorde")) || 0; } catch { return 0; }
}
function salvarRecorde() {
    try { localStorage.setItem("recorde", recorde); } catch {}
}

// ---------- Início / reinício ----------
function iniciarJogo() {
    snake = [{ x: 8 * box, y: 8 * box }];
    direction = "right";
    proximaDirecao = "right";
    pontos = 0;
    velocidade = 150;
    food = novaComida();
    estado = "jogando";
    clearTimeout(jogo);
    loop();
}

// Sorteia a comida em qualquer casa livre (nunca em cima da cobra)
function novaComida() {
    let pos;
    do {
        pos = {
            x: Math.floor(Math.random() * casas) * box,
            y: Math.floor(Math.random() * casas) * box
        };
    } while (snake.some(p => p.x === pos.x && p.y === pos.y));
    return pos;
}

// ---------- Loop com velocidade variável ----------
function loop() {
    if (estado !== "jogando") return;
    atualizar();
    desenhar();
    if (estado === "jogando") jogo = setTimeout(loop, velocidade);
}

function atualizar() {
    direction = proximaDirecao;

    let x = snake[0].x;
    let y = snake[0].y;
    if (direction === "right") x += box;
    if (direction === "left") x -= box;
    if (direction === "up") y -= box;
    if (direction === "down") y += box;

    // Atravessa as paredes e aparece do outro lado
    x = (x + canvas.width) % canvas.width;
    y = (y + canvas.height) % canvas.height;

    const comeu = x === food.x && y === food.y;
    if (!comeu) snake.pop(); // a cauda sai antes de checar a colisão

    if (snake.some(p => p.x === x && p.y === y)) {
        fimDeJogo();
        return;
    }

    snake.unshift({ x, y });

    if (comeu) {
        pontos++;
        velocidade = Math.max(60, velocidade - 5); // acelera a cada comida
        food = novaComida();
    }
}

function fimDeJogo() {
    estado = "fim";
    if (pontos > recorde) {
        recorde = pontos;
        salvarRecorde();
    }
    desenhar();
}

function alternarPausa() {
    if (estado === "jogando") {
        estado = "pausado";
        clearTimeout(jogo);
        desenhar();
    } else if (estado === "pausado") {
        estado = "jogando";
        loop();
    }
}

// ---------- Desenho ----------
function desenhar() {
    context.fillStyle = "black";
    context.fillRect(0, 0, canvas.width, canvas.height);

    context.fillStyle = "red";
    context.fillRect(food.x + 2, food.y + 2, box - 4, box - 4);

    snake.forEach((parte, i) => {
        context.fillStyle = i === 0 ? "#9be15d" : "white"; // cabeça destacada
        context.fillRect(parte.x + 1, parte.y + 1, box - 2, box - 2);
    });

    context.fillStyle = "white";
    context.font = "16px sans-serif";
    context.textAlign = "left";
    context.fillText(`Pontos: ${pontos}   Recorde: ${recorde}`, 10, 22);

    if (estado === "pausado") mensagem("Pausado", "Aperte P ou Jogar para continuar");
    if (estado === "fim") mensagem("Fim de jogo!", "Aperte Enter ou Jogar para recomeçar");
}

function mensagem(titulo, subtitulo) {
    context.fillStyle = "rgba(0, 0, 0, 0.7)";
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.fillStyle = "white";
    context.textAlign = "center";
    context.font = "bold 36px sans-serif";
    context.fillText(titulo, canvas.width / 2, canvas.height / 2 - 10);
    context.font = "16px sans-serif";
    context.fillText(subtitulo, canvas.width / 2, canvas.height / 2 + 24);
}

// ---------- Controles ----------
const teclas = {
    arrowleft: "left", a: "left",
    arrowup: "up", w: "up",
    arrowright: "right", d: "right",
    arrowdown: "down", s: "down"
};
const opostos = { left: "right", right: "left", up: "down", down: "up" };

function mudarDirecao(nova) {
    // Compara com a direção já aplicada: evita a cobra "voltar" para dentro
    // de si mesma quando duas teclas são apertadas rápido no mesmo passo
    if (estado === "jogando" && nova !== opostos[direction]) proximaDirecao = nova;
}

document.addEventListener("keydown", event => {
    const tecla = event.key.toLowerCase();

    if (tecla === "enter" && estado === "fim") return iniciarJogo();
    if (tecla === "p") return alternarPausa();

    const nova = teclas[tecla];
    if (nova) {
        event.preventDefault(); // impede a página de rolar com as setas
        mudarDirecao(nova);
    }
});

// Deslizar o dedo no celular
let toqueInicio = null;
canvas.addEventListener("touchstart", e => {
    toqueInicio = e.touches[0];
    if (estado === "fim") iniciarJogo();
}, { passive: true });

canvas.addEventListener("touchend", e => {
    if (!toqueInicio) return;
    const dx = e.changedTouches[0].clientX - toqueInicio.clientX;
    const dy = e.changedTouches[0].clientY - toqueInicio.clientY;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 20) return; // toque curto, ignora
    if (Math.abs(dx) > Math.abs(dy)) mudarDirecao(dx > 0 ? "right" : "left");
    else mudarDirecao(dy > 0 ? "down" : "up");
    toqueInicio = null;
});

// Botões do console na tela
document.querySelectorAll("[data-dir]").forEach(botao => {
    botao.addEventListener("pointerdown", event => {
        event.preventDefault(); // responde na hora, sem esperar o "click"
        mudarDirecao(botao.dataset.dir);
    });
});

document.getElementById("btn-pausa").addEventListener("click", alternarPausa);

document.getElementById("btn-jogar").addEventListener("click", () => {
    if (estado === "fim") iniciarJogo();
    else if (estado === "pausado") alternarPausa();
});

iniciarJogo();
