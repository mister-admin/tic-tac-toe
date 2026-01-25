let currentLang = 'en';
let isDarkTheme = false;
let gameMode = 'ai';
let playerSymbol = 'X';
let aiSymbol = 'O';
let currentPlayer = 'X';
let board = ['', '', '', '', '', '', '', '', ''];
let gameActive = true;
let scores = { p1: 0, p2: 0, draw: 0 };
let isAITurn = false;
let translations = {};
let languages = [];
let versionInfo = {};
let soundEnabled = true;
let vibrationEnabled = true;
let isInitializing = true;

const winningConditions = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
];

const cells = document.querySelectorAll('.cell');
const statusDisplay = document.getElementById('status');
const statusText = document.getElementById('status-text');

const sounds = {
    win: new Audio('sounds/win.wav'),
    draw: new Audio('sounds/draw.wav'),
    lose: new Audio('sounds/lose.wav'),
    move: new Audio('sounds/move.wav')
};

function playSound(type) {
    if (!soundEnabled) return;
    if (sounds[type]) {
        sounds[type].currentTime = 0;
        sounds[type].play().catch(e => console.log('Audio play failed:', e));
    }
}

function vibrate(pattern) {
    if (!vibrationEnabled || !navigator.vibrate) return;
    navigator.vibrate(pattern);
}

function vibrateClick() {
    vibrate(15);
}

function vibrateWin() {
    vibrate([50, 100, 50, 100, 50]);
}

function vibrateLose() {
    vibrate([100, 50, 100, 50, 200]);
}

function vibrateDraw() {
    vibrate([30, 30, 30]);
}

async function loadJSON(url) {
    try {
        const response = await fetch(url);
        if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
        return await response.json();
    } catch (error) {
        console.error(`Failed to load ${url}:`, error);
        return null;
    }
}

function saveSettings() {
    const settings = {
        lang: currentLang,
        theme: isDarkTheme ? 'dark' : 'light',
        mode: gameMode,
        symbol: playerSymbol,
        scores: scores,
        sound: soundEnabled,
        vibration: vibrationEnabled
    };
    localStorage.setItem('ticTacToeSettings', JSON.stringify(settings));
}

function loadSettings() {
    const saved = localStorage.getItem('ticTacToeSettings');
    if (saved) {
        try {
            const settings = JSON.parse(saved);
            currentLang = settings.lang || currentLang;
            isDarkTheme = settings.theme === 'dark';
            gameMode = settings.mode || gameMode;
            playerSymbol = settings.symbol || playerSymbol;
            aiSymbol = playerSymbol === 'X' ? 'O' : 'X';
            if (settings.scores) scores = settings.scores;
            soundEnabled = settings.sound !== undefined ? settings.sound : true;
            vibrationEnabled = settings.vibration !== undefined ? settings.vibration : true;
            return true;
        } catch (e) {
            console.error('Failed to load settings:', e);
        }
    }
    return false;
}

function detectBrowserSettings() {
    if (loadSettings()) return;
    
    const browserLang = navigator.language || navigator.userLanguage;
    if (browserLang) {
        const langCode = browserLang.split('-')[0].toLowerCase();
        if (languages.find(l => l.code === langCode)) {
            currentLang = langCode;
        }
    }
    
    if (window.matchMedia && window.matchMedia('(prefers-color-scheme: dark)').matches) {
        isDarkTheme = true;
    }
}

async function init() {
    versionInfo = await loadJSON('version.json') || { version: 'v1.0.0 stable', github: 'https://github.com/mister-admin/tic-tac-toe' };
    document.getElementById('version-text').textContent = versionInfo.version;
    if (versionInfo.github) {
        document.querySelector('#github-link a').href = versionInfo.github;
    }

    languages = await loadJSON('lang/languages.json') || [
        { code: 'en', name: 'English', file: 'en.json' },
        { code: 'ru', name: 'Русский', file: 'ru.json' }
    ];

    detectBrowserSettings();
    
    if (isDarkTheme) {
        document.body.classList.add('dark-theme');
    }
    
    const langData = languages.find(l => l.code === currentLang) || languages.find(l => l.code === 'en') || languages[0];
    await loadLanguage(langData.code, false);

    setupControls();
    
    cells.forEach(cell => cell.addEventListener('click', handleCellClick));
    
    updateScoreboard();
    
    if (gameMode === 'ai' && playerSymbol === 'O') {
        isAITurn = true;
        updateStatus();
        setTimeout(() => {
            makeAIMove();
            isAITurn = false;
            isInitializing = false;
        }, 800);
    } else {
        isInitializing = false;
    }
}

async function loadLanguage(langCode, save = true) {
    currentLang = langCode;
    const langData = languages.find(l => l.code === langCode);
    if (langData) {
        translations = await loadJSON(`lang/${langData.file}`) || getDefaultTranslations();
    }
    updateUI();
    if (save) saveSettings();
}

function getDefaultTranslations() {
    return {
        pageTitle: "TTTTGame",
        title: "TTTTGame",
        subtitle: "Tic-Tac-Toe",
        settings: "Settings",
        mode: "Game Mode",
        ai: "vs AI",
        pvp: "1 vs 1",
        yourSymbol: "Your Symbol",
        theme: "Theme",
        light: "Light",
        dark: "Dark",
        language: "Language",
        player: "Player",
        player1: "Player 1",
        player2: "Player 2",
        aiLabel: "AI",
        draw: "Draw",
        yourTurn: "Your turn!",
        player1Turn: "Player 1 turn",
        player2Turn: "Player 2 turn",
        aiTurn: "AI thinking...",
        youWon: "You won!",
        aiWon: "AI won",
        player1Won: "Player 1 won",
        player2Won: "Player 2 won",
        drawGame: "It's a draw!",
        newGame: "New game",
        sound: "Sound",
        vibration: "Vibration",
        on: "On",
        off: "Off"
    };
}

function setupControls() {
    const t = translations;
    
    const modeContainer = document.getElementById('mode-controls');
    modeContainer.innerHTML = `
        <button class="segment-btn ${gameMode === 'ai' ? 'active' : ''}" onclick="setMode('ai'); vibrateClick()" id="btn-ai">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <rect x="2" y="3" width="20" height="14" rx="2" ry="2"></rect>
                <line x1="8" y1="21" x2="16" y2="21"></line>
                <line x1="12" y1="17" x2="12" y2="21"></line>
            </svg>
            <span data-key="ai">${t.ai}</span>
        </button>
        <button class="segment-btn ${gameMode === 'pvp' ? 'active' : ''}" onclick="setMode('pvp'); vibrateClick()" id="btn-pvp">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M17 21v-2a4 4 0 0 0-4-4H5a4 4 0 0 0-4 4v2"></path>
                <circle cx="9" cy="7" r="4"></circle>
                <path d="M23 21v-2a4 4 0 0 0-3-3.87"></path>
                <path d="M16 3.13a4 4 0 0 1 0 7.75"></path>
            </svg>
            <span data-key="pvp">${t.pvp}</span>
        </button>
    `;

    const symbolContainer = document.getElementById('symbol-controls');
    symbolContainer.innerHTML = `
        <button class="segment-btn ${playerSymbol === 'X' ? 'active' : ''}" onclick="setSymbol('X'); vibrateClick()" id="btn-x">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                <line x1="18" y1="6" x2="6" y2="18"></line>
                <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
            <span>X</span>
        </button>
        <button class="segment-btn ${playerSymbol === 'O' ? 'active' : ''}" onclick="setSymbol('O'); vibrateClick()" id="btn-o">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3">
                <circle cx="12" cy="12" r="9"></circle>
            </svg>
            <span>O</span>
        </button>
    `;

    const themeContainer = document.getElementById('theme-controls');
    themeContainer.innerHTML = `
        <button class="segment-btn ${!isDarkTheme ? 'active' : ''}" onclick="setTheme('light'); vibrateClick()" id="btn-light">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <circle cx="12" cy="12" r="5"></circle>
                <line x1="12" y1="1" x2="12" y2="3"></line>
                <line x1="12" y1="21" x2="12" y2="23"></line>
                <line x1="4.22" y1="4.22" x2="5.64" y2="5.64"></line>
                <line x1="18.36" y1="18.36" x2="19.78" y2="19.78"></line>
                <line x1="1" y1="12" x2="3" y2="12"></line>
                <line x1="21" y1="12" x2="23" y2="12"></line>
                <line x1="4.22" y1="19.78" x2="5.64" y2="18.36"></line>
                <line x1="18.36" y1="5.64" x2="19.78" y2="4.22"></line>
            </svg>
            <span data-key="light">${t.light}</span>
        </button>
        <button class="segment-btn ${isDarkTheme ? 'active' : ''}" onclick="setTheme('dark'); vibrateClick()" id="btn-dark">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M21 12.79A9 9 0 1 1 11.21 3 7 7 0 0 0 21 12.79z"></path>
            </svg>
            <span data-key="dark">${t.dark}</span>
        </button>
    `;

    const soundContainer = document.getElementById('sound-controls');
    soundContainer.innerHTML = `
        <button class="segment-btn ${soundEnabled ? 'active' : ''}" onclick="setSound(true); vibrateClick()" id="btn-sound-on">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                <path d="M19.07 4.93a10 10 0 0 1 0 14.14M15.54 8.46a5 5 0 0 1 0 7.07"></path>
            </svg>
            <span data-key="on">${t.on}</span>
        </button>
        <button class="segment-btn ${!soundEnabled ? 'active' : ''}" onclick="setSound(false); vibrateClick()" id="btn-sound-off">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"></polygon>
                <line x1="23" y1="9" x2="17" y2="15"></line>
                <line x1="17" y1="9" x2="23" y2="15"></line>
            </svg>
            <span data-key="off">${t.off}</span>
        </button>
    `;

    const vibrationContainer = document.getElementById('vibration-controls');
    vibrationContainer.innerHTML = `
        <button class="segment-btn ${vibrationEnabled ? 'active' : ''}" onclick="setVibration(true); vibrateClick()" id="btn-vib-on">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2a3 3 0 0 0-3 3v14a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
                <path d="M12 22v-3"></path>
                <path d="M8 8v8"></path>
                <path d="M16 8v8"></path>
                <path d="M4 10v4"></path>
                <path d="M20 10v4"></path>
            </svg>
            <span data-key="on">${t.on}</span>
        </button>
        <button class="segment-btn ${!vibrationEnabled ? 'active' : ''}" onclick="setVibration(false); vibrateClick()" id="btn-vib-off">
            <svg class="icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                <path d="M12 2a3 3 0 0 0-3 3v14a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"></path>
                <path d="M12 22v-3"></path>
                <line x1="1" y1="1" x2="23" y2="23"></line>
            </svg>
            <span data-key="off">${t.off}</span>
        </button>
    `;

    const langContainer = document.getElementById('lang-controls');
    langContainer.innerHTML = languages.map(lang => `
        <button class="segment-btn ${currentLang === lang.code ? 'active' : ''}" 
                onclick="changeLanguage('${lang.code}'); vibrateClick()" 
                id="btn-${lang.code}">
            ${lang.code.toUpperCase()}
        </button>
    `).join('');
}

function updateUI() {
    const t = translations;
    
    document.getElementById('page-title').textContent = t.pageTitle || t.title;
    document.getElementById('settings-title').textContent = t.settings;
    document.getElementById('label-mode').textContent = t.mode;
    document.getElementById('label-symbol').textContent = t.yourSymbol;
    document.getElementById('label-theme').textContent = t.theme;
    document.getElementById('label-sound').textContent = t.sound;
    document.getElementById('label-vibration').textContent = t.vibration;
    document.getElementById('label-lang').textContent = t.language;
    document.getElementById('title').textContent = t.title;
    document.getElementById('subtitle').textContent = t.subtitle;
    document.getElementById('reset-btn').textContent = t.newGame;
    document.getElementById('label-draw').textContent = t.draw;

    updateScoreboard();
    updateStatus();
}

function toggleSettings() {
    const modal = document.getElementById('settingsModal');
    modal.classList.toggle('active');
    vibrateClick();
}

function closeSettingsOnBackdrop(event) {
    if (event.target === event.currentTarget) toggleSettings();
}

function setTheme(theme) {
    isDarkTheme = theme === 'dark';
    document.body.classList.toggle('dark-theme', isDarkTheme);
    setupControls();
    updateUI();
    saveSettings();
}

function setSound(enabled) {
    soundEnabled = enabled;
    setupControls();
    saveSettings();
}

function setVibration(enabled) {
    vibrationEnabled = enabled;
    if (enabled) vibrate(20);
    setupControls();
    saveSettings();
}

async function changeLanguage(langCode) {
    await loadLanguage(langCode);
    setupControls();
}

function setMode(mode) {
    gameMode = mode;
    setupControls();
    document.getElementById('symbol-group').style.display = mode === 'ai' ? 'block' : 'none';
    saveSettings();
    resetGame();
}

function setSymbol(symbol) {
    playerSymbol = symbol;
    aiSymbol = symbol === 'X' ? 'O' : 'X';
    setupControls();
    saveSettings();
    resetGame();
}

function updateScoreboard() {
    const t = translations;
    const isAI = gameMode === 'ai';
    document.getElementById('label-p1').textContent = isAI ? t.player : t.player1;
    document.getElementById('label-p2').textContent = isAI ? t.aiLabel : t.player2;
    document.getElementById('score1').textContent = scores.p1;
    document.getElementById('score2').textContent = scores.p2;
    document.getElementById('scoreDraw').textContent = scores.draw;
}

function handleCellClick(event) {
    if (!gameActive || isAITurn || isInitializing) return;
    const clickedCell = event.target.closest('.cell');
    if (!clickedCell) return;
    const index = parseInt(clickedCell.dataset.index);
    if (isNaN(index) || board[index] !== '') return;
    if (gameMode === 'ai' && currentPlayer !== playerSymbol) return;

    vibrateClick();
    makeMove(clickedCell, index);
    
    if (gameActive && gameMode === 'ai') {
        isAITurn = true;
        updateStatus();
        setTimeout(() => {
            makeAIMove();
            isAITurn = false;
        }, 600);
    }
}

function makeMove(cell, index) {
    board[index] = currentPlayer;
    cell.classList.add('occupied');
    currentPlayer === 'X' ? drawX(cell) : drawO(cell);
    playSound('move');
    
    if (!checkGameEnd() && gameActive) {
        currentPlayer = currentPlayer === 'X' ? 'O' : 'X';
        updateStatus();
    }
}

function drawX(cell) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'mark-svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    
    const offset = () => (Math.random() - 0.5) * 10;
    
    const path1 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path1.setAttribute('class', 'mark-path x-mark');
    path1.setAttribute('d', `M 25 25 Q ${35 + offset()} ${35 + offset()}, 75 75`);
    
    const path2 = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    path2.setAttribute('class', 'mark-path x-mark');
    path2.setAttribute('d', `M 75 25 Q ${65 + offset()} ${35 + offset()}, 25 75`);
    path2.style.animationDelay = '0.08s';
    
    svg.appendChild(path1);
    svg.appendChild(path2);
    cell.appendChild(svg);
}

function drawO(cell) {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('class', 'mark-svg');
    svg.setAttribute('viewBox', '0 0 100 100');
    
    const centerX = 50 + (Math.random() - 0.5) * 6;
    const centerY = 50 + (Math.random() - 0.5) * 6;
    const radiusX = 22 + (Math.random() - 0.5) * 4;
    const radiusY = 22 + (Math.random() - 0.5) * 4;
    const rotation = (Math.random() - 0.5) * 10;
    
    const ellipse = document.createElementNS('http://www.w3.org/2000/svg', 'ellipse');
    ellipse.setAttribute('class', 'mark-path o-mark');
    ellipse.setAttribute('cx', centerX);
    ellipse.setAttribute('cy', centerY);
    ellipse.setAttribute('rx', radiusX);
    ellipse.setAttribute('ry', radiusY);
    ellipse.setAttribute('transform', `rotate(${rotation} ${centerX} ${centerY})`);
    
    svg.appendChild(ellipse);
    cell.appendChild(svg);
}

function updateStatus() {
    const t = translations;
    statusDisplay.classList.remove('thinking');
    
    let text, icon;
    if (gameMode === 'ai') {
        if (currentPlayer === playerSymbol) {
            text = t.yourTurn;
            icon = playerSymbol === 'X' ? 'x' : 'o';
        } else {
            text = t.aiTurn;
            icon = aiSymbol === 'X' ? 'x' : 'o';
            statusDisplay.classList.add('thinking');
        }
    } else {
        if (currentPlayer === 'X') {
            text = t.player1Turn;
            icon = 'x';
        } else {
            text = t.player2Turn;
            icon = 'o';
        }
    }
    
    statusText.textContent = text;
    const svg = statusDisplay.querySelector('svg');
    if (icon === 'x') {
        svg.innerHTML = '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>';
    } else {
        svg.innerHTML = '<circle cx="12" cy="12" r="9"></circle>';
    }
}

function checkGameEnd() {
    const t = translations;
    let roundWon = false;
    let winningCondition = null;

    for (let condition of winningConditions) {
        const [a, b, c] = condition;
        if (board[a] && board[a] === board[b] && board[a] === board[c]) {
            roundWon = true;
            winningCondition = condition;
            break;
        }
    }

    if (roundWon) {
        gameActive = false;
        let winnerText;
        let soundType = 'win';
        let winnerSymbol = currentPlayer;
        
        if (gameMode === 'ai') {
            if (currentPlayer === playerSymbol) {
                winnerText = t.youWon;
                scores.p1++;
                vibrateWin();
            } else {
                winnerText = t.aiWon;
                scores.p2++;
                soundType = 'lose';
                vibrateLose();
            }
        } else {
            if (currentPlayer === 'X') {
                winnerText = t.player1Won;
                scores.p1++;
            } else {
                winnerText = t.player2Won;
                scores.p2++;
            }
            vibrateWin();
        }
        
        statusText.textContent = winnerText;
        statusDisplay.classList.remove('thinking');
        
        const svg = statusDisplay.querySelector('svg');
        if (winnerSymbol === 'X') {
            svg.innerHTML = '<line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line>';
        } else {
            svg.innerHTML = '<circle cx="12" cy="12" r="9"></circle>';
        }
        
        winningCondition.forEach(i => cells[i].classList.add('winning'));
        
        playSound(soundType);
        if ((gameMode === 'ai' && currentPlayer === playerSymbol) || gameMode === 'pvp') {
            createConfetti();
        }
        
        saveSettings();
        updateScoreboard();
        return true;
    }

    if (!board.includes('')) {
        gameActive = false;
        statusText.textContent = t.drawGame;
        statusDisplay.classList.remove('thinking');
        scores.draw++;
        playSound('draw');
        vibrateDraw();
        saveSettings();
        updateScoreboard();
        return true;
    }

    return false;
}

function makeAIMove() {
    if (!gameActive) return;
    const move = findBestMove();
    makeMove(cells[move], move);
}

function findBestMove() {
    for (let i = 0; i < 9; i++) {
        if (board[i] === '') {
            board[i] = aiSymbol;
            const win = checkWin(aiSymbol);
            board[i] = '';
            if (win) return i;
        }
    }

    for (let i = 0; i < 9; i++) {
        if (board[i] === '') {
            board[i] = playerSymbol;
            const win = checkWin(playerSymbol);
            board[i] = '';
            if (win) return i;
        }
    }

    if (board[4] === '') return 4;

    const corners = [0, 2, 6, 8].filter(i => board[i] === '');
    if (corners.length) return corners[Math.floor(Math.random() * corners.length)];

    const available = board.map((v, i) => v === '' ? i : null).filter(v => v !== null);
    return available[Math.floor(Math.random() * available.length)];
}

function checkWin(player) {
    return winningConditions.some(c => c.every(i => board[i] === player));
}

function createConfetti() {
    const colors = ['#e74c3c', '#3498db', '#f1c40f', '#2ecc71', '#9b59b6', '#e94560', '#4ecdc4'];
    for (let i = 0; i < 40; i++) {
        const confetti = document.createElement('div');
        confetti.style.cssText = `
            position: fixed;
            left: ${Math.random() * 100}vw;
            top: -10px;
            width: ${8 + Math.random() * 8}px;
            height: ${8 + Math.random() * 8}px;
            background: ${colors[Math.floor(Math.random() * colors.length)]};
            border-radius: ${Math.random() > 0.5 ? '50%' : '2px'};
            transform: rotate(${Math.random() * 360}deg);
            animation: confetti-fall ${2 + Math.random() * 2}s linear forwards;
            z-index: 3000;
            pointer-events: none;
        `;
        document.body.appendChild(confetti);
        setTimeout(() => confetti.remove(), 4000);
    }
}

const style = document.createElement('style');
style.textContent = `
    @keyframes confetti-fall {
        to { transform: translateY(100vh) rotate(720deg); opacity: 0; }
    }
`;
document.head.appendChild(style);

function resetGame() {
    board = ['', '', '', '', '', '', '', '', ''];
    gameActive = true;
    currentPlayer = 'X';
    isAITurn = false;
    
    cells.forEach(cell => {
        cell.innerHTML = '';
        cell.classList.remove('occupied', 'winning');
    });
    
    if (gameMode === 'ai' && playerSymbol === 'O') {
        isAITurn = true;
        updateStatus();
        setTimeout(() => {
            makeAIMove();
            isAITurn = false;
        }, 600);
    } else {
        updateStatus();
    }
    vibrateClick();
}

init();
