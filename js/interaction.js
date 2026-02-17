// ============================================
// INTERACTION PANEL — Visitor Input Logic
// ============================================

class InteractionPanel {
    constructor() {
        this.selectedMood = null;
        this.selectedPollOption = null;
        this.currentQuestionIndex = 0;
        this.cooldownActive = false;
        this.cooldownSeconds = 0;

        this.questions = [
            {
                id: 'q1',
                text: 'Which AI technology excites you the most?',
                options: ['Machine Learning', 'Computer Vision', 'Natural Language AI', 'Robotics']
            },
            {
                id: 'q2',
                text: 'How do you think AI will impact education?',
                options: ['Personalized Learning', 'Automated Grading', 'Virtual Tutors', 'Not Much Change']
            },
            {
                id: 'q3',
                text: 'What\'s your biggest concern about AI?',
                options: ['Job Displacement', 'Privacy Issues', 'AI Bias', 'Superintelligence']
            },
            {
                id: 'q4',
                text: 'Which field will AI transform the most?',
                options: ['Healthcare', 'Transportation', 'Entertainment', 'Finance']
            },
            {
                id: 'q5',
                text: 'What would you build with unlimited AI power?',
                options: ['Cure Diseases', 'Explore Space', 'Solve Climate Change', 'Create Art']
            }
        ];
    }

    init() {
        this._renderPollQuestion();
        this._bindMoodButtons();
        this._bindPollOptions();
        this._bindTextInput();
        this._bindSubmit();
    }

    // ── Render current poll question ──
    _renderPollQuestion() {
        const q = this.questions[this.currentQuestionIndex];
        const questionEl = document.getElementById('poll-question');
        const optionsEl = document.getElementById('poll-options');

        if (questionEl) questionEl.textContent = q.text;
        if (optionsEl) {
            optionsEl.innerHTML = q.options.map((opt, i) => `
        <button class="poll-option" data-choice="${opt}" id="poll-opt-${i}">
          <span class="option-marker">${String.fromCharCode(65 + i)}</span>
          <span>${opt}</span>
        </button>
      `).join('');
            this._bindPollOptions();
        }
        this.selectedPollOption = null;
    }

    // ── Mood button handlers ──
    _bindMoodButtons() {
        document.querySelectorAll('.mood-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                // Remove previous selection
                document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                this.selectedMood = btn.dataset.mood;

                // Ripple effect
                this._createRipple(e, btn);
            });
        });
    }

    // ── Poll option handlers ──
    _bindPollOptions() {
        document.querySelectorAll('.poll-option').forEach(btn => {
            btn.addEventListener('click', (e) => {
                document.querySelectorAll('.poll-option').forEach(b => b.classList.remove('selected'));
                btn.classList.add('selected');
                this.selectedPollOption = btn.dataset.choice;
            });
        });
    }

    // ── Text input ──
    _bindTextInput() {
        const input = document.getElementById('thought-input');
        const counter = document.getElementById('char-count');
        if (input && counter) {
            input.addEventListener('input', () => {
                const len = input.value.length;
                counter.textContent = `${len}/200`;
                if (len > 200) {
                    input.value = input.value.substring(0, 200);
                    counter.textContent = '200/200';
                }
            });
        }
    }

    // ── Submit handler ──
    _bindSubmit() {
        const btn = document.getElementById('submit-btn');
        if (!btn) return;

        btn.addEventListener('click', () => {
            if (this.cooldownActive) return;

            const visitorName = document.getElementById('visitor-name')?.value?.trim() || 'Anonymous';
            let submitted = false;

            // Submit mood
            if (this.selectedMood) {
                window.dataStore.addMood(this.selectedMood, visitorName);
                submitted = true;
            }

            // Submit poll
            if (this.selectedPollOption) {
                const q = this.questions[this.currentQuestionIndex];
                window.dataStore.addPollResponse(q.id, this.selectedPollOption, visitorName);
                submitted = true;
            }

            // Submit thought
            const thoughtInput = document.getElementById('thought-input');
            const thought = thoughtInput?.value?.trim();
            if (thought) {
                window.dataStore.addThought(thought, visitorName);
                submitted = true;
            }

            if (!submitted) return;

            // Play sound
            this._playSubmitSound();

            // Show success
            this._showSuccess();

            // Reset form
            this._resetForm();

            // Rotate to next question
            this.currentQuestionIndex = (this.currentQuestionIndex + 1) % this.questions.length;
            this._renderPollQuestion();

            // Start cooldown
            this._startCooldown(5);
        });
    }

    // ── Ripple effect ──
    _createRipple(e, element) {
        const ripple = document.createElement('span');
        ripple.classList.add('ripple');
        const rect = element.getBoundingClientRect();
        const size = Math.max(rect.width, rect.height);
        ripple.style.width = ripple.style.height = size + 'px';
        ripple.style.left = (e.clientX - rect.left - size / 2) + 'px';
        ripple.style.top = (e.clientY - rect.top - size / 2) + 'px';
        element.appendChild(ripple);
        setTimeout(() => ripple.remove(), 600);
    }

    // ── Submit sound (Web Audio API) ──
    _playSubmitSound() {
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();

            // Rising chime effect
            [440, 554, 659, 880].forEach((freq, i) => {
                const osc = ctx.createOscillator();
                const gain = ctx.createGain();
                osc.connect(gain);
                gain.connect(ctx.destination);
                osc.type = 'sine';
                osc.frequency.setValueAtTime(freq, ctx.currentTime + i * 0.1);
                gain.gain.setValueAtTime(0.08, ctx.currentTime + i * 0.1);
                gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + i * 0.1 + 0.3);
                osc.start(ctx.currentTime + i * 0.1);
                osc.stop(ctx.currentTime + i * 0.1 + 0.3);
            });
        } catch (e) {
            // Audio not supported, no problem
        }
    }

    // ── Success overlay ──
    _showSuccess() {
        const overlay = document.getElementById('success-overlay');
        if (!overlay) return;

        // Create confetti
        this._spawnConfetti();

        overlay.classList.add('show');
        setTimeout(() => overlay.classList.remove('show'), 2000);
    }

    // ── Confetti particles ──
    _spawnConfetti() {
        const canvas = document.getElementById('confetti-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        const particles = [];
        const colors = ['#00f0ff', '#ff00e5', '#00ff88', '#facc15', '#ff6b35', '#a855f7'];

        for (let i = 0; i < 80; i++) {
            particles.push({
                x: Math.random() * canvas.width,
                y: -20 - Math.random() * 100,
                vx: (Math.random() - 0.5) * 6,
                vy: Math.random() * 4 + 2,
                size: Math.random() * 8 + 3,
                color: colors[Math.floor(Math.random() * colors.length)],
                rotation: Math.random() * 360,
                rotationSpeed: (Math.random() - 0.5) * 10,
                opacity: 1
            });
        }

        let frame = 0;
        const maxFrames = 120;

        function animate() {
            ctx.clearRect(0, 0, canvas.width, canvas.height);
            particles.forEach(p => {
                p.x += p.vx;
                p.y += p.vy;
                p.vy += 0.1; // gravity
                p.rotation += p.rotationSpeed;
                p.opacity -= 0.008;

                if (p.opacity <= 0) return;

                ctx.save();
                ctx.translate(p.x, p.y);
                ctx.rotate(p.rotation * Math.PI / 180);
                ctx.globalAlpha = p.opacity;
                ctx.fillStyle = p.color;
                ctx.fillRect(-p.size / 2, -p.size / 2, p.size, p.size * 0.6);
                ctx.restore();
            });

            frame++;
            if (frame < maxFrames) requestAnimationFrame(animate);
            else ctx.clearRect(0, 0, canvas.width, canvas.height);
        }

        animate();
    }

    // ── Reset interaction form ──
    _resetForm() {
        this.selectedMood = null;
        this.selectedPollOption = null;
        document.querySelectorAll('.mood-btn').forEach(b => b.classList.remove('selected'));
        document.querySelectorAll('.poll-option').forEach(b => b.classList.remove('selected'));
        const thoughtInput = document.getElementById('thought-input');
        if (thoughtInput) thoughtInput.value = '';
        const counter = document.getElementById('char-count');
        if (counter) counter.textContent = '0/200';
    }

    // ── Cooldown timer ──
    _startCooldown(seconds) {
        this.cooldownActive = true;
        this.cooldownSeconds = seconds;
        const btn = document.getElementById('submit-btn');
        const cooldownEl = document.getElementById('cooldown-text');

        if (btn) btn.disabled = true;

        const interval = setInterval(() => {
            this.cooldownSeconds--;
            if (cooldownEl) cooldownEl.textContent = `Please wait ${this.cooldownSeconds}s before next submission`;

            if (this.cooldownSeconds <= 0) {
                clearInterval(interval);
                this.cooldownActive = false;
                if (btn) btn.disabled = false;
                if (cooldownEl) cooldownEl.textContent = '';
            }
        }, 1000);
    }
}

window.interactionPanel = new InteractionPanel();
