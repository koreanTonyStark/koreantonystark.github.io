(() => {
  const canvas = document.querySelector('#snake-canvas');
  const scoreNode = document.querySelector('#score');
  const highScoreNode = document.querySelector('#high-score');
  const messageNode = document.querySelector('#game-message');
  const startButton = document.querySelector('#start-game');
  const pauseButton = document.querySelector('#pause-game');
  const restartButton = document.querySelector('#restart-game');

  if (!canvas || !scoreNode || !highScoreNode || !messageNode) return;

  const context = canvas.getContext('2d');
  const cells = 20;
  const cellSize = canvas.width / cells;
  let snake;
  let food;
  let direction;
  let queuedDirection;
  let score = 0;
  let timer = null;
  let paused = false;
  let gameOver = false;
  let highScore = Number(localStorage.getItem('snake-high-score') || 0);
  let enemies = [];
  let enemyTick = 0;

  const samePosition = (a, b) => a.x === b.x && a.y === b.y;

  function placeFood() {
    do {
      food = { x: Math.floor(Math.random() * cells), y: Math.floor(Math.random() * cells) };
    } while (snake.some((segment) => samePosition(segment, food)));
  }

  function placeEnemies() {
    enemies = [];
    while (enemies.length < 5) {
      const candidate = { x: Math.floor(Math.random() * cells), y: Math.floor(Math.random() * cells) };
      const farEnough = Math.abs(candidate.x - snake[0].x) + Math.abs(candidate.y - snake[0].y) > 4;
      if (farEnough && !snake.some((segment) => samePosition(segment, candidate)) && !enemies.some((enemy) => samePosition(enemy, candidate))) {
        enemies.push(candidate);
      }
    }
  }

  function resetGame() {
    snake = [{ x: 10, y: 10 }, { x: 9, y: 10 }, { x: 8, y: 10 }];
    direction = { x: 1, y: 0 };
    queuedDirection = direction;
    score = 0;
    paused = false;
    gameOver = false;
    placeFood();
    enemyTick = 0;
    placeEnemies();
    updateStatus('시작을 눌러 플레이');
    draw();
  }

  function updateStatus(message) {
    scoreNode.textContent = String(score);
    highScoreNode.textContent = String(highScore);
    messageNode.textContent = message;
  }

  function draw() {
    context.fillStyle = '#05080c';
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.strokeStyle = 'rgba(255, 179, 71, .08)';
    for (let i = 1; i < cells; i += 1) {
      context.beginPath();
      context.moveTo(i * cellSize, 0);
      context.lineTo(i * cellSize, canvas.height);
      context.moveTo(0, i * cellSize);
      context.lineTo(canvas.width, i * cellSize);
      context.stroke();
    }
    context.fillStyle = '#ffb347';
    context.fillRect(food.x * cellSize + 2, food.y * cellSize + 2, cellSize - 4, cellSize - 4);
    snake.forEach((segment, index) => {
      context.fillStyle = index === 0 ? '#ef3e36' : '#d9e4ef';
      context.fillRect(segment.x * cellSize + 2, segment.y * cellSize + 2, cellSize - 4, cellSize - 4);
    });
    context.fillStyle = '#7c5cff';
    enemies.forEach((enemy) => context.fillRect(enemy.x * cellSize + 3, enemy.y * cellSize + 3, cellSize - 6, cellSize - 6));
  }

  function endGame(message = '게임 오버 — 재시작 가능') {
    gameOver = true;
    clearInterval(timer);
    timer = null;
    updateStatus(message);
  }

  function moveEnemies() {
    enemyTick += 1;
    if (enemyTick % 2 !== 0) return;
    const directions = [{ x: 0, y: -1 }, { x: 0, y: 1 }, { x: -1, y: 0 }, { x: 1, y: 0 }];
    enemies = enemies.map((enemy, index) => {
      const options = directions
        .sort(() => Math.random() - 0.5)
        .map((step) => ({ x: enemy.x + step.x, y: enemy.y + step.y }))
        .filter((candidate) => candidate.x >= 0 && candidate.x < cells && candidate.y >= 0 && candidate.y < cells)
        .filter((candidate) => !samePosition(candidate, snake[0]))
        .filter((candidate) => !snake.slice(1).some((segment) => samePosition(segment, candidate)))
        .filter((candidate) => !enemies.slice(0, index).some((other) => samePosition(other, candidate)));
      return options[0] || enemy;
    });
  }

  function tick() {
    if (paused || gameOver) return;
    direction = queuedDirection;
    const head = { x: snake[0].x + direction.x, y: snake[0].y + direction.y };
    if (head.x < 0 || head.x >= cells || head.y < 0 || head.y >= cells || snake.some((segment) => samePosition(segment, head))) {
      endGame();
      return;
    }
    snake.unshift(head);
    if (samePosition(head, food)) {
      score += 1;
      if (score > highScore) {
        highScore = score;
        localStorage.setItem('snake-high-score', String(highScore));
      }
      placeFood();
    } else {
      snake.pop();
    }
    moveEnemies();
    if (enemies.some((enemy) => samePosition(head, enemy))) {
      endGame('적 충돌 — 재시작 가능');
      return;
    }
    updateStatus(paused ? '일시정지' : '플레이 중');
    draw();
  }

  function startGame() {
    if (timer !== null) return;
    if (gameOver) resetGame();
    paused = false;
    updateStatus('플레이 중');
    timer = setInterval(tick, 120);
  }

  function setDirection(next) {
    if (next.x + queuedDirection.x === 0 && next.y + queuedDirection.y === 0) return;
    queuedDirection = next;
  }

  const directionMap = {
    up: { x: 0, y: -1 }, down: { x: 0, y: 1 },
    left: { x: -1, y: 0 }, right: { x: 1, y: 0 }
  };
  document.querySelectorAll('[data-direction]').forEach((button) => {
    button.addEventListener('click', () => setDirection(directionMap[button.dataset.direction]));
  });

  let touchStart = null;
  canvas.addEventListener('touchstart', (event) => {
    const touch = event.changedTouches[0];
    touchStart = { x: touch.clientX, y: touch.clientY };
  }, { passive: true });
  canvas.addEventListener('touchend', (event) => {
    if (!touchStart) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStart.x;
    const dy = touch.clientY - touchStart.y;
    touchStart = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) < 18) return;
    if (Math.abs(dx) > Math.abs(dy)) setDirection(dx > 0 ? directionMap.right : directionMap.left);
    else setDirection(dy > 0 ? directionMap.down : directionMap.up);
  }, { passive: true });

  document.addEventListener('keydown', (event) => {
    const keys = {
      ArrowUp: { x: 0, y: -1 }, w: { x: 0, y: -1 },
      ArrowDown: { x: 0, y: 1 }, s: { x: 0, y: 1 },
      ArrowLeft: { x: -1, y: 0 }, a: { x: -1, y: 0 },
      ArrowRight: { x: 1, y: 0 }, d: { x: 1, y: 0 }
    };
    const next = keys[event.key] || keys[event.key.toLowerCase()];
    if (next) {
      event.preventDefault();
      setDirection(next);
    }
  });

  startButton?.addEventListener('click', startGame);
  restartButton?.addEventListener('click', () => { if (timer !== null) clearInterval(timer); timer = null; resetGame(); });
  pauseButton?.addEventListener('click', () => {
    if (timer === null || gameOver) return;
    paused = !paused;
    updateStatus(paused ? '일시정지' : '플레이 중');
  });

  highScoreNode.textContent = String(highScore);
  resetGame();
})();
