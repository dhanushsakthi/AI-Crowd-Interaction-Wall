// ============================================
// APP CONTROLLER — Welcome, View Routing
// ============================================

class App {
    constructor() {
        this.currentView = null;
    }

    init() {
        this._initWelcomeScreen();
        this._initRouting();
        this._initNavigation();
        this._updateLiveClock();
    }

    // ── Welcome screen with particle animation ──
    _initWelcomeScreen() {
        const canvas = document.getElementById('welcome-canvas');
        if (!canvas) return;

        const ctx = canvas.getContext('2d');
        canvas.width = window.innerWidth;
        canvas.height = window.innerHeight;

        const particles = [];
        const numParticles = 120;
        const colors = ['#00f0ff', '#ff00e5', '#00ff88', '#a855f7'];

        for (let i = 0; i < numParticles; i++) {
            particles.push({
                x: Math.random() * canvas.width,
                y: Math.random() * canvas.height,
                vx: (Math.random() - 0.5) * 0.5,
                vy: (Math.random() - 0.5) * 0.5,
                size: Math.random() * 2 + 0.5,
                color: colors[Math.floor(Math.random() * colors.length)],
                opacity: Math.random() * 0.5 + 0.2
            });
        }

        const animate = () => {
            if (document.getElementById('welcome-screen')?.classList.contains('hidden')) return;

            ctx.clearRect(0, 0, canvas.width, canvas.height);

            // Draw connections
            particles.forEach((p, i) => {
                particles.slice(i + 1).forEach(q => {
                    const dx = p.x - q.x;
                    const dy = p.y - q.y;
                    const dist = Math.sqrt(dx * dx + dy * dy);
                    if (dist < 150) {
                        ctx.beginPath();
                        ctx.moveTo(p.x, p.y);
                        ctx.lineTo(q.x, q.y);
                        ctx.strokeStyle = `rgba(0, 240, 255, ${0.1 * (1 - dist / 150)})`;
                        ctx.lineWidth = 0.5;
                        ctx.stroke();
                    }
                });
            });

            // Draw particles
            particles.forEach(p => {
                p.x += p.vx;
                p.y += p.vy;

                // Wrap around
                if (p.x < 0) p.x = canvas.width;
                if (p.x > canvas.width) p.x = 0;
                if (p.y < 0) p.y = canvas.height;
                if (p.y > canvas.height) p.y = 0;

                ctx.beginPath();
                ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
                ctx.fillStyle = p.color;
                ctx.globalAlpha = p.opacity;
                ctx.fill();
                ctx.globalAlpha = 1;
            });

            requestAnimationFrame(animate);
        };

        animate();

        // Typewriter effect for subtitle
        this._typewriter();

        // Handle resize
        window.addEventListener('resize', () => {
            canvas.width = window.innerWidth;
            canvas.height = window.innerHeight;
        });
    }

    // ── Typewriter effect ──
    _typewriter() {
        const el = document.getElementById('welcome-typewriter');
        if (!el) return;

        const text = 'Initializing Neural Analytics Engine...';
        el.textContent = '';
        let i = 0;

        const type = () => {
            if (i < text.length) {
                el.textContent = text.substring(0, i + 1);
                i++;
                setTimeout(type, 50 + Math.random() * 30);
            }
        };

        setTimeout(type, 800);
    }

    // ── URL hash routing ──
    _initRouting() {
        const processHash = () => {
            const hash = window.location.hash;

            if (hash === '#interact' || hash === '#dashboard') {
                this._hideWelcome();
                this._showView(hash.substring(1));
            }
        };

        window.addEventListener('hashchange', processHash);

        // Check initial hash
        if (window.location.hash === '#interact' || window.location.hash === '#dashboard') {
            processHash();
        }
    }

    // ── Navigation buttons ──
    _initNavigation() {
        // Welcome screen buttons
        document.getElementById('btn-interact')?.addEventListener('click', () => {
            window.location.hash = '#interact';
        });

        document.getElementById('btn-dashboard')?.addEventListener('click', () => {
            window.location.hash = '#dashboard';
        });

        // Header nav buttons
        document.getElementById('nav-interact')?.addEventListener('click', () => {
            window.location.hash = '#interact';
        });

        document.getElementById('nav-dashboard')?.addEventListener('click', () => {
            window.location.hash = '#dashboard';
        });

        // Clear data (admin)
        document.getElementById('btn-clear-data')?.addEventListener('click', () => {
            if (confirm('⚠️ Clear all visitor data? This cannot be undone.')) {
                window.dataStore.clearAll();
                location.reload();
            }
        });
    }

    // ── Hide welcome screen ──
    _hideWelcome() {
        const welcome = document.getElementById('welcome-screen');
        if (welcome) {
            welcome.classList.add('hidden');
        }
        const app = document.getElementById('app');
        if (app) {
            app.classList.add('active');
        }
    }

    // ── Show specific view ──
    _showView(viewName) {
        // Hide all views
        document.querySelectorAll('.view').forEach(v => v.classList.remove('active'));

        // Update nav buttons
        document.querySelectorAll('.nav-btn').forEach(b => b.classList.remove('active'));

        if (viewName === 'interact') {
            document.getElementById('interaction-view')?.classList.add('active');
            document.getElementById('nav-interact')?.classList.add('active');
            if (!this._interactionInitialized) {
                window.interactionPanel.init();
                this._interactionInitialized = true;
            }
        } else if (viewName === 'dashboard') {
            document.getElementById('dashboard-view')?.classList.add('active');
            document.getElementById('nav-dashboard')?.classList.add('active');
            if (!this._dashboardInitialized) {
                window.dashboard.init();
                this._dashboardInitialized = true;
            }
        }

        this.currentView = viewName;
    }

    // ── Live clock ──
    _updateLiveClock() {
        const el = document.getElementById('live-clock');
        if (!el) return;

        const update = () => {
            const now = new Date();
            el.textContent = now.toLocaleTimeString('en-US', { hour12: false });
        };

        update();
        setInterval(update, 1000);
    }
}

// ── Initialize on DOM ready ──
document.addEventListener('DOMContentLoaded', () => {
    const app = new App();
    app.init();
});
