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
            'Pay KSH ' + price.toLocaleString('en-KE') +
            ' for ' + selectedTokens.toLocaleString('en-KE') +
            ' Tokens';

    document.getElementById('tokenPurchaseStatus')
        .textContent = '';
}

// Simulated token purchase — no real charge

// Real M-Pesa token purchase
async function initiateTokenPurchase() {

    if (paymentBusy || !activated || !user?.email) return;

    const btn = document.getElementById('tokenPayBtn');
    const statusEl = document.getElementById('tokenPurchaseStatus');

    const status = (type, msg) => {
        statusEl.className = 'pay-status ' + type;
        statusEl.textContent = msg;
    };

    const uid = normalizeTestPhone(user.phone);

    const pendingKey = 'pais_pending_token_purchase_' + uid;

    try {

        paymentBusy = true;

        if (btn) btn.disabled = true;

        // Recover any existing pending payment.
        let pending = null;

        try {
            pending = JSON.parse(
                localStorage.getItem(pendingKey) || 'null'
            );
        } catch {
            pending = null;
        }

        // Preserve the original package when resuming payment.
        if (pending && pending.reference) {

            selectedTokens = pending.tokens;

            if (pending.surveyUrl) {
                pendingTokenSurvey = pending.surveyUrl;
            }

            updateTokenPurchase();
        }

        // Determine package and price.
        const tokens = pending
            ? Number(pending.tokens)
            : selectedTokens;

        const amount = pending
            ? Number(pending.amount)
            : calculateTokenPrice(tokens);

        if (
            !Number.isInteger(tokens) ||
            tokens < MIN_TOKENS ||
            tokens > MAX_TOKENS ||
            !Number.isFinite(amount) ||
            amount <= 0
        ) {
            throw Error('Invalid token purchase amount.');
        }

        const phone = normalizeTestPhone(
            document.getElementById('actPhone').value
        );

        let ref;

        // Initiate payment only if no pending payment exists.
        if (!pending || !pending.reference) {

            status('waiting', 'Sending M-Pesa payment prompt...');

            const d = await paymentRequest('/pay', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json'
                },
                body: JSON.stringify({
                    uid,
                    phone,
                    amount
                })
            });

            if (!d.success || !d.reference) {
                throw Error(
                    d.message || 'Payment request not accepted.'
                );
            }

            ref = d.reference;

            // Save payment details for recovery.
            pending = {
                reference: ref,
                tokens,
                amount,
                surveyUrl: pendingTokenSurvey
            };

            localStorage.setItem(
                pendingKey,
                JSON.stringify(pending)
            );

        } else {
            ref = pending.reference;
        }

        // Automatically verify payment.
        for (let n = 1; n <= 40; n++) {

            status(
                'waiting',
                'Check your M-Pesa prompt. Confirming payment (' +
                n + '/40)...'
            );

            await new Promise(resolve =>
                setTimeout(resolve, 3000)
            );

            let d;

            try {
                d = await paymentRequest(
                    '/status/' + encodeURIComponent(ref)
                );
            } catch (e) {
                continue;
            }

            const state = String(
                d.state || 'PENDING'
            ).toUpperCase();

            // Payment successful.
            if (state === 'COMPLETED') {

                if (
                    d.amount != null &&
                    Number(d.amount) !== amount
                ) {
                    throw Error('Payment amount mismatch.');
                }

                const creditedKey =
                    'pais_token_credited_' + ref;

                // Prevent duplicate token crediting.
                if (!localStorage.getItem(creditedKey)) {

                    setTokenBalance(
                        getTokenBalance() + tokens
                    );

                    localStorage.setItem(
                        creditedKey,
                        'true'
                    );
                }

                // Clear pending payment.
                localStorage.removeItem(pendingKey);

                status(
                    'success',
                    tokens.toLocaleString('en-KE') +
                    ' tokens added successfully!'
                );

                // Resume pending survey.
                const url =
                    pending.surveyUrl || pendingTokenSurvey;

                pendingTokenSurvey = null;

                setTimeout(() => {

                    closeBuyTokens();

                    if (url) {
                        startSurvey(url);
                    }

                }, 1000);

                return;
            }

            // Payment failed.
            if (state === 'FAILED') {

                localStorage.removeItem(pendingKey);

                throw Error(
                    'Payment failed or was cancelled.'
                );
            }
        }

        // Payment still pending.
        status(
            'waiting',
            'Payment confirmation pending. Click Pay/Check Payment to resume. Do not pay again.'
        );

    } catch (e) {

        status('failed', e.message);

    } finally {

        paymentBusy = false;

        if (btn) {
            btn.disabled = false;
            btn.textContent = localStorage.getItem(pendingKey)
                ? 'Check Payment'
                : 'Pay KSH ' +
                  calculateTokenPrice(selectedTokens).toLocaleString('en-KE') +
                  ' for ' +
                  selectedTokens.toLocaleString('en-KE') +
                  ' Tokens';
        }
    }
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
