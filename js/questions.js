/**
 * BelajarPas — Data Pertanyaan Kuis, Profil Gaya Belajar & Sistem Penilaian
 * --------------------------------------------------------------------------
 * Total 8 pertanyaan (masing-masing 3 opsi: V = Visual, A = Auditori, K = Kinestetik).
 */
(function (global) {
    'use strict';

    const QUIZ_QUESTIONS = [
        {
            id: 1,
            question: 'Ketika mempelajari materi baru, kamu lebih mudah memahami jika:',
            options: [
                { category: 'V', label: 'A', text: 'Melihat gambar, diagram, atau ilustrasi.' },
                { category: 'A', label: 'B', text: 'Mendengarkan penjelasan orang lain.' },
                { category: 'K', label: 'C', text: 'Langsung mencoba atau mempraktikkannya.' },
            ],
        },
        {
            id: 2,
            question: 'Ketika mengingat informasi, kamu biasanya:',
            options: [
                { category: 'V', label: 'A', text: 'Mengingat bentuk tulisan, warna, atau gambar.' },
                { category: 'A', label: 'B', text: 'Mengingat suara atau penjelasan yang didengar.' },
                { category: 'K', label: 'C', text: 'Mengingat pengalaman saat melakukannya.' },
            ],
        },
        {
            id: 3,
            question: 'Saat mengikuti pembelajaran, kamu lebih suka:',
            options: [
                { category: 'V', label: 'A', text: 'Melihat presentasi, slide, atau catatan visual.' },
                { category: 'A', label: 'B', text: 'Mendengarkan guru menjelaskan materi.' },
                { category: 'K', label: 'C', text: 'Melakukan aktivitas atau praktik langsung.' },
            ],
        },
        {
            id: 4,
            question: 'Ketika mendapatkan petunjuk arah ke tempat baru, kamu lebih memilih:',
            options: [
                { category: 'V', label: 'A', text: 'Melihat peta atau petunjuk visual.' },
                { category: 'A', label: 'B', text: 'Mendengarkan arahan secara langsung.' },
                { category: 'K', label: 'C', text: 'Mengikuti arah sambil menjelajahi lokasi.' },
            ],
        },
        {
            id: 5,
            question: 'Saat mempersiapkan ujian, kamu cenderung:',
            options: [
                { category: 'V', label: 'A', text: 'Membuat rangkuman, diagram, atau mind map.' },
                { category: 'A', label: 'B', text: 'Membaca materi dengan suara keras atau berdiskusi.' },
                { category: 'K', label: 'C', text: 'Mengerjakan latihan soal dan simulasi.' },
            ],
        },
        {
            id: 6,
            question: 'Ketika mempelajari keterampilan baru, kamu lebih suka:',
            options: [
                { category: 'V', label: 'A', text: 'Melihat contoh atau demonstrasi terlebih dahulu.' },
                { category: 'A', label: 'B', text: 'Mendengarkan instruksi dan penjelasan.' },
                { category: 'K', label: 'C', text: 'Langsung mencoba sendiri.' },
            ],
        },
        {
            id: 7,
            question: 'Saat mengingat materi pelajaran, hal yang paling membantumu adalah:',
            options: [
                { category: 'V', label: 'A', text: 'Catatan berwarna, ilustrasi, dan diagram.' },
                { category: 'A', label: 'B', text: 'Penjelasan lisan, diskusi, dan rekaman suara.' },
                { category: 'K', label: 'C', text: 'Praktik, simulasi, dan aktivitas langsung.' },
            ],
        },
        {
            id: 8,
            question: 'Jika diminta menjelaskan sesuatu kepada teman, kamu biasanya:',
            options: [
                { category: 'V', label: 'A', text: 'Menggunakan gambar atau tulisan sebagai penjelasan.' },
                { category: 'A', label: 'B', text: 'Menjelaskan secara lisan dan berdiskusi.' },
                { category: 'K', label: 'C', text: 'Memberikan contoh langsung atau memperagakannya.' },
            ],
        },
    ];

    const LEARNING_PROFILES = {
        V: {
            code: 'V',
            name: 'Visual',
            cssClass: 'visual',
            description: 'Kamu cenderung lebih mudah memahami informasi melalui gambar, warna, tulisan, diagram, dan tampilan visual.',
            tips: [
                'Gunakan mind map untuk merangkum materi.',
                'Buat catatan dengan warna berbeda untuk setiap topik.',
                'Gunakan diagram, infografis, dan video pembelajaran.',
                'Susun materi menjadi poin-poin yang mudah dilihat.',
            ],
        },
        A: {
            code: 'A',
            name: 'Auditori',
            cssClass: 'auditori',
            description: 'Kamu cenderung lebih mudah memahami informasi melalui suara, penjelasan lisan, diskusi, dan percakapan.',
            tips: [
                'Coba diskusikan materi dengan teman.',
                'Jelaskan kembali materi menggunakan kata-katamu sendiri.',
                'Gunakan rekaman suara untuk mengulang materi.',
                'Dengarkan podcast atau penjelasan pembelajaran.',
            ],
        },
        K: {
            code: 'K',
            name: 'Kinestetik',
            cssClass: 'kinestetik',
            description: 'Kamu cenderung lebih mudah memahami informasi melalui aktivitas, pengalaman, praktik, dan keterlibatan langsung.',
            tips: [
                'Perbanyak latihan soal dan praktik langsung.',
                'Gunakan simulasi untuk memahami konsep.',
                'Belajar sambil melakukan aktivitas sederhana.',
                'Buat proyek kecil untuk menerapkan materi.',
            ],
        },
    };

    /**
     * Hitung skor V, A, K dari array/map jawaban dan tangani kondisi seri.
     * @param {Object|Array} answers - pasangan index/id pertanyaan ke 'V' | 'A' | 'K'
     * @returns {Object} ringkasan skor, kategori pemenang, dan profil lengkap
     */
    function calculateLearningStyleResult(answers) {
        const counts = { V: 0, A: 0, K: 0 };

        QUIZ_QUESTIONS.forEach((q, idx) => {
            const val = Array.isArray(answers) ? answers[idx] : answers[q.id];
            if (val === 'V' || val === 'A' || val === 'K') {
                counts[val] += 1;
            }
        });

        const total = counts.V + counts.A + counts.K;
        const maxScore = Math.max(counts.V, counts.A, counts.K);

        // Ambil seluruh kategori dengan skor tertinggi (otomatis menangani seri)
        const winners = ['V', 'A', 'K'].filter((code) => counts[code] === maxScore);
        const isTie = winners.length > 1;

        const percentages = {
            V: total > 0 ? Math.round((counts.V / total) * 100) : 0,
            A: total > 0 ? Math.round((counts.A / total) * 100) : 0,
            K: total > 0 ? Math.round((counts.K / total) * 100) : 0,
        };

        const winnerProfiles = winners.map((code) => LEARNING_PROFILES[code]);
        const headlineLabel = isTie
            ? `Kombinasi ${winnerProfiles.map((p) => p.name).join(' & ')}`
            : winnerProfiles[0].name;

        return {
            counts: counts,
            percentages: percentages,
            total: total,
            maxScore: maxScore,
            winners: winners,
            isTie: isTie,
            headlineLabel: headlineLabel,
            profiles: winnerProfiles,
        };
    }

    global.BelajarPasQuizData = {
        questions: QUIZ_QUESTIONS,
        profiles: LEARNING_PROFILES,
        calculateResult: calculateLearningStyleResult,
    };
})(typeof window !== 'undefined' ? window : globalThis);
