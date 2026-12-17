
/* ==========================================
   PAID AI SURVEY - SURVEY COMPLETION
   Free welcome survey reward: KSh 5,000
========================================== */

function demoUser() {
  try {
    return JSON.parse(localStorage.getItem('pais_user') || 'null');
  } catch {
    return null;
  }
}

/* Get completed surveys for the current user */
function completedSurveys() {
  try {
    const user = demoUser();
    if (!user || !user.email) return [];

    const key = 'pais_demo_completed_' +
      String(user.email).trim().toLowerCase();

    const saved = JSON.parse(localStorage.getItem(key) || '[]');

    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

/* Check whether the welcome reward has been credited */
function freeSurveyAlreadyEarned() {
  return localStorage.getItem('pais_free_survey_earned') === 'true';
}

/* Display the successful completion popup */
function showFreeSurveyCompletionPopup() {
  if (document.getElementById('freeSurveyCompletionOverlay')) return;

  const overlay = document.createElement('div');
  overlay.id = 'freeSurveyCompletionOverlay';

  overlay.style.cssText = `
    position: fixed;
    inset: 0;
    z-index: 2147483000;
    background: rgba(0,0,0,0.58);
    display: flex;
    align-items: center;
    justify-content: center;
    padding: 18px;
    font-family: Arial, sans-serif;
  `;

  overlay.innerHTML = `
    <div style="
      width:100%;
      max-width:390px;
      background:#fff;
      border-radius:4px;
      padding:28px 26px 22px;
      color:#222;
      box-shadow:0 12px 40px rgba(0,0,0,.25);
    ">
      <h2 style="
        font-size:23px;
        line-height:1.25;
        margin:0 0 18px;
        font-weight:800;
      ">
        Survey Completed!
      </h2>

      <p style="
        font-size:17px;
        line-height:1.45;
        margin:0 0 22px;
      ">
        Excellent! You completed your free welcome survey.
      </p>

      <p style="
        font-size:17px;
        line-height:1.45;
        margin:0;
      ">
        🎉 You earned the full reward: KSH 5,000!
      </p>

      <div style="
        display:flex;
        justify-content:flex-end;
        margin-top:34px;
      ">
        <button
          type="button"
          id="freeSurveyCompletionContinue"
          style="
            border:0;
            background:transparent;
            color:#399a83;
            font-size:14px;
            font-weight:900;
            letter-spacing:1px;
            padding:8px 0;
            cursor:pointer;
          "
        >
          CONTINUE
        </button>
      </div>
    </div>
  `;

  document.body.appendChild(overlay);

  document.getElementById('freeSurveyCompletionContinue')
    .addEventListener('click', function() {
      overlay.remove();
    });
}

/* Record survey completion and credit the welcome reward */
function recordSurveyCompletion(id, amount) {
  const user = demoUser();

  if (!user || !user.email) return false;

  if (localStorage.getItem('pais_activated') !== 'true') {
    return false;
  }

  const surveyId = String(id);

  const key = 'pais_demo_completed_' +
    String(user.email).trim().toLowerCase();

  let completed = completedSurveys();

  /* Record survey only once */
  if (!completed.includes(surveyId)) {
    completed.push(surveyId);
    localStorage.setItem(key, JSON.stringify(completed));
  }

  /*
    Award KSh 5,000 only when:
    1. The user started the free welcome survey.
    2. The free survey has not already been rewarded.
  */
  const pending =
    sessionStorage.getItem('pais_free_survey_pending') === 'true';

  const freeSurveyUrl =
    localStorage.getItem('pais_free_survey_url');

  const launchedSurvey =
    sessionStorage.getItem('pais_survey_entry');

  const isWelcomeSurvey =
    pending &&
    freeSurveyUrl &&
    launchedSurvey === freeSurveyUrl;

  if (isWelcomeSurvey && !freeSurveyAlreadyEarned()) {
    localStorage.setItem('pais_free_survey_earned', 'true');
    localStorage.setItem('pais_free_survey_earned_amount', '5000');
    localStorage.setItem('pais_free_survey_completed_id', surveyId);

    sessionStorage.removeItem('pais_free_survey_pending');

    showFreeSurveyCompletionPopup();
  }

  return true;
}
