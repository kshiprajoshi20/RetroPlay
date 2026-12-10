
const canvas = document.getElementById("gameCanvas");
const ctx = canvas.getContext("2d");

const gameScreen = document.getElementById("gameScreen");
const gameTitle = document.getElementById("gameTitle");
const scoreDisplay = document.getElementById("score");
const levelDisplay = document.getElementById("level");
const livesDisplay = document.getElementById("lives");
const maxLevelDisplay = document.getElementById("maxLevel");
const instructions = document.getElementById("instructions");

const PIXEL_LEVELS = 10;
const SNAKE_LEVELS = 10;

const keys = {};
let currentGame = "";
let score = 0;
let level = 1;
let lives = 3;
let gameOver = false;
let animationId = null;
let lastTime = 0;
let jumpWasPressed = false;
// =====================================
// JOYSTICK SUPPORT
// =====================================

let serialPort = null;

async function connectArduino() {

    try {

        serialPort = await navigator.serial.requestPort();

        await serialPort.open({
            baudRate: 9600
        });

        document.getElementById("connectJoystick").textContent =
            "✅ CONNECTED";

        const decoder = new TextDecoderStream();

        serialPort.readable.pipeTo(decoder.writable);

        const reader =
            decoder.readable.getReader();

        while (true) {

            const { value, done } =
                await reader.read();

            if (done) break;

            const command =
                value.trim();

            if (command === "LEFT") {

                keys.left = true;
                keys.right = false;

                if (currentGame === "snake") {
                    setSnakeDirection("left");
                }

            }

            else if (command === "RIGHT") {

                keys.right = true;
                keys.left = false;

                if (currentGame === "snake") {
                    setSnakeDirection("right");
                }

            }

            else if (command === "UP") {

                keys.up = true;

                if (currentGame === "snake") {
                    setSnakeDirection("up");
                }

            }

            else if (command === "DOWN") {

                if (currentGame === "snake") {
                    setSnakeDirection("down");
                }

            }

            else if (command === "CENTER") {

                keys.left = false;
                keys.right = false;
                keys.up = false;

            }

        }

    }

    catch (error) {

        console.error(error);

    }

}


// =====================================
// ORIGINAL RETRO MUSIC SYSTEM
// =====================================

let audioContext = null;
let musicTimer = null;
let musicEnabled = true;
let musicStep = 0;

const pixelMelody = [
    523, 659, 784, 659,
    587, 698, 880, 698,
    523, 659, 784, 1047,
    880, 784, 659, 587
];

const snakeMelody = [
    392, 494, 587, 494,
    440, 523, 659, 523,
    349, 440, 523, 440,
    392, 494, 587, 659
];

function setupAudio() {
    if (!audioContext) {
        audioContext = new (
            window.AudioContext || window.webkitAudioContext
        )();
    }

    if (audioContext.state === "suspended") {
        audioContext.resume();
    }
}

function playTone(frequency, duration = 0.12, volume = 0.04, type = "square") {
    if (!audioContext || !musicEnabled) return;

    const oscillator = audioContext.createOscillator();
    const gain = audioContext.createGain();

    oscillator.type = type;
    oscillator.frequency.setValueAtTime(
        frequency,
        audioContext.currentTime
    );

    gain.gain.setValueAtTime(0.001, audioContext.currentTime);
    gain.gain.linearRampToValueAtTime(
        volume,
        audioContext.currentTime + 0.015
    );
    gain.gain.exponentialRampToValueAtTime(
        0.001,
        audioContext.currentTime + duration
    );

    oscillator.connect(gain);
    gain.connect(audioContext.destination);

    oscillator.start();
    oscillator.stop(audioContext.currentTime + duration);
}

function startMusic() {
    stopMusic();

    if (!musicEnabled) return;

    setupAudio();
    musicStep = 0;

    const melody = currentGame === "pixel"
        ? pixelMelody
        : snakeMelody;

    const interval = currentGame === "pixel" ? 190 : 155;

    musicTimer = setInterval(() => {
        if (!musicEnabled || gameOver) return;

        const note = melody[musicStep % melody.length];

        if (currentGame === "pixel") {
            // Cheerful platform-game melody
            playTone(note, 0.17, 0.035, "square");

            if (musicStep % 4 === 0) {
                playTone(note / 2, 0.25, 0.025, "triangle");
            }
        } else {
            // Catchy electronic snake-game melody
            playTone(note, 0.13, 0.035, "triangle");

            if (musicStep % 2 === 0) {
                playTone(note / 2, 0.18, 0.025, "square");
            }
        }

        musicStep++;
    }, interval);
}

function stopMusic() {
    if (musicTimer) {
        clearInterval(musicTimer);
        musicTimer = null;
    }
}

function playJumpSound() {
    playTone(660, 0.08, 0.075, "square");

    setTimeout(() => {
        playTone(880, 0.10, 0.06, "square");
    }, 65);
}

function playCoinSound() {
    playTone(880, 0.08, 0.07, "sine");

    setTimeout(() => {
        playTone(1175, 0.10, 0.06, "sine");
    }, 70);
}

function playSnakeFoodSound() {
    playTone(660, 0.08, 0.07, "square");

    setTimeout(() => {
        playTone(990, 0.10, 0.06, "square");
    }, 70);
}

// Music button
const musicButton = document.createElement("button");

musicButton.textContent = "♫ MUSIC: ON";

musicButton.style.cssText = `
    display: block;
    margin: 10px auto;
    padding: 10px 18px;
    background: #17172e;
    color: #00ffcc;
    border: 2px solid #00ffcc;
    border-radius: 8px;
    font-family: monospace;
    font-size: 14px;
    cursor: pointer;
`;

gameScreen.insertBefore(musicButton, gameScreen.firstChild);

musicButton.addEventListener("click", () => {
    musicEnabled = !musicEnabled;

    musicButton.textContent = musicEnabled
        ? "♫ MUSIC: ON"
        : "♫ MUSIC: OFF";

    if (musicEnabled && currentGame && !gameOver) {
        startMusic();
    } else {
        stopMusic();
    }
});

// =====================================
// PIXEL ADVENTURE VARIABLES
// =====================================

let player = {};
let platforms = [];
let coins = [];
let enemies = [];
let boss = null;
let cameraX = 0;
let worldWidth = 800;
let flagX = 760;

// =====================================
// SNAKE VARIABLES
// =====================================

const CELL = 20;

let snake = [];
let food = {};
let direction = "right";
let nextDirection = "right";
let snakeObstacles = [];
let foodEaten = 0;
let foodTarget = 5;
let snakeTimer = 0;
let snakeSpeed = 150;

// =====================================
// KEYBOARD CONTROLS
// =====================================

window.addEventListener("keydown", event => {
    keys[event.code] = true;

    if ([
        "Space",
        "ArrowUp",
        "ArrowDown",
        "ArrowLeft",
        "ArrowRight"
    ].includes(event.code)) {
        event.preventDefault();
    }

    if (currentGame === "snake") {
        if (event.code === "ArrowUp" || event.code === "KeyW")
            setSnakeDirection("up");

        if (event.code === "ArrowDown" || event.code === "KeyS")
            setSnakeDirection("down");

        if (event.code === "ArrowLeft" || event.code === "KeyA")
            setSnakeDirection("left");

        if (event.code === "ArrowRight" || event.code === "KeyD")
            setSnakeDirection("right");
    }
});

window.addEventListener("keyup", event => {
    keys[event.code] = false;
});

function setSnakeDirection(newDirection) {
    const opposite = {
        up: "down",
        down: "up",
        left: "right",
        right: "left"
    };

    if (opposite[direction] !== newDirection) {
        nextDirection = newDirection;
    }
}

// =====================================
// MOBILE TOUCH CONTROLS
// =====================================

document.querySelectorAll(".touch-btn").forEach(button => {
    const control = button.dataset.control;

    button.addEventListener("pointerdown", event => {
        event.preventDefault();

        keys[control] = true;
        button.setPointerCapture(event.pointerId);

        if (currentGame === "snake") {
            if (control === "up" || control === "jump")
                setSnakeDirection("up");

            if (control === "down")
                setSnakeDirection("down");

            if (control === "left")
                setSnakeDirection("left");

            if (control === "right")
                setSnakeDirection("right");
        }
    });

    function release(event) {
        event.preventDefault();
        keys[control] = false;
    }

    button.addEventListener("pointerup", release);
    button.addEventListener("pointercancel", release);

    button.addEventListener("lostpointercapture", () => {
        keys[control] = false;
    });
});

// =====================================
// GAME SELECTION
// =====================================

document.querySelectorAll(".play-btn").forEach(button => {
    button.addEventListener("click", () => {
        currentGame = button.dataset.game;

        document.querySelector(".navbar").style.display = "none";
        document.querySelector(".hero").style.display = "none";
        document.querySelector(".games-section").style.display = "none";
        document.querySelector("footer").style.display = "none";

        gameScreen.style.display = "block";

        startGame();

        window.scrollTo(0, 0);
    });
});

// =====================================
// BACK BUTTON
// =====================================

document.getElementById("backButton").addEventListener("click", () => {
    stopGame();

    gameScreen.style.display = "none";

    document.querySelector(".navbar").style.display = "flex";
    document.querySelector(".hero").style.display = "block";
    document.querySelector(".games-section").style.display = "block";
    document.querySelector("footer").style.display = "block";

    window.scrollTo(0, 0);
});

document.getElementById("restartButton").addEventListener("click", startGame);
document
.getElementById("connectJoystick")
.addEventListener(
    "click",
    connectArduino
);

function stopGame() {
    cancelAnimationFrame(animationId);
    stopMusic();
}

// =====================================
// UPDATE SCORE AND LEVEL
// =====================================

function updateInfo() {
    scoreDisplay.textContent = score;
    levelDisplay.textContent = level;
    livesDisplay.textContent = lives;

    maxLevelDisplay.textContent =
        currentGame === "pixel" ? PIXEL_LEVELS : SNAKE_LEVELS;
}

// =====================================
// START GAME
// =====================================

function startGame() {
    stopGame();

    score = 0;
    level = 1;
    lives = 3;
    gameOver = false;
    boss = null;
    cameraX = 0;
    jumpWasPressed = false;

    Object.keys(keys).forEach(key => {
        keys[key] = false;
    });

    if (currentGame === "pixel") {
        gameTitle.textContent = "PIXEL ADVENTURE";
        instructions.textContent = "ARROWS = MOVE | SPACE = JUMP";

        setupPixelLevel();
    } else {
        gameTitle.textContent = "SNAKE EATS";
        instructions.textContent = "USE ARROW KEYS OR WASD TO MOVE";

        setupSnakeLevel();
    }

    updateInfo();

    // Start the selected game's music
    if (musicEnabled) {
        startMusic();
    }

    lastTime = performance.now();
    animationId = requestAnimationFrame(gameLoop);
}

// =====================================
// PIXEL ADVENTURE
// =====================================

function setupPixelLevel() {
    cameraX = 0;
    worldWidth = level === 10 ? 800 : 2600;

    player = {
        x: 35,
        y: 340,
        w: 28,
        h: 35,
        vx: 0,
        vy: 0,
        onGround: false,
        invulnerable: 0
    };

    platforms = [
        { x: 0, y: 405, w: worldWidth, h: 45 }
    ];

    coins = [];
    enemies = [];

    if (level < 10) {
        const heights = [330, 285, 340, 300, 255, 325];

        for (let i = 0; i < 12; i++) {
            const x = 190 + i * 185;
            const y = heights[(i + level) % heights.length];
            const w = 90 + (i % 3) * 12;

            platforms.push({
                x,
                y,
                w,
                h: 15
            });

            if (i % 2 === 0) {
                coins.push({
                    x: x + w / 2,
                    y: y - 32,
                    collected: false
                });
            }
        }

        for (let i = 0; i < 8; i++) {
            coins.push({
                x: 120 + i * 300,
                y: 355 - (i % 2) * 35,
                collected: false
            });
        }

        // Monsters
        for (let i = 0; i < 3 + level; i++) {
            enemies.push({
                x: 360 + i * Math.floor(2100 / (3 + level)),
                y: 377,
                w: 27,
                h: 28
            });
        }

        flagX = worldWidth - 75;
        boss = null;

    } else {
        // FINAL BOSS LEVEL
        platforms = [
            { x: 0, y: 405, w: 800, h: 45 },
            { x: 110, y: 325, w: 100, h: 15 },
            { x: 340, y: 285, w: 120, h: 15 },
            { x: 590, y: 325, w: 100, h: 15 }
        ];

        boss = {
            x: 590,
            y: 345,
            w: 105,
            h: 60,
            vx: 2.2,
            health: 5,
            maxHealth: 5
        };

        flagX = 10000;

        instructions.textContent =
            "FINAL BOSS! JUMP ON ITS HEAD 5 TIMES!";
    }
}

// =====================================
// UPDATE PIXEL ADVENTURE
// =====================================

function updatePixel(delta) {
    const frame = delta / 16.67;
    const speed = 4 + level * 0.18;

    player.vx = 0;

    if (keys.ArrowRight || keys.KeyD || keys.right) {
        player.vx = speed;
    }

    if (keys.ArrowLeft || keys.KeyA || keys.left) {
        player.vx = -speed;
    }

    const jumpPressed =
        keys.Space ||
        keys.ArrowUp ||
        keys.KeyW ||
        keys.jump ||
        keys.up;

    if (jumpPressed && !jumpWasPressed && player.onGround) {
        player.vy = -12.5;
        player.onGround = false;

        playJumpSound();
    }

    jumpWasPressed = jumpPressed;

    player.x += player.vx * frame;
    player.vy += 0.55 * frame;
    player.y += player.vy * frame;

    player.x = Math.max(
        0,
        Math.min(worldWidth - player.w, player.x)
    );

    // Camera follows player
    cameraX = Math.max(
        0,
        Math.min(worldWidth - 800, player.x - 250)
    );

    player.onGround = false;

    // Platform collision
    platforms.forEach(p => {
        if (
            player.x + player.w > p.x &&
            player.x < p.x + p.w &&
            player.y + player.h >= p.y &&
            player.y + player.h <= p.y + p.h + 12 &&
            player.vy >= 0
        ) {
            player.y = p.y - player.h;
            player.vy = 0;
            player.onGround = true;
        }
    });

    // Coin collection
    coins.forEach(coin => {
        if (
            !coin.collected &&
            player.x < coin.x + 12 &&
            player.x + player.w > coin.x - 12 &&
            player.y < coin.y + 12 &&
            player.y + player.h > coin.y - 12
        ) {
            coin.collected = true;
            score += 10;

            playCoinSound();
            updateInfo();
        }
    });

    // MONSTERS CHASE PLAYER
    enemies.forEach(enemy => {
        const monsterSpeed = 0.8 + level * 0.12;
        const distance = player.x - enemy.x;

        if (Math.abs(distance) < 500 && Math.abs(distance) > 2) {
            enemy.x += Math.sign(distance) * monsterSpeed * frame;
        }

        enemy.x = Math.max(
            0,
            Math.min(worldWidth - enemy.w, enemy.x)
        );

        if (
            player.invulnerable <= 0 &&
            collide(player, enemy)
        ) {
            losePixelLife();
        }
    });

    // FINAL BOSS
    if (boss) {
        boss.x += boss.vx * frame;

        if (boss.x < 470) {
            boss.x = 470;
            boss.vx = Math.abs(boss.vx);
        }

        if (boss.x + boss.w > 770) {
            boss.x = 770 - boss.w;
            boss.vx = -Math.abs(boss.vx);
        }

        const horizontal =
            player.x + player.w > boss.x + 8 &&
            player.x < boss.x + boss.w - 8;

        if (
            horizontal &&
            player.vy > 0 &&
            player.y + player.h >= boss.y &&
            player.y + player.h <= boss.y + 20
        ) {
            boss.health--;

            player.y = boss.y - player.h;
            player.vy = -10;

            score += 50;
            updateInfo();

            if (boss.health <= 0) {
                finishGame(true);
            }

        } else if (
            player.invulnerable <= 0 &&
            collide(player, boss)
        ) {
            losePixelLife();
        }
    }

    if (player.invulnerable > 0) {
        player.invulnerable -= frame;
    }

    if (player.y > 460) {
        losePixelLife();
    }

    if (!boss && player.x + player.w >= flagX) {
        nextLevel();
    }
}

function losePixelLife() {
    if (player.invulnerable > 0 || gameOver) return;

    lives--;
    updateInfo();

    if (lives <= 0) {
        finishGame(false);
        return;
    }

    player.invulnerable = 90;
    player.x = 35;
    player.y = 340;
    player.vy = 0;

    cameraX = 0;
}

// =====================================
// SNAKE EATS - 10 LEVELS
// =====================================

function setupSnakeLevel() {
    snake = [
        { x: 10, y: 10 },
        { x: 9, y: 10 },
        { x: 8, y: 10 }
    ];

    direction = "right";
    nextDirection = "right";

    foodEaten = 0;
    foodTarget = 5 + level;

    snakeSpeed = Math.max(
        65,
        150 - (level - 1) * 9
    );

    snakeTimer = 0;
    snakeObstacles = [];

    if (level >= 3) {
        for (let i = 0; i < level - 1; i++) {
            const x = 5 + (i * 7) % 30;
            const y = 4 + (i * 5) % 14;

            if (!(x >= 8 && x <= 12 && y === 10)) {
                snakeObstacles.push({ x, y });
            }
        }
    }

    placeFood();
}

function placeFood() {
    let position;
    let attempts = 0;

    do {
        position = {
            x: Math.floor(Math.random() * 38) + 1,
            y: Math.floor(Math.random() * 20) + 1
        };

        attempts++;

    } while (
        attempts < 1000 &&
        (
            snake.some(s =>
                s.x === position.x &&
                s.y === position.y
            ) ||
            snakeObstacles.some(o =>
                o.x === position.x &&
                o.y === position.y
            )
        )
    );

    food = position;
}

// =====================================
// UPDATE SNAKE
// =====================================

function updateSnake(delta) {
    snakeTimer += delta;

    if (snakeTimer < snakeSpeed) return;

    snakeTimer = 0;
    direction = nextDirection;

    const head = { ...snake[0] };

    if (direction === "up") head.y--;
    if (direction === "down") head.y++;
    if (direction === "left") head.x--;
    if (direction === "right") head.x++;

    // Wall collision
    if (
        head.x < 0 ||
        head.x >= 40 ||
        head.y < 0 ||
        head.y >= 22
    ) {
        loseSnakeLife();
        return;
    }

    const eating =
        head.x === food.x &&
        head.y === food.y;

    const bodyToCheck = eating
        ? snake
        : snake.slice(0, -1);

    // Body collision
    if (bodyToCheck.some(part =>
        part.x === head.x &&
        part.y === head.y
    )) {
        loseSnakeLife();
        return;
    }

    // Obstacle collision
    if (snakeObstacles.some(o =>
        o.x === head.x &&
        o.y === head.y
    )) {
        loseSnakeLife();
        return;
    }

    snake.unshift(head);

    if (eating) {
        score += 10;
        foodEaten++;

        playSnakeFoodSound();
        updateInfo();

        if (foodEaten >= foodTarget) {
            if (level === SNAKE_LEVELS) {
                finishGame(true);
            } else {
                level++;
                setupSnakeLevel();
                updateInfo();
            }

            return;
        }

        placeFood();

    } else {
        snake.pop();
    }
}

function loseSnakeLife() {
    lives--;
    updateInfo();

    if (lives <= 0) {
        finishGame(false);
    } else {
        setupSnakeLevel();
    }
}

// =====================================
// COMMON FUNCTIONS
// =====================================

function collide(a, b) {
    return (
        a.x < b.x + b.w &&
        a.x + a.w > b.x &&
        a.y < b.y + b.h &&
        a.y + a.h > b.y
    );
}

function nextLevel() {
    if (level >= PIXEL_LEVELS) {
        finishGame(true);
        return;
    }

    level++;
    setupPixelLevel();
    updateInfo();
}

function finishGame(won) {
    if (gameOver) return;

    gameOver = true;
    stopMusic();

    instructions.textContent = won
        ? "CONGRATULATIONS! YOU COMPLETED ALL 10 LEVELS!"
        : "GAME OVER! PRESS RESTART TO TRY AGAIN.";
}

// =====================================
// DRAW PIXEL ADVENTURE
// =====================================

function drawPixel() {
    const backgrounds = [
        "#5c2a8a", "#1b5b72", "#145c48", "#682d68",
        "#173f7b", "#713b28", "#244c65", "#4b286b",
        "#245b4d", "#38205e"
    ];

    ctx.fillStyle = backgrounds[level - 1];
    ctx.fillRect(0, 0, 800, 450);

    ctx.fillStyle = "#ffffff";

    for (let i = 0; i < 35; i++) {
        ctx.fillRect(
            (i * 83) % 800,
            (i * 47) % 200,
            3,
            3
        );
    }

    // Platforms
    platforms.forEach(p => {
        const x = p.x - cameraX;

        if (x + p.w < 0 || x > 800) return;

        ctx.fillStyle = "#32d47b";
        ctx.fillRect(x, p.y, p.w, p.h);

        ctx.fillStyle = "#79411f";
        ctx.fillRect(x, p.y + 5, p.w, p.h);
    });

    // Coins
    coins.forEach(coin => {
        if (!coin.collected) {
            ctx.fillStyle = "#ffe600";

            ctx.beginPath();
            ctx.arc(
                coin.x - cameraX,
                coin.y,
                10,
                0,
                Math.PI * 2
            );

            ctx.fill();
        }
    });

    // Monsters
    enemies.forEach(enemy => {
        drawMonster({
            ...enemy,
            x: enemy.x - cameraX
        });
    });

    // Boss or flag
    if (boss) {
        drawPixelBoss();
    } else {
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(flagX - cameraX, 100, 5, 305);

        ctx.fillStyle = "#ffe600";
        ctx.fillRect(flagX - cameraX + 5, 100, 40, 28);
    }

    // Player
    if (
        player.invulnerable <= 0 ||
        Math.floor(Date.now() / 100) % 2 === 0
    ) {
        const px = player.x - cameraX;

        ctx.fillStyle = "#ffb347";
        ctx.fillRect(px + 5, player.y, 19, 12);

        ctx.fillStyle = "#ff4081";
        ctx.fillRect(px, player.y + 12, player.w, 15);

        ctx.fillStyle = "#3e9cff";
        ctx.fillRect(px + 3, player.y + 27, 10, 8);
        ctx.fillRect(px + 17, player.y + 27, 10, 8);
    }
}

function drawMonster(enemy) {
    ctx.fillStyle = "#ff5656";
    ctx.fillRect(
        enemy.x,
        enemy.y,
        enemy.w,
        enemy.h
    );

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(enemy.x + 5, enemy.y + 6, 5, 5);
    ctx.fillRect(enemy.x + 18, enemy.y + 6, 5, 5);
}

function drawPixelBoss() {
    ctx.fillStyle = "#9d32dc";
    ctx.fillRect(
        boss.x,
        boss.y,
        boss.w,
        boss.h
    );

    ctx.fillStyle = "#ffe600";
    ctx.fillRect(boss.x + 10, boss.y - 12, 18, 18);
    ctx.fillRect(boss.x + 77, boss.y - 12, 18, 18);

    ctx.fillStyle = "#ffffff";
    ctx.fillRect(boss.x + 20, boss.y + 15, 20, 16);
    ctx.fillRect(boss.x + 65, boss.y + 15, 20, 16);

    ctx.fillStyle = "#ff0080";
    ctx.fillRect(boss.x + 27, boss.y + 20, 8, 8);
    ctx.fillRect(boss.x + 72, boss.y + 20, 8, 8);

    ctx.fillStyle = "#280033";
    ctx.fillRect(boss.x + 35, boss.y + 43, 38, 10);

    drawHealthBar(
        boss.x - 5,
        boss.y - 35,
        boss.w + 10,
        12,
        boss.health,
        boss.maxHealth
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "17px monospace";
    ctx.textAlign = "center";

    ctx.fillText(
        "PIXEL MONSTER",
        boss.x + boss.w / 2,
        boss.y - 43
    );
}

// =====================================
// DRAW SNAKE EATS
// =====================================

function drawSnake() {
    ctx.fillStyle = "#071426";
    ctx.fillRect(0, 0, 800, 450);

    // Grid
    ctx.strokeStyle = "rgba(0,255,200,0.10)";
    ctx.lineWidth = 1;

    for (let x = 0; x <= 800; x += CELL) {
        ctx.beginPath();
        ctx.moveTo(x, 0);
        ctx.lineTo(x, 440);
        ctx.stroke();
    }

    for (let y = 0; y <= 440; y += CELL) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(800, y);
        ctx.stroke();
    }

    // Obstacles
    snakeObstacles.forEach(o => {
        ctx.fillStyle = "#ff3864";

        ctx.fillRect(
            o.x * CELL + 2,
            o.y * CELL + 2,
            CELL - 4,
            CELL - 4
        );
    });

    // Food
    ctx.fillStyle = "#ffe600";
    ctx.beginPath();

    ctx.arc(
        food.x * CELL + 10,
        food.y * CELL + 10,
        8,
        0,
        Math.PI * 2
    );

    ctx.fill();

    // Snake
    snake.forEach((part, index) => {
        ctx.fillStyle = index === 0
            ? "#00ff9d"
            : "#00b879";

        ctx.fillRect(
            part.x * CELL + 1,
            part.y * CELL + 1,
            CELL - 2,
            CELL - 2
        );

        if (index === 0) {
            ctx.fillStyle = "#071426";

            ctx.fillRect(
                part.x * CELL + 5,
                part.y * CELL + 5,
                3,
                3
            );

            ctx.fillRect(
                part.x * CELL + 13,
                part.y * CELL + 5,
                3,
                3
            );
        }
    });

    ctx.fillStyle = "#ffffff";
    ctx.font = "16px monospace";
    ctx.textAlign = "left";

    ctx.fillText(
        "FOOD: " + foodEaten + " / " + foodTarget,
        12,
        435
    );
}

// =====================================
// HEALTH BAR
// =====================================

function drawHealthBar(x, y, width, height, health, maxHealth) {
    ctx.fillStyle = "#333333";
    ctx.fillRect(x, y, width, height);

    ctx.fillStyle = "#39ff14";

    ctx.fillRect(
        x,
        y,
        width * Math.max(0, health / maxHealth),
        height
    );

    ctx.strokeStyle = "#ffffff";
    ctx.strokeRect(x, y, width, height);
}

// =====================================
// GAME OVER SCREEN
// =====================================

function drawOverlay() {
    ctx.fillStyle = "rgba(0,0,0,0.78)";
    ctx.fillRect(0, 0, 800, 450);

    ctx.textAlign = "center";

    ctx.fillStyle = lives > 0
        ? "#39ff14"
        : "#ff5555";

    ctx.font = "30px monospace";

    ctx.fillText(
        lives > 0 ? "YOU WIN!" : "GAME OVER!",
        400,
        190
    );

    ctx.fillStyle = "#ffe600";
    ctx.font = "23px monospace";

    ctx.fillText(
        "FINAL SCORE: " + score,
        400,
        240
    );

    ctx.fillStyle = "#ffffff";
    ctx.font = "20px monospace";

    ctx.fillText(
        "PRESS RESTART TO PLAY AGAIN",
        400,
        285
    );
}

// =====================================
// MAIN GAME LOOP
// =====================================

function draw() {
    if (currentGame === "pixel") {
        drawPixel();
    } else {
        drawSnake();
    }

    if (gameOver) {
        drawOverlay();
    }
}

function gameLoop(timestamp) {
    if (gameOver) {
        draw();
        return;
    }

    const delta = Math.min(timestamp - lastTime, 40);
    lastTime = timestamp;

    if (currentGame === "pixel") {
        updatePixel(delta);
    } else {
        updateSnake(delta);
    }

    draw();

    if (!gameOver) {
        animationId = requestAnimationFrame(gameLoop);
    }
}
