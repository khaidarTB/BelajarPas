/**
 * BelajarPas — Integrasi Meta Pixel & Pelestarian Parameter UTM
 * --------------------------------------------------------------------------
 * Pixel dinonaktifkan sampai ID resmi diisi pada js/config.js.
 */
(function (global) {
    'use strict';

    const META_PIXEL_ID = global.BelajarPasConfig && global.BelajarPasConfig.metaPixelId || '';
    const UTM_STORAGE_KEY = 'belajarpas_utm_params';
    const UTM_KEYS = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_term', 'utm_content'];

    // Penjaga agar setiap event hanya terkirim satu kali per sesi/percobaan
    const firedEvents = {
        PageView: false,
        ViewContent: false,
        Lead: false,
        QuizComplete: false,
    };

    function isPixelConfigured() {
        return typeof META_PIXEL_ID === 'string' && /^\d{8,20}$/.test(META_PIXEL_ID.trim());
    }

    function safeStorageGet(key) {
        try {
            return global.sessionStorage ? global.sessionStorage.getItem(key) : null;
        } catch (err) {
            return null;
        }
    }

    function safeStorageSet(key, value) {
        try {
            if (global.sessionStorage) {
                global.sessionStorage.setItem(key, value);
            }
        } catch (err) {
            // Abaikan error storage pada mode privasi ketat
        }
    }

    /**
     * Ambil parameter UTM dari URL saat ini atau sessionStorage agar sumber
     * kampanye tetap terbawa dari landing page sampai aplikasi kuis.
     */
    function captureUtmParams() {
        const storedRaw = safeStorageGet(UTM_STORAGE_KEY);
        let stored = {};
        if (storedRaw) {
            try {
                stored = JSON.parse(storedRaw) || {};
            } catch (err) {
                stored = {};
            }
        }

        const params = new URLSearchParams(global.location ? global.location.search : '');
        let updated = false;

        UTM_KEYS.forEach((key) => {
            const value = params.get(key);
            if (value && value.trim() !== '') {
                stored[key] = value.trim();
                updated = true;
            }
        });

        if (updated) {
            safeStorageSet(UTM_STORAGE_KEY, JSON.stringify(stored));
        }

        return stored;
    }

    /**
     * Tambahkan parameter UTM ke seluruh tautan yang mengarah ke aplikasi kuis.
     */
    function preserveUtmOnLinks() {
        if (typeof document === 'undefined') return;
        const utms = captureUtmParams();
        const entries = Object.entries(utms);
        if (!entries.length) return;

        document.querySelectorAll('a[data-utm-link]').forEach((anchor) => {
            const rawHref = anchor.getAttribute('href');
            if (!rawHref) return;

            const [basePart, hashPart] = rawHref.split('#');
            const [pathPart, queryPart] = basePart.split('?');
            const merged = new URLSearchParams(queryPart || '');

            entries.forEach(([key, val]) => {
                if (!merged.has(key)) {
                    merged.set(key, val);
                }
            });

            const queryString = merged.toString();
            const nextHref = pathPart + (queryString ? `?${queryString}` : '') + (hashPart ? `#${hashPart}` : '');
            anchor.setAttribute('href', nextHref);
        });
    }

    /**
     * Inisialisasi Meta Pixel secara aman (non-blocking jika gagal/belum diset).
     */
    function initPixel() {
        if (!isPixelConfigured()) return;

        try {
            if (!global.fbq) {
                (function (f, b, e, v, n, t, s) {
                    if (f.fbq) return;
                    n = f.fbq = function () {
                        n.callMethod ? n.callMethod.apply(n, arguments) : n.queue.push(arguments);
                    };
                    if (!f._fbq) f._fbq = n;
                    n.push = n;
                    n.loaded = true;
                    n.version = '2.0';
                    n.queue = [];
                    t = b.createElement(e);
                    t.async = true;
                    t.src = v;
                    t.onerror = function () {
                        // Aplikasi tetap berjalan normal jika skrip gagal dimuat
                    };
                    s = b.getElementsByTagName(e)[0];
                    if (s && s.parentNode) {
                        s.parentNode.insertBefore(t, s);
                    }
                })(global, document, 'script', 'https://connect.facebook.net/en_US/fbevents.js');
            }
            global.fbq('init', META_PIXEL_ID.trim());
        } catch (err) {
            // Gagal inisialisasi Pixel tidak boleh mengganggu aplikasi
        }
    }

    /**
     * Kirim event Meta Pixel tanpa data pribadi (tanpa nama atau email).
     */
    function trackOnce(eventName, payload) {
        if (firedEvents[eventName]) return false;
        firedEvents[eventName] = true;

        if (!isPixelConfigured() || typeof global.fbq !== 'function') {
            return false;
        }

        try {
            const utms = captureUtmParams();
            const safePayload = Object.assign({}, payload || {});
            // Sertakan metadata kampanye non-PII bila tersedia
            if (Object.keys(utms).length > 0) {
                safePayload.utm_source = utms.utm_source || undefined;
                safePayload.utm_campaign = utms.utm_campaign || undefined;
            }
            if (eventName === 'QuizComplete') {
                global.fbq('trackCustom', eventName, safePayload);
            } else {
                global.fbq('track', eventName, safePayload);
            }
            return true;
        } catch (err) {
            return false;
        }
    }

    function resetQuizEvents() {
        firedEvents.Lead = false;
        firedEvents.QuizComplete = false;
    }

    function bootstrap() {
        preserveUtmOnLinks();
        initPixel();
        trackOnce('PageView');
    }

    if (typeof document !== 'undefined') {
        if (document.readyState === 'loading') {
            document.addEventListener('DOMContentLoaded', bootstrap);
        } else {
            bootstrap();
        }
    }

    global.BelajarPasTracker = {
        getConfig: function () {
            return {
                pixelId: META_PIXEL_ID,
                configured: isPixelConfigured(),
                utms: captureUtmParams(),
            };
        },
        captureUtmParams: captureUtmParams,
        preserveUtmOnLinks: preserveUtmOnLinks,
        trackViewContent: function (contentName) {
            return trackOnce('ViewContent', {
                content_name: contentName || 'Informasi Kuis Gaya Belajar',
                content_category: 'learning_style_quiz',
            });
        },
        trackLead: function () {
            // Tidak pernah mengirim nama/email pengguna ke Meta Pixel
            return trackOnce('Lead', {
                content_name: 'Kuis Gaya Belajar BelajarPas',
                content_category: 'learning_style_quiz',
            });
        },
        trackQuizComplete: function () {
            return trackOnce('QuizComplete', {
                content_name: 'Hasil Kuis Gaya Belajar',
                content_category: 'learning_style_quiz',
            });
        },
        resetQuizEvents: resetQuizEvents,
    };
})(typeof window !== 'undefined' ? window : globalThis);
