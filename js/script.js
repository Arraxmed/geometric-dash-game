// Получаем элементы canvas и UI
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

// Размеры
const W = 1000, H = 400;
const GROUND_Y = 330;
const PLAYER_SIZE = 32;

// Игрок
let player = {
    x: 100,
    y: GROUND_Y - PLAYER_SIZE,
    width: PLAYER_SIZE,
    height: PLAYER_SIZE,
    vy: 0,
    gravity: 0.7,      // Уменьшил гравитацию для лучшего контроля
    jumpPower: -12.5,  // Увеличил силу прыжка
    grounded: true
};

// Препятствия
let obstacles = [];
let frameCounter = 0;
let spawnGap = 65;
let baseSpeed = 5;
let currentSpeed = baseSpeed;

// Счет и состояние
let score = 0;
let bestScore = localStorage.getItem('geoDashBest') ? parseInt(localStorage.getItem('geoDashBest')) : 0;
let gameRunning = true;
let jumpCooldown = false;  // Защита от множественных прыжков

// UI элементы
const scoreSpan = document.getElementById('scoreValue');
const bestSpan = document.getElementById('bestValue');
const resetBtn = document.getElementById('resetBtn');
const statusText = document.getElementById('gameStatusText');

bestSpan.innerText = bestScore;

// Обновление UI
function updateUI() {
    scoreSpan.innerText = Math.floor(score);
    if (score > bestScore) {
        bestScore = Math.floor(score);
        bestSpan.innerText = bestScore;
        localStorage.setItem('geoDashBest', bestScore);
    }
}

// Сброс игры
function resetGame() {
    gameRunning = true;
    score = 0;
    currentSpeed = baseSpeed;
    obstacles = [];
    frameCounter = 0;
    player.y = GROUND_Y - PLAYER_SIZE;
    player.vy = 0;
    player.grounded = true;
    jumpCooldown = false;
    updateUI();
    statusText.innerText = '▶ RUNNING';
    statusText.style.color = "#aaffaa";
}

// Создание препятствия с нормальной высотой для перепрыгивания
function spawnObstacle() {
    // Все препятствия теперь имеют разумную высоту
    const type = Math.floor(Math.random() * 3);
    let blockW = 28;
    let blockH = 35;      // Стандартная высота
    let yOffset = GROUND_Y - blockH;
    
    if (type === 1) {
        // Низкое препятствие - можно перепрыгнуть легко
        blockH = 22;
        yOffset = GROUND_Y - blockH;
    } else if (type === 2) {
        // Среднее препятствие
        blockH = 40;
        yOffset = GROUND_Y - blockH;
    }
    
    obstacles.push({
        x: W,
        y: yOffset,
        w: blockW,
        h: blockH,
        type: type,
        passed: false
    });
}

// Обновление игры с исправленной физикой
function updateGame() {
    if (!gameRunning) return;
    
    // Физика игрока
    player.vy += player.gravity;
    player.y += player.vy;
    
    // Проверка земли
    if (player.y + player.height >= GROUND_Y) {
        player.y = GROUND_Y - player.height;
        player.vy = 0;
        player.grounded = true;
    } else {
        player.grounded = false;
    }
    
    // Верхний предел
    if (player.y < 0) {
        player.y = 0;
        if (player.vy < 0) player.vy = 0;
    }
    
    // Движение препятствий
    for (let i = 0; i < obstacles.length; i++) {
        const obs = obstacles[i];
        obs.x -= currentSpeed;
        
        if (!obs.passed && obs.x + obs.w < player.x) {
            obs.passed = true;
            score += 10;
            updateUI();
            currentSpeed = Math.min(12, baseSpeed + Math.floor(score / 200));
        }
    }
    
    obstacles = obstacles.filter(obs => obs.x + obs.w > 0);
    
    // Спавн с динамическим интервалом
    frameCounter++;
    let dynamicGap = Math.max(50, spawnGap - Math.floor(score / 350));
    if (frameCounter >= dynamicGap) {
        frameCounter = 0;
        if (gameRunning) spawnObstacle();
    }
    
    // Улучшенная коллизия с учетом реальной высоты прыжка
    for (let i = 0; i < obstacles.length; i++) {
        const obs = obstacles[i];
        
        // Проверка столкновения
        if (player.x < obs.x + obs.w &&
            player.x + player.width > obs.x &&
            player.y < obs.y + obs.h &&
            player.y + player.height > obs.y) {
            
            // Дополнительная проверка: если игрок выше блока на 10px - не считается столкновением
            if (player.y + player.height <= obs.y + 10) {
                continue; // Пропускаем, если игрок приземляется сверху
            }
            
            gameRunning = false;
            statusText.innerText = '💀 GAME OVER 💀';
            statusText.style.color = "#ff8888";
            break;
        }
    }
}

// Отрисовка
function draw() {
    ctx.clearRect(0, 0, W, H);
    
    // Фон
    const grad = ctx.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, "#0b1120");
    grad.addColorStop(1, "#1a243b");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);
    
    // Декоративные линии
    ctx.save();
    ctx.strokeStyle = "#ffcc55";
    ctx.lineWidth = 1;
    for (let i = 0; i < W; i += 50) {
        ctx.beginPath();
        ctx.moveTo(i, 0);
        ctx.lineTo(i + (frameCounter % 30), H);
        ctx.strokeStyle = "#ffcc3322";
        ctx.stroke();
    }
    
    // Земля
    ctx.fillStyle = "#2f3545";
    ctx.fillRect(0, GROUND_Y, W, H - GROUND_Y + 5);
    
    // Блик земли
    ctx.fillStyle = "#ffcc55";
    ctx.fillRect(0, GROUND_Y - 3, W, 5);
    ctx.fillStyle = "#e5a03a";
    ctx.fillRect(0, GROUND_Y - 1, W, 3);
    
    // Паттерн земли
    for (let i = 0; i < W + 30; i += 35) {
        ctx.fillStyle = "#ffdd88";
        ctx.fillRect(i + (frameCounter % 20), GROUND_Y - 8, 8, 8);
        ctx.fillStyle = "#e6b13e";
        ctx.fillRect(i + 12 + (frameCounter % 20), GROUND_Y - 5, 6, 6);
    }
    
    // Препятствия
    for (let obs of obstacles) {
        let color = "#f44336";
        if (obs.type === 1) color = "#ff7043";
        if (obs.type === 2) color = "#d32f2f";
        
        ctx.fillStyle = color;
        ctx.shadowBlur = 10;
        ctx.shadowColor = "black";
        ctx.fillRect(obs.x, obs.y, obs.w, obs.h);
        
        ctx.strokeStyle = "#ffeb99";
        ctx.lineWidth = 2;
        ctx.strokeRect(obs.x + 1, obs.y + 1, obs.w - 2, obs.h - 2);
        
        // Узор на блоках
        ctx.fillStyle = "white";
        ctx.beginPath();
        ctx.moveTo(obs.x + obs.w / 2, obs.y + 5);
        ctx.lineTo(obs.x + obs.w - 8, obs.y + obs.h / 2);
        ctx.lineTo(obs.x + obs.w / 2, obs.y + obs.h - 5);
        ctx.lineTo(obs.x + 8, obs.y + obs.h / 2);
        ctx.fill();
    }
    
    // Игрок
    ctx.shadowBlur = 12;
    ctx.shadowColor = "#ffaa55";
    ctx.fillStyle = "#3cc7ff";
    ctx.fillRect(player.x, player.y, player.width, player.height);
    
    ctx.strokeStyle = "#ffffff";
    ctx.lineWidth = 3;
    ctx.strokeRect(player.x + 2, player.y + 2, player.width - 4, player.height - 4);
    
    // Глаза
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(player.x + 6, player.y + 8, 7, 7);
    ctx.fillRect(player.x + 19, player.y + 8, 7, 7);
    ctx.fillStyle = "#000000";
    ctx.fillRect(player.x + 8, player.y + 10, 4, 4);
    ctx.fillRect(player.x + 21, player.y + 10, 4, 4);
    
    // Рот (зависит от состояния)
    ctx.beginPath();
    if (player.grounded) {
        ctx.arc(player.x + 16, player.y + 24, 8, 0.05, Math.PI - 0.05);
    } else {
        ctx.arc(player.x + 16, player.y + 26, 8, Math.PI + 0.2, Math.PI * 2 - 0.2);
    }
    ctx.strokeStyle = "#ffd966";
    ctx.lineWidth = 3;
    ctx.stroke();
    
    // Эффекты скорости
    for (let i = 0; i < 12; i++) {
        let xOff = (Date.now() * 0.01 + i * 40) % 200;
        ctx.fillStyle = `rgba(255, 220, 100, ${0.2 + Math.sin(Date.now() * 0.01 + i) * 0.1})`;
        ctx.fillRect(W - 60 + i * 5 - (currentSpeed * 2 % 80), GROUND_Y - 15, 4, 12);
    }
    
    // Текст счета
    ctx.font = "bold 26px monospace";
    ctx.fillStyle = "#ffdd99";
    ctx.shadowBlur = 0;
    ctx.fillText("⚡" + Math.floor(score), W - 120, 55);
    ctx.font = "bold 14px monospace";
    ctx.fillStyle = "#ffe6b3";
    ctx.fillText("SPEED: " + currentSpeed.toFixed(1), W - 100, 95);
    
    // Game Over
    if (!gameRunning) {
        ctx.font = "800 34px monospace";
        ctx.fillStyle = "#ff3333";
        ctx.shadowBlur = 6;
        ctx.fillText("GAME OVER", W / 2 - 110, H / 2 - 40);
        ctx.font = "18px monospace";
        ctx.fillStyle = "#ffaa66";
        ctx.fillText("нажми RESTART", W / 2 - 80, H / 2 + 20);
    }
    
    ctx.restore();
}

// Прыжок
function jump() {
    if (!gameRunning) return;
    if (player.grounded) {
        player.vy = player.jumpPower;
        player.grounded = false;
        
        // Визуальный фидбек
        canvas.style.transform = 'scale(0.99)';
        setTimeout(() => {
            canvas.style.transform = 'scale(1)';
        }, 100);
    }
}

// Обработчики
function handleKey(e) {
    const key = e.key;
    if (key === 'ArrowUp' || key === ' ' || key === 'Space') {
        e.preventDefault();
        jump();
    }
    if (key === 'r' || key === 'R') {
        e.preventDefault();
        resetGame();
    }
}

function handleCanvasClick(e) {
    jump();
}

// Анимация
function gameLoop() {
    updateGame();
    draw();
    requestAnimationFrame(gameLoop);
}

// Инициализация
function init() {
    resetGame();
    window.addEventListener('keydown', handleKey);
    canvas.addEventListener('click', handleCanvasClick);
    canvas.addEventListener('touchstart', (e) => {
        e.preventDefault();
        jump();
    });
    resetBtn.addEventListener('click', () => resetGame());
    gameLoop();
}

init();