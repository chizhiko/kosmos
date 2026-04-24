// === 1. ХРАНИЛИЩЕ ИГРЫ ===
let canvas = document.getElementById('gameCanvas');
let ctx = canvas.getContext('2d');

// Игровые параметры
let score = 0;
let lives = 3;
let gameRunning = true;

// Массив для метеоритов
let meteors = [];

// Настройки бонуса
let bonusActive = false;
let bonusTimer = 0;
let bonusCooldown = 30;  // секунд до следующего бонуса
let lastTimestamp = 0;

// === 2. КЛАСС МЕТЕОРИТА ===
class Meteor {
    constructor() {
        this.x = Math.random() * (canvas.width - 70) + 35;
        this.y = -40;  // появляются сверху
        this.size = 40 + Math.random() * 30; // от 40 до 70 пикселей
        this.speed = 2 + Math.random() * 4;
        // выбираем случайный эмодзи метеорита
        const types = ['🪨', '☄️', '💎', '🪐'];
        this.emoji = types[Math.floor(Math.random() * types.length)];
        // очки за уничтожение
        this.points = Math.floor(this.size / 10) + 5;
    }
    
    // движение вниз
    update() {
        this.y += this.speed;
    }
    
    // рисуем метеорит
    draw() {
        ctx.font = `${this.size}px "Segoe UI Emoji"`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.shadowBlur = 15;
        ctx.shadowColor = "orange";
        ctx.fillText(this.emoji, this.x, this.y);
        ctx.shadowBlur = 0;
    }
    
    // проверка клика по метеориту
    isClicked(mouseX, mouseY) {
        // простая проверка расстояния (чем больше размер, тем легче попасть)
        const distX = Math.abs(mouseX - this.x);
        const distY = Math.abs(mouseY - this.y);
        const radius = this.size / 1.8;
        return distX < radius && distY < radius;
    }
}

// === 3. ДОБАВЛЕНИЕ НОВЫХ МЕТЕОРИТОВ ===
function spawnMeteor() {
    if (!gameRunning) return;
    // чтобы не было слишком много, максимум 8 на экране
    if (meteors.length < 10) {
        meteors.push(new Meteor());
    }
}

// === 4. ОБНОВЛЕНИЕ ИГРЫ (каждый кадр) ===
function updateGame() {
    if (!gameRunning) return;
    
    // двигаем метеориты
    for (let i = 0; i < meteors.length; i++) {
        meteors[i].update();
        
        // если метеорит упал ниже экрана → теряем жизнь
        if (meteors[i].y - meteors[i].size > canvas.height) {
            meteors.splice(i, 1);
            if (gameRunning) {
                lives--;
                updateUI();
                if (lives <= 0) {
                    gameRunning = false;
                    alert("💀 ИГРА ОКОНЧЕНА 💀\nТвой счёт: " + score + "\nНажми «Новая игра»");
                }
            }
            i--; // корректируем индекс после удаления
        }
    }
    
    // редкое появление новых метеоритов (рандом)
    if (Math.random() < 0.02) {  // ~2% шанс каждый кадр
        spawnMeteor();
    }
    
    updateUI();
}

// === 5. ОТРИСОВКА ВСЕГО ===
function draw() {
    // космос (градиент)
    const grad = ctx.createLinearGradient(0, 0, 0, canvas.height);
    grad.addColorStop(0, "#03071e");
    grad.addColorStop(1, "#1a2a4f");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    
    // звёзды (мелкие белые точки)
    ctx.fillStyle = "white";
    for (let i = 0; i < 100; i++) {
        if (i % 2 === 0) continue; // статичные звёзды каждый кадр
        ctx.fillRect(Math.random() * canvas.width, Math.random() * canvas.height, 2, 2);
    }
    
    // рисуем все метеориты
    for (let meteor of meteors) {
        meteor.draw();
    }
    
    // рисуем корабль внизу
    ctx.font = "60px 'Segoe UI Emoji'";
    ctx.fillStyle = "white";
    ctx.shadowBlur = 10;
    ctx.shadowColor = "cyan";
    ctx.fillText("🚀", canvas.width/2, canvas.height - 40);
    ctx.shadowBlur = 0;
    
    // если бонус активен — красивый текст сверху
    if (bonusActive) {
        ctx.font = "bold 36px monospace";
        ctx.fillStyle = "gold";
        ctx.shadowBlur = 0;
        ctx.fillText("✨ БОНУС ×5 ОЧКОВ ✨", canvas.width/2 - 130, 60);
    }
}

// === 6. СОБЫТИЕ КЛИКА ПО МЕТЕОРИТУ ===
canvas.addEventListener('click', (e) => {
    if (!gameRunning) return;
    
    // получаем координаты мыши внутри canvas
    const rect = canvas.getBoundingClientRect();
    const scaleX = canvas.width / rect.width;
    const scaleY = canvas.height / rect.height;
    let mouseX = (e.clientX - rect.left) * scaleX;
    let mouseY = (e.clientY - rect.top) * scaleY;
    
    // ищем, попали ли мы в какой-то метеорит
    let hit = false;
    for (let i = 0; i < meteors.length; i++) {
        if (meteors[i].isClicked(mouseX, mouseY)) {
            // добавляем очки (обычные × бонус)
            let addPoints = meteors[i].points;
            if (bonusActive) {
                addPoints *= 5;
                // бонус действует только на один клик или на время? для веселья: на 5 секунд
            }
            score += addPoints;
            meteors.splice(i, 1);  // убрали метеорит
            hit = true;
            
            // визуальный эффект при клике
            ctx.font = "30px monospace";
            ctx.fillStyle = "lime";
            ctx.fillText("+" + addPoints, mouseX + 20, mouseY - 20);
            break;
        }
    }
    
    if (!hit && gameRunning) {
        // промах — небольшая анимация промаха
        ctx.font = "25px monospace";
        ctx.fillStyle = "red";
        ctx.fillText("МИМО!", mouseX, mouseY - 20);
    }
    
    updateUI();
});

// === 7. БОНУСНАЯ СИСТЕМА (таймер) ===
function updateBonusTimer(deltaSec) {
    if (bonusCooldown > 0) {
        bonusCooldown -= deltaSec;
        if (bonusCooldown <= 0) {
            // активируем бонус
            bonusActive = true;
            bonusCooldown = 0;
            document.getElementById('bonusTimer').innerText = "АКТИВЕН!";
            // бонус работает 5 секунд
            setTimeout(() => {
                bonusActive = false;
                bonusCooldown = 30;  // следующий через 30 сек
                document.getElementById('bonusTimer').innerText = Math.ceil(bonusCooldown);
            }, 5000);
        } else {
            if (!bonusActive) {
                document.getElementById('bonusTimer').innerText = Math.ceil(bonusCooldown);
            }
        }
    }
}

// === 8. ОБНОВЛЕНИЕ ЦИФР НА ЭКРАНЕ ===
function updateUI() {
    document.getElementById('scoreDisplay').innerText = score;
    let hearts = '';
    for (let i = 0; i < lives; i++) hearts += '❤️ ';
    for (let i = lives; i < 3; i++) hearts += '🖤 ';
    document.getElementById('livesDisplay').innerText = hearts;
}

// === 9. ГЛАВНЫЙ ИГРОВОЙ ЦИКЛ ===
let lastFrameTime = 0;
let lastBonusTime = Date.now() / 1000;

function gameLoop(nowMs) {
    let nowSec = Date.now() / 1000;
    let deltaSec = Math.min(0.1, nowSec - (lastBonusTime || nowSec));
    
    if (gameRunning) {
        updateGame();
        updateBonusTimer(deltaSec);
    }
    
    draw();
    
    lastBonusTime = nowSec;
    requestAnimationFrame(gameLoop);
}

// === 10. НОВАЯ ИГРА ===
function resetGame() {
    gameRunning = true;
    score = 0;
    lives = 3;
    meteors = [];
    bonusActive = false;
    bonusCooldown = 30;
    updateUI();
    // сразу пару метеоритов для начала
    for (let i = 0; i < 3; i++) {
        spawnMeteor();
    }
}

document.getElementById('resetBtn').addEventListener('click', () => {
    resetGame();
});

// СТАРТ!
resetGame();
requestAnimationFrame(gameLoop);