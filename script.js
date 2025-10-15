
const ROWS = 9;
const COLS = 9;
const BOMBS = 10;


let grid; // Матриця, що зберігає логіку поля (0-8: число, -1: бомба)
let htmlGrid; 
let isGameOver = false;
let cellsToClear; // Кількість клітинок без бомб, які потрібно відкрити для перемоги
let timerInterval;
let timeElapsed = 0;


const gridContainer = document.getElementById('grid');
const resetButton = document.getElementById('reset-button');
const bombCountDisplay = document.getElementById('bomb-count');
const timerDisplay = document.getElementById('timer');
const messageDisplay = document.getElementById('message');


/**
 * Ініціалізує нову гру: скидає стан, створює поле.
 */
function initGame() {
    isGameOver = false;
    timeElapsed = 0;
    cellsToClear = ROWS * COLS - BOMBS;
    
    clearInterval(timerInterval);
    timerInterval = setInterval(updateTimer, 1000); // Запускаємо таймер
    
    messageDisplay.classList.add('hidden');
    messageDisplay.classList.remove('win', 'lose');
    
    // Створення логічної матриці (grid) та її заповнення
    createGrid();
    placeBombs();
    calculateNumbers();
    
    // Відображення HTML-поля
    renderGrid();
    
    // Оновлення лічильника бомб
    bombCountDisplay.textContent = `Бомби: ${BOMBS}`;
    timerDisplay.textContent = `Час: 0`;
}

/**
 * Створює матрицю-масив для зберігання стану поля.
 */
function createGrid() {
    grid = Array(ROWS).fill(0).map(() => Array(COLS).fill(0));
    gridContainer.style.gridTemplateColumns = `repeat(${COLS}, 1fr)`;
    gridContainer.style.gridTemplateRows = `repeat(${ROWS}, 1fr)`;
}

/**
 * Випадково розміщує бомби (-1) у матриці.
 */
function placeBombs() {
    let bombsPlaced = 0;
    while (bombsPlaced < BOMBS) {
        const r = Math.floor(Math.random() * ROWS);
        const c = Math.floor(Math.random() * COLS);
        
        if (grid[r][c] !== -1) {
            grid[r][c] = -1; // -1 означає БОМБА
            bombsPlaced++;
        }
    }
}

/**
 * Обчислює числа (кількість сусідніх бомб) для кожної клітинки.
 */
function calculateNumbers() {
    for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
            if (grid[r][c] === -1) continue; // Це бомба, пропускаємо
            
            let bombCount = 0;
            // Перевіряємо всіх 8 сусідів
            for (let dr = -1; dr <= 1; dr++) {
                for (let dc = -1; dc <= 1; dc++) {
                    // Пропускаємо поточну клітинку
                    if (dr === 0 && dc === 0) continue; 
                    
                    const nr = r + dr;
                    const nc = c + dc;
                    
                    // Перевіряємо, чи сусід у межах поля
                    if (nr >= 0 && nr < ROWS && nc >= 0 && nc < COLS) {
                        if (grid[nr][nc] === -1) {
                            bombCount++;
                        }
                    }
                }
            }
            grid[r][c] = bombCount; // Записуємо кількість бомб
        }
    }
}

/**
 * Створює HTML-елементи клітинок і додає обробники подій.
 */
function renderGrid() {
    gridContainer.innerHTML = ''; // Очищаємо старе поле
    htmlGrid = [];
    
    for (let r = 0; r < ROWS; r++) {
        htmlGrid[r] = [];
        for (let c = 0; c < COLS; c++) {
            const cell = document.createElement('div');
            cell.classList.add('cell');
            cell.dataset.row = r;
            cell.dataset.col = c;
            
            // Лівий клік для відкриття
            cell.addEventListener('click', () => handleCellClick(r, c));
            // Правий клік для прапорця (викликаємо через oncontextmenu)
            cell.addEventListener('contextmenu', (e) => {
                e.preventDefault(); // Забороняємо стандартне контекстне меню
                toggleFlag(cell);
            });
            
            htmlGrid[r][c] = cell;
            gridContainer.appendChild(cell);
        }
    }
}

/**
 * Обробка лівого кліка на клітинці.
 */
function handleCellClick(r, c) {
    if (isGameOver || htmlGrid[r][c].classList.contains('open') || htmlGrid[r][c].classList.contains('flag')) {
        return;
    }

    if (grid[r][c] === -1) {
        // КЛІК НА БОМБУ: ГРА ЗАКІНЧЕНА
        revealCell(r, c);
        gameOver(false); // Програш
    } else if (grid[r][c] > 0) {
        // КЛІК НА ЧИСЛО
        revealCell(r, c);
        checkWin();
    } else {
        // КЛІК НА ПУСТУ КЛІТИНКУ (0)
        floodFill(r, c);
        checkWin();
    }
}

/**
 * Відкриває клітинку, оновлюючи її HTML.
 */
function revealCell(r, c) {
    const cell = htmlGrid[r][c];
    if (cell.classList.contains('open')) return;

    cell.classList.add('open');
    cellsToClear--;

    if (grid[r][c] === -1) {
        cell.classList.add('bomb');
        cell.textContent = '💣';
    } else if (grid[r][c] > 0) {
        cell.textContent = grid[r][c];
        cell.dataset.count = grid[r][c]; // Для стилізації CSS
    } else {
        cell.textContent = ''; // Пуста клітинка
    }
}

/**
 * відкриття при кліку на пусту клітинку (0).
 */
function floodFill(r, c) {
    // Базові перевірки для виходу 
    if (r < 0 || r >= ROWS || c < 0 || c >= COLS) return; // Вийшли за межі
    const cell = htmlGrid[r][c];
    if (cell.classList.contains('open') || cell.classList.contains('flag')) return; // Вже відкрита або прапорець

    revealCell(r, c);

    if (grid[r][c] > 0) return; // Зупиняємося на клітинці з числом

    for (let dr = -1; dr <= 1; dr++) {
        for (let dc = -1; dc <= 1; dc++) {
            if (dr === 0 && dc === 0) continue;
            floodFill(r + dr, c + dc);
        }
    }
}

/**
 * Встановлення/зняття прапорця правим кліком.
 */
function toggleFlag(cell) {
    if (isGameOver || cell.classList.contains('open')) {
        return;
    }
    cell.classList.toggle('flag');
}

/**
 * Перевірка умови виграшу.
 */
function checkWin() {
    if (cellsToClear === 0) {
        gameOver(true); // Перемога
    }
}

/**
 * Завершує гру і відображає результат.
 */
function gameOver(isWin) {
    isGameOver = true;
    clearInterval(timerInterval); // Зупиняємо таймер

    if (isWin) {
        messageDisplay.textContent = '🎉 ПЕРЕМОГАААААА! 🎉';
        messageDisplay.classList.add('win');
    } else {
        messageDisplay.textContent = '💥 БУМ! Ви програли. 💥';
        messageDisplay.classList.add('lose');
        
        // Відкриваємо всі бомби
        for (let r = 0; r < ROWS; r++) {
            for (let c = 0; c < COLS; c++) {
                if (grid[r][c] === -1) {
                    htmlGrid[r][c].classList.add('bomb');
                    htmlGrid[r][c].textContent = '💣';
                }
            }
        }
    }
    messageDisplay.classList.remove('hidden');
}

/**
 * Оновлює таймер.
 */
function updateTimer() {
    if (!isGameOver) {
        timeElapsed++;
        timerDisplay.textContent = `Час: ${timeElapsed}`;
    }
}

// Обробник для кнопки перезапуску
resetButton.addEventListener('click', initGame);

// Початок першої гри
initGame();