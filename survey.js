const u = demoUser();

if (
    !u ||
    localStorage.getItem('pais_activated') !== 'true' ||
    sessionStorage.getItem('pais_survey_entry') !== surveyId
) {
    location.replace('index.html');
} else {
    let i = 0, timer, remaining = 4;

    const q = document.getElementById('question'),
          opts = document.getElementById('options'),
          next = document.getElementById('next');

    function valid() {
        return questions[i].type === 'radio'
            ? !!opts.querySelector('input:checked')
            : !!opts.querySelector('textarea')?.value.trim();
    }

    function update() {
        next.disabled = remaining > 0 || !valid();

        document.getElementById('timer').textContent =
            remaining ? remaining + 's remaining' : 'Ready';
    }

    function render() {
        clearInterval(timer);
        remaining = 4;

        document.getElementById('count').textContent =
            `Question ${i + 1} of ${questions.length}`;

        document.getElementById('bar').style.width =
            ((i + 1) / questions.length * 100) + '%';

        q.textContent = questions[i].text;

        opts.replaceChildren();

        if (questions[i].type === 'radio') {
            questions[i].options.forEach((v, j) => {
                const l = document.createElement('label');
                l.className = 'option';

                const input = document.createElement('input');
                input.type = 'radio';
                input.name = 'answer';
                input.value = v;

                l.append(input, document.createTextNode(v));
                opts.append(l);
            });
        } else {
            const a = document.createElement('textarea');

            a.placeholder = 'Type your answer here…';
            a.setAttribute('aria-label', 'Your answer');

            opts.append(a);
        }

        next.textContent = i === questions.length - 1
            ? 'Submit survey'
            : 'Next question';

        update();

        timer = setInterval(() => {
            remaining--;
            update();

            if (remaining <= 0) {
                clearInterval(timer);
            }
        }, 1000);
    }

    opts.addEventListener('input', update);

    next.addEventListener('click', () => {

        // Ensure the countdown and answer validation are satisfied.
        if (next.disabled || remaining > 0 || !valid()) {
            return;
        }

        if (i + 1 < questions.length) {
            i++;
            render();
        } else {
            next.disabled = true;
            clearInterval(timer);

            // Record successful survey completion.
            recordSurveyCompletion(
                sessionStorage.getItem('pais_survey_entry'),
                5000
            );

            // Return to the dashboard.
            location.replace('index.html');
        }
    });

    render();
}
