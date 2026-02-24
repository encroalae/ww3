/* ========== SFX ENGINE (Web Audio API) ========== */
class SFXEngine {
    constructor() {
        this.ctx = null;
        this.enabled = false;
        this.initialized = false;
    }

    init() {
        if (this.initialized) return;
        try {
            this.ctx = new (window.AudioContext || window.webkitAudioContext)();
            this.initialized = true;
        } catch (e) {
            console.warn('Web Audio API not supported');
        }
    }

    _play(freq, type, duration, volume = 0.15, ramp = true) {
        if (!this.enabled || !this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        osc.connect(gain);
        gain.connect(this.ctx.destination);

        osc.type = type;
        osc.frequency.setValueAtTime(freq, this.ctx.currentTime);
        gain.gain.setValueAtTime(volume, this.ctx.currentTime);

        if (ramp) {
            gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + duration);
        }

        osc.start(this.ctx.currentTime);
        osc.stop(this.ctx.currentTime + duration);
    }

    // Soft click for buttons
    click() {
        this._play(800, 'sine', 0.08, 0.1);
        setTimeout(() => this._play(1200, 'sine', 0.05, 0.06), 30);
    }

    // Whoosh for page transitions
    whoosh() {
        if (!this.enabled || !this.ctx) return;
        if (this.ctx.state === 'suspended') this.ctx.resume();

        const osc = this.ctx.createOscillator();
        const gain = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        osc.connect(filter);
        filter.connect(gain);
        gain.connect(this.ctx.destination);

        osc.type = 'sawtooth';
        osc.frequency.setValueAtTime(200, this.ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(800, this.ctx.currentTime + 0.15);
        osc.frequency.exponentialRampToValueAtTime(100, this.ctx.currentTime + 0.35);

        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(2000, this.ctx.currentTime);
        filter.frequency.exponentialRampToValueAtTime(400, this.ctx.currentTime + 0.35);

        gain.gain.setValueAtTime(0.06, this.ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, this.ctx.currentTime + 0.35);

        osc.start(this.ctx.currentTime);
        osc.stop(this.ctx.currentTime + 0.4);
    }

    // Pop for hover/reveal
    pop() {
        this._play(600, 'sine', 0.06, 0.05);
    }

    // Correct answer chime
    correct() {
        this._play(523, 'sine', 0.15, 0.12);
        setTimeout(() => this._play(659, 'sine', 0.15, 0.12), 100);
        setTimeout(() => this._play(784, 'sine', 0.25, 0.14), 200);
    }

    // Wrong answer buzz
    wrong() {
        this._play(200, 'square', 0.12, 0.08);
        setTimeout(() => this._play(180, 'square', 0.15, 0.06), 100);
    }

    // Quiz select option tick
    select() {
        this._play(1000, 'sine', 0.05, 0.08);
    }

    // Theme toggle
    toggle() {
        this._play(440, 'triangle', 0.1, 0.08);
        setTimeout(() => this._play(660, 'triangle', 0.12, 0.06), 80);
    }

    // Counter tick
    tick() {
        this._play(1400, 'sine', 0.02, 0.03);
    }

    // Achievement / result reveal
    reveal() {
        const notes = [392, 440, 494, 523, 587, 659];
        notes.forEach((freq, i) => {
            setTimeout(() => this._play(freq, 'sine', 0.18, 0.08), i * 60);
        });
    }

    // Subtle hover
    hover() {
        this._play(900, 'sine', 0.03, 0.03);
    }
}

const sfx = new SFXEngine();

/* ========== MAIN APP ========== */
document.addEventListener('DOMContentLoaded', () => {

    // ========== SCROLL ANIMATIONS (Intersection Observer) ==========
    const observer = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('visible');
                // Animate chart bars
                if (entry.target.classList.contains('chart-bar-fill')) {
                    entry.target.style.width = entry.target.dataset.width;
                }
            }
        });
    }, { threshold: 0.05, rootMargin: '0px 0px -20px 0px' });

    document.querySelectorAll('.fade-up, .fade-right, .fade-left, .scale-in, .chart-bar-fill').forEach(el => {
        observer.observe(el);
    });

    // ========== PROGRESS BAR ==========
    const progressBar = document.getElementById('progress-bar');
    const updateProgress = () => {
        const scrollTop = window.scrollY;
        const docHeight = document.documentElement.scrollHeight - window.innerHeight;
        const progress = (scrollTop / docHeight) * 100;
        progressBar.style.width = progress + '%';
    };
    window.addEventListener('scroll', updateProgress, { passive: true });

    // ========== NAVBAR HIDE/SHOW ON SCROLL ==========
    const navbar = document.querySelector('.navbar');
    let lastScroll = 0;
    window.addEventListener('scroll', () => {
        const current = window.scrollY;
        if (current > lastScroll && current > 100) {
            navbar.classList.add('hidden');
        } else {
            navbar.classList.remove('hidden');
        }
        lastScroll = current;
    }, { passive: true });

    // ========== LESSON PAGINATION LOGIC ==========
    const pages = document.querySelectorAll('.lesson-page');
    const navLinks = document.querySelectorAll('.nav-links a');

    function showPage(pageId, recordHistory = true) {
        const targetPage = document.getElementById(pageId);
        if (!targetPage) return;

        // Play page transition SFX
        sfx.whoosh();

        // Hide all pages
        pages.forEach(page => {
            page.classList.remove('active');
            page.classList.remove('visible');
        });

        // Show target page
        targetPage.classList.add('active');

        // Re-observe animations for new page
        setTimeout(() => {
            targetPage.querySelectorAll('.fade-up, .fade-right, .fade-left, .scale-in').forEach(el => {
                observer.observe(el);
            });
        }, 50);

        // Scroll to top
        window.scrollTo({ top: 0, behavior: 'smooth' });

        // Update active nav link
        navLinks.forEach(link => {
            link.classList.remove('active');
            if (link.getAttribute('href') === '#' + pageId) {
                link.classList.add('active');
            }
        });

        // Update URL hash without jumping
        if (recordHistory) {
            history.pushState(null, null, '#' + pageId);
        }

        // Update progress bar based on page relative position
        const pageList = Array.from(pages);
        const index = pageList.indexOf(targetPage);
        const progress = ((index + 1) / pageList.length) * 100;
        progressBar.style.width = progress + '%';
    }

    // Handle Nav Clicks
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            sfx.click();
            const id = link.getAttribute('href').substring(1);
            showPage(id);
        });
    });

    // Handle Next/Prev Buttons
    document.addEventListener('click', (e) => {
        if (e.target.classList.contains('btn-next')) {
            sfx.click();
            const currentId = e.target.closest('.lesson-page').id;
            const pageList = Array.from(pages);
            const currentIndex = pageList.findIndex(p => p.id === currentId);
            if (currentIndex < pageList.length - 1) {
                showPage(pageList[currentIndex + 1].id);
            }
        }
        if (e.target.classList.contains('btn-prev')) {
            sfx.click();
            const currentId = e.target.closest('.lesson-page').id;
            const pageList = Array.from(pages);
            const currentIndex = pageList.findIndex(p => p.id === currentId);
            if (currentIndex > 0) {
                showPage(pageList[currentIndex - 1].id);
            }
        }
    });

    // Handle direct URL hash
    const hash = window.location.hash.substring(1);
    if (hash && document.getElementById(hash)) {
        showPage(hash);
    } else {
        showPage('intro');
    }

    // ========== DARK MODE ==========
    const themeBtn = document.getElementById('theme-toggle');
    const savedTheme = localStorage.getItem('ww2-theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    updateThemeIcon(savedTheme);

    themeBtn.addEventListener('click', () => {
        sfx.toggle();
        const current = document.documentElement.getAttribute('data-theme');
        const next = current === 'dark' ? 'light' : 'dark';
        document.documentElement.setAttribute('data-theme', next);
        localStorage.setItem('ww2-theme', next);
        updateThemeIcon(next);
    });

    function updateThemeIcon(theme) {
        themeBtn.textContent = theme === 'dark' ? '☀️' : '🌙';
    }

    // ========== SOUND TOGGLE ==========
    const soundBtn = document.getElementById('sound-toggle');
    soundBtn.addEventListener('click', () => {
        sfx.init(); // Initialize audio context on first user interaction
        sfx.enabled = !sfx.enabled;
        soundBtn.textContent = sfx.enabled ? '🔊' : '🔇';
        if (sfx.enabled) sfx.click();
    });

    // ========== MOBILE MENU ==========
    const mobileMenuBtn = document.getElementById('mobile-menu-btn');
    const navLinksContainer = document.querySelector('.nav-links');
    if (mobileMenuBtn) {
        mobileMenuBtn.addEventListener('click', () => {
            sfx.click();
            navLinksContainer.classList.toggle('show');
        });
        navLinksContainer.querySelectorAll('a').forEach(link => {
            link.addEventListener('click', () => navLinksContainer.classList.remove('show'));
        });
    }

    // ========== ANIMATED COUNTERS ==========
    const counters = document.querySelectorAll('.stat-number');
    const counterObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting && !entry.target.dataset.counted) {
                entry.target.dataset.counted = 'true';
                animateCounter(entry.target);
            }
        });
    }, { threshold: 0.5 });

    counters.forEach(c => counterObserver.observe(c));

    function animateCounter(el) {
        const target = parseInt(el.dataset.target);
        const suffix = el.dataset.suffix || '';
        const duration = 2000;
        const start = performance.now();
        let lastTick = 0;

        function update(now) {
            const elapsed = now - start;
            const progress = Math.min(elapsed / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3);
            const current = Math.floor(eased * target);

            // SFX tick every ~5% progress
            const tickInterval = Math.floor(target * 0.05) || 1;
            if (current !== lastTick && current % tickInterval === 0) {
                sfx.tick();
                lastTick = current;
            }

            el.textContent = current.toLocaleString('ar-EG') + suffix;
            if (progress < 1) requestAnimationFrame(update);
        }
        requestAnimationFrame(update);
    }

    // ========== STEP-BY-STEP QUIZ ==========
    const quizData = [
        {
            q: 'متى بدأت الحرب العالمية الثانية؟',
            options: ['1935', '1939', '1941', '1945'],
            correct: 1,
            topic: 'الأحداث',
            section: 'events'
        },
        {
            q: 'ما هي المعاهدة التي أذلت ألمانيا بعد الحرب العالمية الأولى؟',
            options: ['معاهدة وستفاليا', 'معاهدة فرساي', 'معاهدة لوزان', 'معاهدة باريس'],
            correct: 1,
            topic: 'الأسباب',
            section: 'causes'
        },
        {
            q: 'في أي سنة وصل هتلر إلى السلطة كمستشار لألمانيا؟',
            options: ['1929', '1931', '1933', '1936'],
            correct: 2,
            topic: 'هتلر وألمانيا',
            section: 'hitler'
        },
        {
            q: 'ما اسم الكتاب الذي ألّفه هتلر في السجن؟',
            options: ['إرادة القوة', 'كفاحي (Mein Kampf)', 'الأمير', 'رأس المال'],
            correct: 1,
            topic: 'هتلر وألمانيا',
            section: 'hitler'
        },
        {
            q: 'ما هو تكتيك «الحرب الخاطفة» (Blitzkrieg)؟',
            options: ['حصار طويل الأمد', 'هجوم سريع بالدبابات والطائرات معًا', 'حرب الغواصات', 'قصف جوي مكثف فقط'],
            correct: 1,
            topic: 'هتلر وألمانيا',
            section: 'hitler'
        },
        {
            q: 'ماذا كانت قوانين نورمبرغ (1935)؟',
            options: ['قوانين اقتصادية لإنعاش الصناعة', 'قوانين عنصرية جرّدت اليهود من حقوقهم', 'اتفاقيات سلام مع فرنسا', 'قوانين تنظيم الجيش الألماني'],
            correct: 1,
            topic: 'هتلر وألمانيا',
            section: 'hitler'
        },
        {
            q: 'ماذا كان إنزال النورماندي؟',
            options: ['هجوم ألماني على بريطانيا', 'إنزال الحلفاء في فرنسا 1944', 'غزو اليابان', 'معركة بحرية في المحيط الهادئ'],
            correct: 1,
            topic: 'الأحداث',
            section: 'events'
        },
        {
            q: 'كم عدد ضحايا الهولوكوست التقريبي من اليهود؟',
            options: ['مليون', '3 ملايين', '6 ملايين', '10 ملايين'],
            correct: 2,
            topic: 'هتلر وألمانيا',
            section: 'hitler'
        },
        {
            q: 'كيف انتهت حياة هتلر؟',
            options: ['أُسر من قبل الحلفاء', 'فرّ إلى أمريكا الجنوبية', 'انتحر في مخبئه ببرلين', 'قُتل في معركة'],
            correct: 2,
            topic: 'هتلر وألمانيا',
            section: 'hitler'
        },
        {
            q: 'ما المنظمة الدولية التي تأسست بعد الحرب لحفظ السلام؟',
            options: ['عصبة الأمم', 'حلف الناتو', 'الأمم المتحدة', 'الاتحاد الأوروبي'],
            correct: 2,
            topic: 'النتائج',
            section: 'results'
        }
    ];

    let currentQ = 0;
    let quizAnswers = new Array(quizData.length).fill(-1);

    const quizBody = document.getElementById('quiz-body');
    const quizProgress = document.getElementById('quiz-progress-fill');
    const quizCounter = document.getElementById('quiz-counter');
    const quizPrevBtn = document.getElementById('quiz-prev');
    const quizNextBtn = document.getElementById('quiz-next');
    const quizSubmitBtn = document.getElementById('quiz-final-submit');
    const quizResultDiv = document.getElementById('quiz-result');
    const quizCard = document.getElementById('quiz-card');

    function renderQuestion(index) {
        const item = quizData[index];
        const pct = ((index + 1) / quizData.length) * 100;
        quizProgress.style.width = pct + '%';
        quizCounter.textContent = `السؤال ${index + 1} من ${quizData.length}`;

        quizBody.style.opacity = '0';
        quizBody.style.transform = 'translateX(20px)';

        setTimeout(() => {
            quizBody.innerHTML = `
                <h4 class="quiz-q-text"><span class="q-number">${index + 1}</span>${item.q}</h4>
                <div class="quiz-options">
                    ${item.options.map((opt, j) => `
                        <label class="quiz-option ${quizAnswers[index] === j ? 'selected' : ''}" data-opt="${j}">
                            <span class="radio"></span>
                            <span>${opt}</span>
                        </label>
                    `).join('')}
                </div>
            `;

            document.querySelectorAll('#quiz-body .quiz-option').forEach((opt, i) => {
                // Stagger option appearance
                opt.style.opacity = '0';
                opt.style.transform = 'translateY(10px)';
                setTimeout(() => {
                    opt.style.transition = 'all 0.3s cubic-bezier(0.16, 1, 0.3, 1)';
                    opt.style.opacity = '1';
                    opt.style.transform = 'translateY(0)';
                }, 50 + i * 60);

                opt.addEventListener('click', () => {
                    sfx.select();
                    quizAnswers[index] = parseInt(opt.dataset.opt);
                    document.querySelectorAll('#quiz-body .quiz-option').forEach(o => o.classList.remove('selected'));
                    opt.classList.add('selected');
                });
            });

            quizBody.style.opacity = '1';
            quizBody.style.transform = 'translateX(0)';
        }, 200);

        quizPrevBtn.style.display = index === 0 ? 'none' : 'inline-flex';
        if (index === quizData.length - 1) {
            quizNextBtn.style.display = 'none';
            quizSubmitBtn.style.display = 'inline-flex';
        } else {
            quizNextBtn.style.display = 'inline-flex';
            quizSubmitBtn.style.display = 'none';
        }
    }

    if (quizPrevBtn) {
        quizPrevBtn.addEventListener('click', () => {
            sfx.click();
            if (currentQ > 0) { currentQ--; renderQuestion(currentQ); }
        });
    }

    if (quizNextBtn) {
        quizNextBtn.addEventListener('click', () => {
            sfx.click();
            if (currentQ < quizData.length - 1) { currentQ++; renderQuestion(currentQ); }
        });
    }

    if (quizSubmitBtn) {
        quizSubmitBtn.addEventListener('click', () => {
            sfx.click();
            let score = 0;
            const wrongTopics = {};

            quizData.forEach((item, i) => {
                if (quizAnswers[i] === item.correct) {
                    score++;
                } else {
                    if (!wrongTopics[item.section]) {
                        wrongTopics[item.section] = { name: item.topic, questions: [] };
                    }
                    wrongTopics[item.section].questions.push(item.q);
                }
            });

            const pct = Math.round((score / quizData.length) * 100);
            let emoji, msg, cls;
            if (pct === 100) { emoji = '🏆'; msg = 'ممتاز! أحسنت، لقد أتقنت الدرس بالكامل!'; cls = 'perfect'; }
            else if (pct >= 70) { emoji = '👏'; msg = 'جيد جدًا! لكن هناك بعض النقاط التي تحتاج مراجعتها.'; cls = 'good'; }
            else if (pct >= 50) { emoji = '📖'; msg = 'لا بأس، لكنك تحتاج مراجعة عدة أجزاء من الدرس.'; cls = 'ok'; }
            else { emoji = '💪'; msg = 'تحتاج مراجعة الدرس بشكل أعمق. لا تستسلم!'; cls = 'weak'; }

            // SFX based on score
            setTimeout(() => {
                if (pct >= 70) sfx.correct();
                else sfx.wrong();
            }, 300);
            setTimeout(() => sfx.reveal(), 600);

            let reviewHTML = '';
            const sectionKeys = Object.keys(wrongTopics);
            if (sectionKeys.length > 0) {
                reviewHTML = `<div class="review-sections"><h4>📋 الأجزاء التي تحتاج مراجعتها:</h4><ul>`;
                sectionKeys.forEach(key => {
                    const t = wrongTopics[key];
                    reviewHTML += `<li><a href="#${key}" class="review-link">📌 ${t.name}</a><span class="review-count">${t.questions.length} ${t.questions.length === 1 ? 'سؤال' : 'أسئلة'} خاطئ</span></li>`;
                });
                reviewHTML += `</ul></div>`;
            }

            quizCard.style.display = 'none';
            quizResultDiv.style.display = 'block';
            quizResultDiv.className = 'quiz-result ' + cls;
            quizResultDiv.innerHTML = `
                <div class="result-emoji">${emoji}</div>
                <div class="result-score">${score} / ${quizData.length}</div>
                <div class="result-pct">${pct}%</div>
                <p class="result-msg">${msg}</p>
                ${reviewHTML}
                <button class="quiz-btn retry-btn" id="quiz-retry">🔄 أعد الاختبار</button>
            `;

            document.getElementById('quiz-retry').addEventListener('click', () => {
                sfx.click();
                currentQ = 0;
                quizAnswers = new Array(quizData.length).fill(-1);
                quizCard.style.display = 'block';
                quizResultDiv.style.display = 'none';
                renderQuestion(0);
            });

            // Set up review link clicks
            document.querySelectorAll('.review-link').forEach(link => {
                link.addEventListener('click', (e) => {
                    e.preventDefault();
                    sfx.click();
                    const id = link.getAttribute('href').substring(1);
                    showPage(id);
                });
            });
        });
    }

    // Init quiz
    if (quizBody) renderQuestion(0);

    // ========== HERO PARTICLES (enhanced) ==========
    const particlesContainer = document.querySelector('.hero-particles');
    if (particlesContainer) {
        for (let i = 0; i < 50; i++) {
            const p = document.createElement('div');
            p.className = 'particle';
            p.style.left = Math.random() * 100 + '%';
            p.style.top = Math.random() * 100 + '%';
            p.style.animationDelay = Math.random() * 8 + 's';
            p.style.animationDuration = (4 + Math.random() * 8) + 's';
            // Random sizes
            const size = 2 + Math.random() * 4;
            p.style.width = size + 'px';
            p.style.height = size + 'px';
            p.style.opacity = (0.2 + Math.random() * 0.5).toString();
            particlesContainer.appendChild(p);
        }
    }

    // ========== IMAGE LAZY LOAD ==========
    const imgObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                const img = entry.target;
                if (img.dataset.src) {
                    img.src = img.dataset.src;
                    img.removeAttribute('data-src');
                }
                imgObserver.unobserve(img);
            }
        });
    }, { rootMargin: '100px' });

    document.querySelectorAll('img[data-src]').forEach(img => imgObserver.observe(img));

    // ========== AUDIO PLAYBACK PER CARD ==========
    let currentAudio = null;
    let currentBtn = null;

    document.querySelectorAll('.audio-play-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const card = btn.closest('[data-audio]');
            if (!card) return;

            const audioFile = card.dataset.audio;

            // If same button clicked while playing → stop
            if (currentBtn === btn && currentAudio && !currentAudio.paused) {
                currentAudio.pause();
                currentAudio.currentTime = 0;
                btn.textContent = '🔊';
                btn.classList.remove('playing');
                currentAudio = null;
                currentBtn = null;
                return;
            }

            // Stop any currently playing audio
            if (currentAudio) {
                currentAudio.pause();
                currentAudio.currentTime = 0;
                if (currentBtn) {
                    currentBtn.textContent = '🔊';
                    currentBtn.classList.remove('playing');
                }
            }

            // Play new audio
            const audio = new Audio(audioFile);
            currentAudio = audio;
            currentBtn = btn;

            btn.textContent = '⏸️';
            btn.classList.add('playing');

            audio.play().catch(err => {
                console.warn('Audio playback failed:', err);
                btn.textContent = '🔊';
                btn.classList.remove('playing');
            });

            audio.addEventListener('ended', () => {
                btn.textContent = '🔊';
                btn.classList.remove('playing');
                currentAudio = null;
                currentBtn = null;
            });
        });
    });

    // ========== CARD HOVER SFX ==========
    document.querySelectorAll('.card, .flag-item, .timeline-item').forEach(el => {
        el.addEventListener('mouseenter', () => sfx.hover());
    });

    // ========== BUTTON HOVER SFX ==========
    document.querySelectorAll('.btn-next, .btn-prev, .quiz-nav-btn, .nav-btn').forEach(btn => {
        btn.addEventListener('mouseenter', () => sfx.pop());
    });

    // ========== SUBTLE TILT EFFECT ON CARDS ==========
    document.querySelectorAll('.cause-card, .result-card').forEach(card => {
        card.addEventListener('mousemove', (e) => {
            const rect = card.getBoundingClientRect();
            const x = e.clientX - rect.left;
            const y = e.clientY - rect.top;
            const centerX = rect.width / 2;
            const centerY = rect.height / 2;
            const rotateX = ((y - centerY) / centerY) * -2;
            const rotateY = ((x - centerX) / centerX) * 2;
            card.style.transform = `perspective(1000px) rotateX(${rotateX}deg) rotateY(${rotateY}deg) translateY(-4px)`;
        });

        card.addEventListener('mouseleave', () => {
            card.style.transform = '';
        });
    });

    // ========== PARALLAX ON HERO ==========
    const heroContent = document.querySelector('.hero-content');
    if (heroContent) {
        window.addEventListener('scroll', () => {
            const scrollY = window.scrollY;
            if (scrollY < window.innerHeight) {
                const parallax = scrollY * 0.3;
                heroContent.style.transform = `translateY(${parallax}px)`;
                heroContent.style.opacity = 1 - (scrollY / (window.innerHeight * 0.8));
            }
        }, { passive: true });
    }

    // ========== SMOOTH SECTION ICON BOUNCE ==========
    const iconObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('icon-bounce');
            }
        });
    }, { threshold: 0.5 });

    document.querySelectorAll('.section-icon').forEach(icon => {
        iconObserver.observe(icon);
    });

    // ========== TIMELINE DOT GLOW ON SCROLL ==========
    const dotObserver = new IntersectionObserver((entries) => {
        entries.forEach(entry => {
            if (entry.isIntersecting) {
                entry.target.classList.add('dot-glow');
            }
        });
    }, { threshold: 0.8 });

    document.querySelectorAll('.timeline-dot').forEach(dot => {
        dotObserver.observe(dot);
    });
});
