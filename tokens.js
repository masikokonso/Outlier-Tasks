let selectedTokens = 100;
let pendingTokenSurvey = null;

const MIN_TOKENS = 100;
const MAX_TOKENS = 10000;
const DEFAULT_SURVEY_COST = 120;

// User-specific token storage
function tokenStorageKey() {
    return 'pais_test_tokens_' +
        String(user?.email || '').trim().toLowerCase();
}

// Get current token balance
function getTokenBalance() {
    if (!user?.email) return 0;

    return Math.max(
        0,
        Number(localStorage.getItem(tokenStorageKey())) || 0
    );
}

// Save token balance
function setTokenBalance(amount) {
    if (!user?.email) return;

    localStorage.setItem(
        tokenStorageKey(),
        String(Math.max(0, Math.floor(amount)))
    );

    updateTokenBalance();
}

// Update displayed token balance
function updateTokenBalance() {
    document.querySelectorAll('.tokenBalance')
        .forEach(el => {
            el.textContent =
                getTokenBalance().toLocaleString('en-KE');
        });
}

// Get required tokens for a survey
function getSurveyTokenCost(url) {

    // First welcome survey remains free
    if (isFreeWelcomeSurvey(url)) return 0;

    const survey = SV.find(s => s.url === url);

    if (!survey) return 120;

    const rewardAmount = Number(
        String(survey.r).replace(/[^\d]/g, '')
    ) || 1200;

    // Required test tokens equal 10% of reward
    return Math.max(
        120,
        Math.ceil(rewardAmount / 10)
    );
}
// Check whether a survey has already been unlocked
function unlockedTokenSurveys() {
    try {
        return JSON.parse(
            localStorage.getItem(
                tokenStorageKey() + '_unlocked'
            ) || '[]'
        );
    } catch {
        return [];
    }
}

function isTokenSurveyUnlocked(url) {
    return unlockedTokenSurveys().includes(url);
}

// Unlock a survey using test tokens
function unlockTokenSurvey(url) {
    if (!activated || !user?.email) return false;

    if (isTokenSurveyUnlocked(url)) return true;

    const cost = getSurveyTokenCost(url);
    const balance = getTokenBalance();

    if (balance < cost) return false;

    const unlocked = unlockedTokenSurveys();

    unlocked.push(url);

    localStorage.setItem(
        tokenStorageKey() + '_unlocked',
        JSON.stringify(unlocked)
    );

    setTokenBalance(balance - cost);

    return true;
}

// Open Tokens Required popup
function showTokensRequired(url) {
    pendingTokenSurvey = url;

    const survey = SV.find(s => s.url === url);
    const cost = getSurveyTokenCost(url);
    const balance = getTokenBalance();

    document.getElementById('requiredTokens')
        .textContent = cost;

    document.getElementById('requiredTokenCost')
        .textContent = cost;

    document.getElementById('missingTokens')
        .textContent = Math.max(0, cost - balance);

    document.getElementById('tokenSurveyReward')
        .textContent = survey?.r || '0 KSh';

    updateTokenBalance();

    document.getElementById('tokensRequiredModal')
        .classList.add('show');
}

function closeTokensRequired() {
    document.getElementById('tokensRequiredModal')
        .classList.remove('show');
}

// Open Buy Tokens page
function openBuyTokens() {
    closeTokensRequired();

    const required = pendingTokenSurvey
        ? getSurveyTokenCost(pendingTokenSurvey)
        : MIN_TOKENS;

    selectedTokens = Math.max(
        MIN_TOKENS,
        required - getTokenBalance()
    );

    document.getElementById('buyTokensPage')
        .classList.add('show');

    updateTokenBalance();
    updateTokenPurchase();
}

function closeBuyTokens() {
    document.getElementById('buyTokensPage')
        .classList.remove('show');
}

// Calculate token price
function calculateTokenPrice(amount) {
    amount = Math.floor(Number(amount));

    const discountBlocks = Math.max(
        0,
        Math.floor((amount - 200) / 100)
    );

    return amount - discountBlocks * 20;
}

// Select token amount
function selectTokenAmount(amount) {
    amount = Number(amount);

    if (!Number.isFinite(amount)) return;

    selectedTokens = Math.max(
        MIN_TOKENS,
        Math.min(MAX_TOKENS, Math.floor(amount))
    );

    updateTokenPurchase();
}

// Increase or decrease amount
function changeTokenAmount(change) {
    selectTokenAmount(selectedTokens + change);
}

// Apply custom amount
function applyCustomTokens() {
    const input = document.getElementById('customTokens');
    const amount = Number(input.value);

    if (
        !Number.isInteger(amount) ||
        amount < MIN_TOKENS ||
        amount > MAX_TOKENS
    ) {
        document.getElementById('tokenPurchaseStatus')
            .textContent =
                'Enter an amount between 100 and 10,000.';

        return;
    }

    selectTokenAmount(amount);
}

// Update purchase page
function updateTokenPurchase() {
    const price = calculateTokenPrice(selectedTokens);

    document.getElementById('selectedTokenAmount')
        .textContent = selectedTokens.toLocaleString('en-KE');

    document.getElementById('tokenSlider')
        .value = selectedTokens;

    document.getElementById('totalTokenCost')
        .textContent = 'KSH ' + price.toLocaleString('en-KE');

    document.getElementById('tokenPayBtn')
        .textContent =
            'Simulate KSH ' + price.toLocaleString('en-KE') +
            ' for ' + selectedTokens.toLocaleString('en-KE') +
            ' Tokens';

    document.getElementById('tokenPurchaseStatus')
        .textContent = '';
}

// Simulated token purchase — no real charge
function initiateTokenPurchase() {
    if (!activated || !user?.email) return;

    setTokenBalance(
        getTokenBalance() + selectedTokens
    );

    document.getElementById('tokenPurchaseStatus')
        .textContent =
            'Test tokens added successfully. No money charged.';

    const url = pendingTokenSurvey;

    pendingTokenSurvey = null;

    setTimeout(() => {
        closeBuyTokens();

        if (url) startSurvey(url);
    }, 1000);
}

function adjustSurveyRewards() {

    const rewards = [
        5000, // INFOTRACK - Free welcome survey
        1200, // Nation Media
        1500, // Tech Gadgets
        1800, // Home Appliances
        2000, // Glovo
        2500, // Safaricom LLC
        3000, // Absa Bank
        2200, // Airtel LLC
        1400, // Chicken Inn
        2800, // Cooperative Bank
        1900, // Electronics
        3500, // Equity Bank
        2600, // Family Bank
        1700, // Shell
        4000, // KCB Bank
        1600, // KFC Joint
        2300, // Naivas
        2100, // Telcom LLC
        1300, // Java Restaurant
        2700, // Dairy Farm
        2400, // Laundry Services
        3200, // Mobile Apps
        3800, // Online Shopping
        4500, // Personal Finance
        5000  // Smart TVs
    ];

    SV.forEach((survey, index) => {

        const reward = rewards[index] ?? 1200;

        survey.r = reward.toLocaleString('en-KE') + ' KSh';

        survey.tokens = index === 0
            ? 0
            : Math.ceil(reward / 10);

    });
}

function updateTokenVisibility() {

    const section = document.getElementById(
        'dashboardTokenSection'
    );

    if (section) {
        section.style.display =
            activated ? 'flex' : 'none';
    }

    if (!activated) {
        closeTokensRequired();
        closeBuyTokens();
        return;
    }

    updateTokenBalance();
}
