/**
 * BelajarPas — Pengontrol Aplikasi Kuis Gaya Belajar (SPA Multi-Tampilan)
 * --------------------------------------------------------------------------
 * Mengelola perpindahan layar Intro -> Kuis (8 pertanyaan) -> Form -> Hasil
 * tanpa reload halaman serta menjaga seluruh state hanya di memori sesi JS.
 */
(function (global) {
    'use strict';

    const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    /**
     * Validasi nama lengkap dan alamat email pengguna.
     * @param {string} rawName
     * @param {string} rawEmail
     * @returns {{ valid: boolean, name: string, email: string, errors: { name: string, email: string } }}
     */
    function validateLeadForm(rawName, rawEmail) {
        const name = typeof rawName === 'string' ? rawName.trim() : '';
        const email = typeof rawEmail === 'string' ? rawEmail.trim() : '';
        const errors = { name: '', email: '' };

        if (!name) {
            errors.name = 'Nama lengkap wajib diisi dan tidak boleh hanya berupa spasi.';
        } else if (name.length < 2) {
            errors.name = 'Nama lengkap minimal terdiri dari 2 karakter.';
        }

        if (!email) {
            errors.email = 'Alamat email wajib diisi.';
        } else if (!EMAIL_REGEX.test(email)) {
            errors.email = 'Format alamat email tidak valid (contoh: nama@email.com).';
        }

        return {
            valid: !errors.name && !errors.email,
            name: name,
            email: email,
            errors: errors,
        };
    }

    function escapeHtml(text) {
        return String(text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function initQuizApp() {
        const quizData = global.BelajarPasQuizData;
        if (!quizData) return;

        const questions = quizData.questions;
        const totalQuestions = questions.length;

        // State sesi di memori JavaScript (tidak dikirim ke server mana pun)
        const state = {
            screen: 'intro',
            currentIndex: 0,
            answers: new Array(totalQuestions).fill(null),
            userName: '',
            userEmail: '',
            lastResult: null,
        };

        // Referensi elemen DOM
        const screens = {
            intro: document.getElementById('screen-intro'),
            quiz: document.getElementById('screen-quiz'),
            form: document.getElementById('screen-form'),
            result: document.getElementById('screen-result'),
        };

        const startQuizBtn = document.getElementById('btn-start-quiz');
        const prevBtn = document.getElementById('btn-prev');
        const nextBtn = document.getElementById('btn-next');
        const progressLabel = document.getElementById('progress-label');
        const progressPercent = document.getElementById('progress-percent');
        const progressFill = document.getElementById('progress-fill');
        const questionBadge = document.getElementById('question-badge');
        const questionText = document.getElementById('question-text');
        const optionsContainer = document.getElementById('options-container');

        const leadForm = document.getElementById('lead-form');
        const inputName = document.getElementById('input-name');
        const inputEmail = document.getElementById('input-email');
        const errorName = document.getElementById('error-name');
        const errorEmail = document.getElementById('error-email');
        const backToQuizBtn = document.getElementById('btn-back-to-quiz');

        const resultGreeting = document.getElementById('result-greeting');
        const resultBadge = document.getElementById('result-badge');
        const resultBars = document.getElementById('result-bars');
        const resultProfiles = document.getElementById('result-profiles');
        const retakeBtn = document.getElementById('btn-retake');
        const shareBtn = document.getElementById('btn-share');
        const toastEl = document.getElementById('bp-toast');

        let toastTimer = null;

        function showToast(message) {
            if (!toastEl) return;
            toastEl.textContent = message;
            toastEl.classList.add('is-visible');
            if (toastTimer) clearTimeout(toastTimer);
            toastTimer = setTimeout(() => {
                toastEl.classList.remove('is-visible');
            }, 2600);
        }

        function switchScreen(target) {
            state.screen = target;
            Object.entries(screens).forEach(([key, el]) => {
                if (!el) return;
                el.classList.toggle('is-active', key === target);
            });

            if (target === 'intro' && global.BelajarPasTracker) {
                global.BelajarPasTracker.trackViewContent('Informasi Kuis Gaya Belajar');
            }

            if (typeof global.scrollTo === 'function') {
                global.scrollTo({ top: 0, behavior: 'smooth' });
            }
        }

        function renderQuestion() {
            const q = questions[state.currentIndex];
            const selectedCategory = state.answers[state.currentIndex];
            const stepNum = state.currentIndex + 1;
            const pct = Math.round((stepNum / totalQuestions) * 100);
            const questionContent = document.querySelector('.question-content');
            if (questionContent) {
                questionContent.classList.remove('is-updating');
                void questionContent.offsetWidth;
                questionContent.classList.add('is-updating');
            }

            if (progressLabel) progressLabel.textContent = `QUESTION ${String(stepNum).padStart(2, '0')} OF ${String(totalQuestions).padStart(2, '0')}`;
            if (progressPercent) progressPercent.textContent = `${pct}%`;
            if (progressFill) progressFill.style.width = `${pct}%`;
            const progressTrack = document.querySelector('.progress-track[role="progressbar"]');
            if (progressTrack) progressTrack.setAttribute('aria-valuenow', String(stepNum));
            if (questionBadge) questionBadge.textContent = String(stepNum).padStart(2, '0');
            if (questionText) questionText.textContent = q.question;

            if (optionsContainer) {
                optionsContainer.innerHTML = '';
                q.options.forEach((opt, optionIndex) => {
                    const btn = document.createElement('button');
                    btn.type = 'button';
                    btn.className = 'option-btn' + (selectedCategory === opt.category ? ' is-selected' : '');
                    btn.setAttribute('role', 'radio');
                    btn.setAttribute('aria-checked', selectedCategory === opt.category ? 'true' : 'false');
                    btn.dataset.category = opt.category;
                    btn.style.setProperty('--option-index', String(optionIndex));

                    btn.innerHTML = `
                        <span class="option-letter">${escapeHtml(opt.label)}</span>
                        <span class="option-text">${escapeHtml(opt.text)}</span>
                        <span class="option-check" aria-hidden="true">
                            <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
                                <polyline points="20 6 9 17 4 12"></polyline>
                            </svg>
                        </span>
                    `;

                    btn.addEventListener('click', () => {
                        state.answers[state.currentIndex] = opt.category;
                        renderQuestion();
                    });

                    btn.addEventListener('keydown', (event) => {
                        const optionButtons = Array.from(optionsContainer.querySelectorAll('[role="radio"]'));
                        const currentOption = optionButtons.indexOf(btn);
                        let nextOption = currentOption;
                        if (event.key === 'ArrowDown' || event.key === 'ArrowRight') nextOption = (currentOption + 1) % optionButtons.length;
                        if (event.key === 'ArrowUp' || event.key === 'ArrowLeft') nextOption = (currentOption - 1 + optionButtons.length) % optionButtons.length;
                        if (event.key === 'Home') nextOption = 0;
                        if (event.key === 'End') nextOption = optionButtons.length - 1;
                        if (nextOption === currentOption) return;
                        event.preventDefault();
                        state.answers[state.currentIndex] = q.options[nextOption].category;
                        renderQuestion();
                        optionsContainer.querySelectorAll('[role="radio"]')[nextOption].focus();
                    });

                    optionsContainer.appendChild(btn);
                });
            }

            if (prevBtn) {
                prevBtn.disabled = state.currentIndex === 0;
            }

            if (nextBtn) {
                nextBtn.disabled = !selectedCategory;
                nextBtn.textContent = state.currentIndex === totalQuestions - 1 ? 'Lihat Hasil' : 'Selanjutnya';
            }
        }

        function setFieldError(inputEl, errorEl, message) {
            if (inputEl) {
                inputEl.classList.toggle('is-invalid', Boolean(message));
                inputEl.setAttribute('aria-invalid', message ? 'true' : 'false');
            }
            if (errorEl) {
                errorEl.textContent = message;
                errorEl.classList.toggle('is-visible', Boolean(message));
            }
        }

        function renderResult() {
            const result = quizData.calculateResult(state.answers);
            state.lastResult = result;

            if (resultGreeting) {
                resultGreeting.textContent = `Halo, ${state.userName}!`;
            }

            if (resultBadge) {
                resultBadge.textContent = result.isTie
                    ? `Hasil Kombinasi: ${result.profiles.map((p) => p.name).join(' & ')}`
                    : `Gaya Belajar Dominan: ${result.headlineLabel}`;
            }

            if (resultBars) {
                const ordered = [
                    { code: 'V', name: 'Visual', cls: 'visual' },
                    { code: 'A', name: 'Auditori', cls: 'auditori' },
                    { code: 'K', name: 'Kinestetik', cls: 'kinestetik' },
                ];

                resultBars.innerHTML = ordered.map((item) => {
                    const count = result.counts[item.code];
                    const pct = result.percentages[item.code];
                    return `
                        <div class="score-row">
                            <div class="score-row-head">
                                <span>${escapeHtml(item.name)}</span>
                                <span>${count} dari ${result.total} jawaban (${pct}%)</span>
                            </div>
                            <div class="score-track">
                                <div class="score-fill ${item.cls}" style="width: ${pct}%"></div>
                            </div>
                        </div>
                    `;
                }).join('');
            }

            if (resultProfiles) {
                resultProfiles.innerHTML = result.profiles.map((profile) => {
                    const tipsHtml = profile.tips
                        .map((tip) => `<li>${escapeHtml(tip)}</li>`)
                        .join('');
                    return `
                        <article class="result-block">
                            <h3>Karakteristik ${escapeHtml(profile.name)}</h3>
                            <p>${escapeHtml(profile.description)}</p>
                            <h4 style="margin:0 0 0.5rem; font-size:0.93rem; font-weight:800;">Tips Belajar yang Bisa Diterapkan:</h4>
                            <ol class="tips-list">${tipsHtml}</ol>
                        </article>
                    `;
                }).join('');
            }

            // Event QuizComplete dikirim satu kali saat hasil kuis ditampilkan.
            if (global.BelajarPasTracker) {
                global.BelajarPasTracker.trackQuizComplete();
            }
        }

        function resetQuiz() {
            state.currentIndex = 0;
            state.answers = new Array(totalQuestions).fill(null);
            state.userName = '';
            state.userEmail = '';
            state.lastResult = null;

            if (inputName) inputName.value = '';
            if (inputEmail) inputEmail.value = '';
            setFieldError(inputName, errorName, '');
            setFieldError(inputEmail, errorEmail, '');

            if (global.BelajarPasTracker) {
                global.BelajarPasTracker.resetQuizEvents();
            }

            renderQuestion();
            switchScreen('quiz');
        }

        async function shareResult() {
            if (!state.lastResult) return;
            const res = state.lastResult;
            const shareUrl = new URL('../hasil/', global.location.href);
            shareUrl.searchParams.set('v', String(res.counts.V));
            shareUrl.searchParams.set('a', String(res.counts.A));
            shareUrl.searchParams.set('k', String(res.counts.K));
            const summaryText = [
                `Hasil kuis BelajarPas: ${res.headlineLabel}.`,
                shareUrl.toString(),
            ].join('\n');

            if (global.navigator && typeof global.navigator.share === 'function') {
                try {
                    await global.navigator.share({
                        title: 'Hasil Gaya Belajarku — BelajarPas',
                        text: `Hasil kuis BelajarPas: ${res.headlineLabel}.`,
                        url: shareUrl.toString(),
                    });
                    return;
                } catch (err) {
                    if (err && err.name === 'AbortError') return;
                }
            }

            // Fallback menyalin teks hasil ke clipboard
            try {
                if (global.navigator && global.navigator.clipboard && global.navigator.clipboard.writeText) {
                    await global.navigator.clipboard.writeText(summaryText);
                    showToast('Tautan hasil berhasil disalin!');
                    return;
                }
            } catch (err) {
                // Lanjut ke fallback textarea
            }

            const temp = document.createElement('textarea');
            temp.value = summaryText;
            temp.setAttribute('readonly', '');
            temp.style.position = 'fixed';
            temp.style.left = '-9999px';
            document.body.appendChild(temp);
            temp.select();
            try {
                document.execCommand('copy');
                showToast('Tautan hasil berhasil disalin!');
            } catch (err) {
                showToast('Tidak dapat menyalin otomatis. Silakan salin manual.');
            }
            document.body.removeChild(temp);
        }

        // Pasang event listener tombol dan form
        if (startQuizBtn) {
            startQuizBtn.addEventListener('click', () => {
                renderQuestion();
                switchScreen('quiz');
            });
        }

        if (prevBtn) {
            prevBtn.addEventListener('click', () => {
                if (state.currentIndex > 0) {
                    state.currentIndex -= 1;
                    renderQuestion();
                }
            });
        }

        if (nextBtn) {
            nextBtn.addEventListener('click', () => {
                if (!state.answers[state.currentIndex]) return;

                if (state.currentIndex < totalQuestions - 1) {
                    state.currentIndex += 1;
                    renderQuestion();
                } else {
                    switchScreen('form');
                    if (inputName) inputName.focus();
                }
            });
        }

        if (backToQuizBtn) {
            backToQuizBtn.addEventListener('click', () => {
                renderQuestion();
                switchScreen('quiz');
            });
        }

        if (inputName) {
            inputName.addEventListener('input', () => setFieldError(inputName, errorName, ''));
        }
        if (inputEmail) {
            inputEmail.addEventListener('input', () => setFieldError(inputEmail, errorEmail, ''));
        }

        if (leadForm) {
            leadForm.addEventListener('submit', (event) => {
                event.preventDefault();
                const check = validateLeadForm(inputName ? inputName.value : '', inputEmail ? inputEmail.value : '');

                setFieldError(inputName, errorName, check.errors.name);
                setFieldError(inputEmail, errorEmail, check.errors.email);

                if (!check.valid) {
                    if (check.errors.name && inputName) inputName.focus();
                    else if (check.errors.email && inputEmail) inputEmail.focus();
                    return;
                }

                // Simpan sementara hanya di JS sesi ini (tidak dikirim ke mana pun)
                state.userName = check.name;
                state.userEmail = check.email;

                // Event Lead tepat setelah formulir valid, sebelum hasil ditampilkan
                if (global.BelajarPasTracker) {
                    global.BelajarPasTracker.trackLead();
                }

                renderResult();
                switchScreen('result');
            });
        }

        if (retakeBtn) {
            retakeBtn.addEventListener('click', resetQuiz);
        }

        if (shareBtn) {
            shareBtn.addEventListener('click', shareResult);
        }

        // Jika datang dengan parameter ?direct=1 (opsional), tetap mulai di intro kecuali langsung diarahkan
        switchScreen('intro');
    }

    if (typeof document !== 'undefined' && document.getElementById('quiz-app')) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initQuizApp);
        } else {
            initQuizApp();
        }
    }

    global.BelajarPasQuizApp = {
        validateLeadForm: validateLeadForm,
    };
})(typeof window !== 'undefined' ? window : globalThis);
