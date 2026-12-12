/**
 * BelajarPas — Navigasi, reveal, dan microinteraction halaman pengenalan.
 */
(function (global) {
    'use strict';

    function initLanding() {
        const reduceMotion = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches;
        const mobileBtn = document.getElementById('mobile-menu-btn');
        const mobileMenu = document.getElementById('mobile-menu');
        const header = document.getElementById('site-header');

        if (mobileBtn && mobileMenu) {
            mobileBtn.addEventListener('click', () => {
                const isOpen = mobileMenu.classList.toggle('is-open');
                mobileBtn.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
            });

            mobileMenu.querySelectorAll('a').forEach((link) => {
                link.addEventListener('click', () => {
                    mobileMenu.classList.remove('is-open');
                    mobileBtn.setAttribute('aria-expanded', 'false');
                });
            });

            document.addEventListener('keydown', (event) => {
                if (event.key === 'Escape' && mobileMenu.classList.contains('is-open')) {
                    mobileMenu.classList.remove('is-open');
                    mobileBtn.setAttribute('aria-expanded', 'false');
                    mobileBtn.focus();
                }
            });
        }

        if (header) {
            const updateHeader = () => header.classList.toggle('is-scrolled', global.scrollY > 12);
            updateHeader();
            global.addEventListener('scroll', updateHeader, { passive: true });
        }

        const revealItems = document.querySelectorAll('.reveal');
        if (reduceMotion || !('IntersectionObserver' in global)) {
            revealItems.forEach((item) => item.classList.add('is-visible'));
        } else {
            document.body.classList.add('motion-ready');
            revealItems.forEach((item, index) => item.style.setProperty('--reveal-delay', `${(index % 3) * 85}ms`));
            const observer = new IntersectionObserver((entries, currentObserver) => {
                entries.forEach((entry) => {
                    if (!entry.isIntersecting) return;
                    entry.target.classList.add('is-visible');
                    currentObserver.unobserve(entry.target);
                });
            }, { threshold: 0.16, rootMargin: '0px 0px -35px 0px' });
            revealItems.forEach((item) => observer.observe(item));
        }

        const heroStage = document.getElementById('hero-stage');
        if (heroStage && !reduceMotion && (!global.matchMedia || global.matchMedia('(pointer: fine)').matches)) {
            heroStage.addEventListener('pointermove', (event) => {
                const bounds = heroStage.getBoundingClientRect();
                const x = (event.clientX - bounds.left) / bounds.width - 0.5;
                const y = (event.clientY - bounds.top) / bounds.height - 0.5;
                heroStage.style.setProperty('--pointer-x', `${x * 7}px`);
                heroStage.style.setProperty('--pointer-y', `${y * 7}px`);
            });
            heroStage.addEventListener('pointerleave', () => {
                heroStage.style.setProperty('--pointer-x', '0px');
                heroStage.style.setProperty('--pointer-y', '0px');
            });
        }

        const year = document.getElementById('copyright-year');
        if (year) year.textContent = String(new Date().getFullYear());

    }

    if (typeof document !== 'undefined' && document.getElementById('landing-page')) {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', initLanding);
        } else {
            initLanding();
        }
    }
})(typeof window !== 'undefined' ? window : globalThis);
