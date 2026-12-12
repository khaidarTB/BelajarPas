/* Render a public, PII-free result from the score values in its URL. */
(function (global) {
    'use strict';

    function escapeHtml(value) {
        return String(value)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;')
            .replace(/'/g, '&#39;');
    }

    function readScores() {
        const params = new URLSearchParams(global.location.search);
        const values = ['v', 'a', 'k'].map((key) => params.get(key));
        if (values.some((value) => value === null || !/^\d+$/.test(value))) return null;

        const [V, A, K] = values.map(Number);
        if ([V, A, K].some((score) => score < 0 || score > 8) || V + A + K !== 8) return null;
        return { V, A, K };
    }

    function showToast(message) {
        const toast = document.getElementById('bp-toast');
        if (!toast) return;
        toast.textContent = message;
        toast.classList.add('is-visible');
        global.setTimeout(() => toast.classList.remove('is-visible'), 2400);
    }

    async function copyPublicLink() {
        const url = global.location.href;
        try {
            if (global.navigator.clipboard && global.navigator.clipboard.writeText) {
                await global.navigator.clipboard.writeText(url);
                showToast('Tautan hasil berhasil disalin.');
                return;
            }
        } catch (error) {
            // Continue with the browser copy fallback.
        }

        const field = document.createElement('textarea');
        field.value = url;
        field.setAttribute('readonly', '');
        field.style.position = 'fixed';
        field.style.opacity = '0';
        document.body.appendChild(field);
        field.select();
        const copied = document.execCommand('copy');
        field.remove();
        showToast(copied ? 'Tautan hasil berhasil disalin.' : 'Salin tautan dari bilah alamat browser.');
    }

    function renderResult(counts) {
        const data = global.BelajarPasQuizData;
        const order = ['V', 'A', 'K'];
        const maxScore = Math.max(counts.V, counts.A, counts.K);
        const winners = order.filter((code) => counts[code] === maxScore);
        const profiles = winners.map((code) => data.profiles[code]);
        const label = winners.length > 1
            ? `Kombinasi ${profiles.map((profile) => profile.name).join(' & ')}`
            : profiles[0].name;

        document.getElementById('shared-badge').textContent = label;
        document.getElementById('shared-profiles').innerHTML = profiles.map((profile) => {
            const tips = profile.tips.map((tip) => `<li>${escapeHtml(tip)}</li>`).join('');
            return `<article class="result-block">
                <h3>${escapeHtml(profile.name)}</h3>
                <p>${escapeHtml(profile.description)}</p>
                <h4>Saran belajar untuk dicoba</h4>
                <ol class="tips-list">${tips}</ol>
            </article>`;
        }).join('');

        document.getElementById('shared-bars').innerHTML = order.map((code) => {
            const profile = data.profiles[code];
            const score = counts[code];
            const percent = Math.round((score / 8) * 100);
            const category = code === 'V' ? 'visual' : code === 'A' ? 'auditori' : 'kinestetik';
            return `<div class="score-row">
                <div class="score-row-head"><span>${escapeHtml(profile.name)}</span><span>${score} dari 8 jawaban (${percent}%)</span></div>
                <div class="score-track"><div class="score-fill ${category}" style="width:${percent}%"></div></div>
            </div>`;
        }).join('');

        document.getElementById('shared-result').hidden = false;
        document.getElementById('shared-result').classList.add('is-active');
        document.getElementById('copy-result-link').addEventListener('click', copyPublicLink);
    }

    function init() {
        const counts = readScores();
        if (counts && global.BelajarPasQuizData) {
            renderResult(counts);
            return;
        }
        document.getElementById('invalid-result').hidden = false;
    }

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', init);
    } else {
        init();
    }
})(typeof window !== 'undefined' ? window : globalThis);
