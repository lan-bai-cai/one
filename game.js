// 游戏常量
const CANVAS_WIDTH = 800;
const CANVAS_HEIGHT = 600;
const PLAYER_SIZE = 30;
const ENEMY_SIZE = 25;
const BULLET_SIZE = 5;
const PLAYER_SPEED = 5;
const ENEMY_SPEED = 2;
const BULLET_SPEED = 8;
const ENEMY_SPAWN_RATE = 1000; // 毫秒
const ENEMY_SPAWN_INCREASE = 0.9; // 每级减少10%的生成时间

// 音效对象
let sounds = {
    shoot: createSound("data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA="), // 占位音效
    explosion: createSound("data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA="), // 占位音效
    levelUp: createSound("data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEARKwAAIhYAQACABAAZGF0YQAAAAA=") // 占位音效
};

// 创建音效函数
function createSound(dataUrl) {
    const audio = new Audio(dataUrl);
    audio.volume = 0.3;
    return audio;
}

// 播放音效函数
function playSound(sound) {
    try {
        sound.currentTime = 0;
        sound.play();
    } catch (e) {
        // 忽略播放错误
    }
}

// 游戏状态
let gameState = {
    isPlaying: false,
    isPaused: false,
    score: 0,
    lives: 3,
    level: 1,
    lastEnemySpawn: 0,
    enemySpawnRate: ENEMY_SPAWN_RATE
};

// 游戏对象
let player = {
    x: CANVAS_WIDTH / 2,
    y: CANVAS_HEIGHT / 2,
    width: PLAYER_SIZE,
    height: PLAYER_SIZE,
    speed: PLAYER_SPEED,
    angle: 0
};

let keys = {};
let bullets = [];
let enemies = [];
let explosions = [];

// 画布和上下文
let canvas, ctx;
let mouse = { x: 0, y: 0 };

// 游戏初始化
function init() {
    canvas = document.getElementById('gameCanvas');
    ctx = canvas.getContext('2d');
    
    // 事件监听
    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('keyup', handleKeyUp);
    canvas.addEventListener('mousemove', handleMouseMove);
    canvas.addEventListener('mousedown', handleMouseDown);
    document.getElementById('startBtn').addEventListener('click', startGame);
    
    // 游戏循环
    gameLoop();
    
    // 绘制初始状态
    draw();
}

// 游戏开始
function startGame() {
    // 重置游戏状态
    gameState = {
        isPlaying: true,
        isPaused: false,
        score: 0,
        lives: 3,
        level: 1,
        lastEnemySpawn: 0,
        enemySpawnRate: ENEMY_SPAWN_RATE
    };
    
    // 重置游戏对象
    player = {
        x: CANVAS_WIDTH / 2,
        y: CANVAS_HEIGHT / 2,
        width: PLAYER_SIZE,
        height: PLAYER_SIZE,
        speed: PLAYER_SPEED,
        angle: 0
    };
    
    bullets = [];
    enemies = [];
    explosions = [];
    
    // 更新UI
    updateUI();
    
    // 隐藏开始界面
    document.getElementById('gameOverlay').style.display = 'none';
}

// 游戏结束
function endGame() {
    gameState.isPlaying = false;
    
    // 显示游戏结束界面
    const overlay = document.getElementById('gameOverlay');
    const title = document.getElementById('overlayTitle');
    const text = document.getElementById('overlayText');
    
    title.textContent = '游戏结束';
    text.textContent = `最终分数: ${gameState.score}\n最终等级: ${gameState.level}`;
    overlay.style.display = 'flex';
}

// 事件处理函数
function handleKeyDown(e) {
    keys[e.key.toLowerCase()] = true;
    
    // 空格键暂停/继续
    if (e.key === ' ' && gameState.isPlaying) {
        gameState.isPaused = !gameState.isPaused;
    }
}

function handleKeyUp(e) {
    keys[e.key.toLowerCase()] = false;
}

function handleMouseMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
    
    // 计算玩家朝向鼠标的角度
    player.angle = Math.atan2(mouse.y - player.y, mouse.x - player.x);
}

function handleMouseDown(e) {
    if (gameState.isPlaying && !gameState.isPaused && e.button === 0) {
        fireBullet();
    }
}

// 玩家移动
function movePlayer() {
    if (keys['w'] || keys['arrowup']) {
        player.y = Math.max(0, player.y - player.speed);
    }
    if (keys['s'] || keys['arrowdown']) {
        player.y = Math.min(CANVAS_HEIGHT - player.height, player.y + player.speed);
    }
    if (keys['a'] || keys['arrowleft']) {
        player.x = Math.max(0, player.x - player.speed);
    }
    if (keys['d'] || keys['arrowright']) {
        player.x = Math.min(CANVAS_WIDTH - player.width, player.x + player.speed);
    }
}

// 发射子弹
function fireBullet() {
    const bullet = {
        x: player.x + player.width / 2 - BULLET_SIZE / 2,
        y: player.y + player.height / 2 - BULLET_SIZE / 2,
        width: BULLET_SIZE,
        height: BULLET_SIZE,
        angle: player.angle,
        speed: BULLET_SPEED
    };
    bullets.push(bullet);
    playSound(sounds.shoot);
}

// 生成敌人
function spawnEnemy() {
    const now = Date.now();
    if (now - gameState.lastEnemySpawn > gameState.enemySpawnRate) {
        // 从画布边缘随机位置生成
        const side = Math.floor(Math.random() * 4);
        let x, y;
        
        switch(side) {
            case 0: // 顶部
                x = Math.random() * CANVAS_WIDTH;
                y = -ENEMY_SIZE;
                break;
            case 1: // 右侧
                x = CANVAS_WIDTH;
                y = Math.random() * CANVAS_HEIGHT;
                break;
            case 2: // 底部
                x = Math.random() * CANVAS_WIDTH;
                y = CANVAS_HEIGHT;
                break;
            case 3: // 左侧
                x = -ENEMY_SIZE;
                y = Math.random() * CANVAS_HEIGHT;
                break;
        }
        
        const enemy = {
            x: x,
            y: y,
            width: ENEMY_SIZE,
            height: ENEMY_SIZE,
            speed: ENEMY_SPEED + (gameState.level - 1) * 0.5,
            health: 1 + Math.floor(gameState.level / 3) // 每3级增加1点生命值
        };
        
        enemies.push(enemy);
        gameState.lastEnemySpawn = now;
    }
}

// 移动敌人
function moveEnemies() {
    enemies.forEach(enemy => {
        // 敌人朝向玩家移动
        const angle = Math.atan2(player.y - enemy.y, player.x - enemy.x);
        enemy.x += Math.cos(angle) * enemy.speed;
        enemy.y += Math.sin(angle) * enemy.speed;
    });
}

// 移动子弹
function moveBullets() {
    bullets.forEach(bullet => {
        bullet.x += Math.cos(bullet.angle) * bullet.speed;
        bullet.y += Math.sin(bullet.angle) * bullet.speed;
    });
    
    // 移除超出画布的子弹
    bullets = bullets.filter(bullet => {
        return bullet.x >= 0 && bullet.x <= CANVAS_WIDTH && 
               bullet.y >= 0 && bullet.y <= CANVAS_HEIGHT;
    });
}

// 碰撞检测
function checkCollisions() {
    // 子弹与敌人碰撞
    for (let i = bullets.length - 1; i >= 0; i--) {
        const bullet = bullets[i];
        
        for (let j = enemies.length - 1; j >= 0; j--) {
            const enemy = enemies[j];
            
            if (isColliding(bullet, enemy)) {
                // 减少敌人生命值
                enemy.health--;
                
                if (enemy.health <= 0) {
                    // 敌人死亡，加分
                    gameState.score += 10 * gameState.level;
                    createExplosion(enemy.x + enemy.width / 2, enemy.y + enemy.height / 2);
                    playSound(sounds.explosion);
                    enemies.splice(j, 1);
                    
                    // 检查是否升级
                    if (gameState.score >= gameState.level * 1000) {
                        levelUp();
                    }
                }
                
                // 移除子弹
                bullets.splice(i, 1);
                updateUI();
                break;
            }
        }
    }
    
    // 敌人与玩家碰撞
    for (let i = enemies.length - 1; i >= 0; i--) {
        const enemy = enemies[i];
        
        if (isColliding(player, enemy)) {
            // 玩家失去生命
            gameState.lives--;
            createExplosion(player.x + player.width / 2, player.y + player.height / 2);
            playSound(sounds.explosion);
            enemies.splice(i, 1);
            updateUI();
            
            // 检查游戏结束
            if (gameState.lives <= 0) {
                endGame();
            }
            break;
        }
    }
    
    // 移除超出画布的敌人
    enemies = enemies.filter(enemy => {
        return enemy.x > -ENEMY_SIZE * 2 && enemy.x < CANVAS_WIDTH + ENEMY_SIZE * 2 && 
               enemy.y > -ENEMY_SIZE * 2 && enemy.y < CANVAS_HEIGHT + ENEMY_SIZE * 2;
    });
}

// 碰撞检测辅助函数
function isColliding(rect1, rect2) {
    return rect1.x < rect2.x + rect2.width &&
           rect1.x + rect1.width > rect2.x &&
           rect1.y < rect2.y + rect2.height &&
           rect1.y + rect1.height > rect2.y;
}

// 创建爆炸效果
function createExplosion(x, y) {
    explosions.push({
        x: x,
        y: y,
        radius: 0,
        maxRadius: 40,
        alpha: 1,
        life: 30 // 帧数
    });
}

// 更新爆炸效果
function updateExplosions() {
    explosions.forEach(explosion => {
        explosion.radius += explosion.maxRadius / explosion.life;
        explosion.alpha -= 1 / explosion.life;
        explosion.life--;
    });
    
    // 移除已完成的爆炸
    explosions = explosions.filter(explosion => explosion.life > 0);
}

// 升级
function levelUp() {
    gameState.level++;
    // 增加敌人速度和生成频率
    gameState.enemySpawnRate = Math.max(200, gameState.enemySpawnRate * ENEMY_SPAWN_INCREASE);
    // 恢复一点生命值（最多3点）
    if (gameState.lives < 3) {
        gameState.lives++;
    }
    updateUI();
    playSound(sounds.levelUp);
}

// 更新UI
function updateUI() {
    document.getElementById('score').textContent = gameState.score;
    document.getElementById('lives').textContent = gameState.lives;
    document.getElementById('level').textContent = gameState.level;
}

// 绘制函数
function draw() {
    // 清空画布
    ctx.fillStyle = 'rgba(10, 14, 39, 1)';
    ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
    
    // 绘制星空背景
    drawStars();
    
    // 绘制玩家
    drawPlayer();
    
    // 绘制敌人
    drawEnemies();
    
    // 绘制子弹
    drawBullets();
    
    // 绘制爆炸
    drawExplosions();
    
    // 绘制暂停覆盖层
    if (gameState.isPaused) {
        ctx.fillStyle = 'rgba(0, 0, 0, 0.5)';
        ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
        
        ctx.fillStyle = '#00ffff';
        ctx.font = '48px Arial';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('暂停', CANVAS_WIDTH / 2, CANVAS_HEIGHT / 2);
    }
}

// 绘制星空背景
function drawStars() {
    ctx.fillStyle = '#ffffff';
    for (let i = 0; i < 100; i++) {
        const x = (i * 137.5) % CANVAS_WIDTH;
        const y = (i * 197.5) % CANVAS_HEIGHT;
        const size = Math.random() * 2 + 1;
        ctx.fillRect(x, y, size, size);
    }
}

// 绘制玩家
function drawPlayer() {
    ctx.save();
    
    // 绘制玩家主体（三角形）
    ctx.translate(player.x + player.width / 2, player.y + player.height / 2);
    ctx.rotate(player.angle);
    
    ctx.fillStyle = '#00ffff';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2;
    
    ctx.beginPath();
    ctx.moveTo(0, -player.height / 2);
    ctx.lineTo(player.width / 2, player.height / 2);
    ctx.lineTo(-player.width / 2, player.height / 2);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    
    // 绘制中心发光效果
    ctx.fillStyle = 'rgba(255, 0, 255, 0.8)';
    ctx.beginPath();
    ctx.arc(0, 0, 5, 0, Math.PI * 2);
    ctx.fill();
    
    ctx.restore();
}

// 绘制敌人
function drawEnemies() {
    enemies.forEach(enemy => {
        ctx.fillStyle = '#ff0066';
        ctx.strokeStyle = '#ff66aa';
        ctx.lineWidth = 2;
        
        // 绘制敌人（六边形）
        ctx.beginPath();
        for (let i = 0; i < 6; i++) {
            const angle = (i / 6) * Math.PI * 2;
            const x = enemy.x + enemy.width / 2 + Math.cos(angle) * enemy.width / 2;
            const y = enemy.y + enemy.height / 2 + Math.sin(angle) * enemy.height / 2;
            if (i === 0) {
                ctx.moveTo(x, y);
            } else {
                ctx.lineTo(x, y);
            }
        }
        ctx.closePath();
        ctx.fill();
        ctx.stroke();
        
        // 绘制敌人生命值
        ctx.fillStyle = '#00ff00';
        ctx.fillRect(enemy.x, enemy.y - 5, enemy.width * (enemy.health / (1 + Math.floor(gameState.level / 3))), 3);
    });
}

// 绘制子弹
function drawBullets() {
    ctx.fillStyle = '#ffff00';
    ctx.strokeStyle = '#ffff66';
    ctx.lineWidth = 1;
    
    bullets.forEach(bullet => {
        ctx.beginPath();
        ctx.arc(bullet.x + BULLET_SIZE / 2, bullet.y + BULLET_SIZE / 2, BULLET_SIZE / 2, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
    });
}

// 绘制爆炸
function drawExplosions() {
    explosions.forEach(explosion => {
        ctx.save();
        ctx.globalAlpha = explosion.alpha;
        
        // 绘制爆炸外圈
        const gradient = ctx.createRadialGradient(explosion.x, explosion.y, 0, explosion.x, explosion.y, explosion.radius);
        gradient.addColorStop(0, '#ffff00');
        gradient.addColorStop(0.5, '#ff6600');
        gradient.addColorStop(1, '#ff0000');
        
        ctx.fillStyle = gradient;
        ctx.beginPath();
        ctx.arc(explosion.x, explosion.y, explosion.radius, 0, Math.PI * 2);
        ctx.fill();
        
        ctx.restore();
    });
}

// 游戏主循环
function gameLoop() {
    if (gameState.isPlaying && !gameState.isPaused) {
        // 更新游戏状态
        movePlayer();
        moveEnemies();
        moveBullets();
        updateExplosions();
        
        // 生成敌人
        const now = Date.now();
        if (now - gameState.lastEnemySpawn > gameState.enemySpawnRate) {
            spawnEnemy();
        }
        
        // 检查碰撞
        checkCollisions();
    }
    
    // 绘制游戏
    draw();
    
    // 继续循环
    requestAnimationFrame(gameLoop);
}

// 初始化游戏
window.addEventListener('DOMContentLoaded', init);