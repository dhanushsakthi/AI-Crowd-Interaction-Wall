// ============================================
// DASHBOARD — Charts, Counters, Heatmap, Feed
// ============================================

class Dashboard {
    constructor() {
        this.charts = {};
        this.updateInterval = null;
        this.previousStats = null;
    }

    init() {
        this._initCharts();
        this._startUpdates();
        this._listenForSync();
    }

    // ── Initialize all Chart.js charts ──
    _initCharts() {
        const chartDefaults = {
            responsive: true,
            maintainAspectRatio: false,
            animation: { duration: 800, easing: 'easeInOutQuart' },
            plugins: {
                legend: {
                    labels: {
                        color: '#94a3b8',
                        font: { family: 'Inter', size: 12 },
                        padding: 16
                    }
                }
            },
            scales: {}
        };

        // Mood Pie Chart
        const moodCtx = document.getElementById('mood-chart')?.getContext('2d');
        if (moodCtx) {
            this.charts.mood = new Chart(moodCtx, {
                type: 'doughnut',
                data: {
                    labels: ['Happy 😊', 'Neutral 😐', 'Excited 🤩', 'Curious 🤔'],
                    datasets: [{
                        data: [0, 0, 0, 0],
                        backgroundColor: [
                            'rgba(0, 255, 136, 0.7)',
                            'rgba(59, 130, 246, 0.7)',
                            'rgba(255, 107, 53, 0.7)',
                            'rgba(168, 85, 247, 0.7)'
                        ],
                        borderColor: [
                            'rgba(0, 255, 136, 1)',
                            'rgba(59, 130, 246, 1)',
                            'rgba(255, 107, 53, 1)',
                            'rgba(168, 85, 247, 1)'
                        ],
                        borderWidth: 2,
                        hoverOffset: 10
                    }]
                },
                options: {
                    ...chartDefaults,
                    cutout: '65%',
                    plugins: {
                        ...chartDefaults.plugins,
                        legend: { position: 'bottom', labels: { color: '#94a3b8', font: { family: 'Inter', size: 11 }, padding: 12, usePointStyle: true } }
                    }
                }
            });
        }

        // Popular Choices Bar Chart
        const barCtx = document.getElementById('bar-chart')?.getContext('2d');
        if (barCtx) {
            this.charts.bar = new Chart(barCtx, {
                type: 'bar',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'Votes',
                        data: [],
                        backgroundColor: 'rgba(0, 240, 255, 0.5)',
                        borderColor: 'rgba(0, 240, 255, 1)',
                        borderWidth: 1,
                        borderRadius: 6,
                        barPercentage: 0.7
                    }]
                },
                options: {
                    ...chartDefaults,
                    indexAxis: 'y',
                    scales: {
                        x: {
                            grid: { color: 'rgba(255,255,255,0.04)' },
                            ticks: { color: '#94a3b8', font: { family: 'JetBrains Mono', size: 11 } },
                            beginAtZero: true
                        },
                        y: {
                            grid: { display: false },
                            ticks: { color: '#e2e8f0', font: { family: 'Inter', size: 12 } }
                        }
                    },
                    plugins: { legend: { display: false } }
                }
            });
        }

        // Trend Line Chart
        const lineCtx = document.getElementById('line-chart')?.getContext('2d');
        if (lineCtx) {
            this.charts.line = new Chart(lineCtx, {
                type: 'line',
                data: {
                    labels: [],
                    datasets: [{
                        label: 'Submissions / min',
                        data: [],
                        borderColor: 'rgba(255, 0, 229, 0.8)',
                        backgroundColor: 'rgba(255, 0, 229, 0.1)',
                        fill: true,
                        tension: 0.4,
                        pointBackgroundColor: 'rgba(255, 0, 229, 1)',
                        pointBorderColor: 'rgba(255, 0, 229, 1)',
                        pointRadius: 2,
                        pointHoverRadius: 5,
                        borderWidth: 2
                    }]
                },
                options: {
                    ...chartDefaults,
                    scales: {
                        x: {
                            grid: { color: 'rgba(255,255,255,0.03)' },
                            ticks: { color: '#475569', font: { family: 'JetBrains Mono', size: 10 }, maxTicksLimit: 10 }
                        },
                        y: {
                            grid: { color: 'rgba(255,255,255,0.04)' },
                            ticks: { color: '#475569', font: { family: 'JetBrains Mono', size: 10 } },
                            beginAtZero: true
                        }
                    },
                    plugins: { legend: { display: false } }
                }
            });
        }
    }

    // ── Start periodic updates ──
    _startUpdates() {
        this._update();
        this.updateInterval = setInterval(() => this._update(), 2000);
    }

    // ── Stop updates ──
    stopUpdates() {
        if (this.updateInterval) clearInterval(this.updateInterval);
    }

    // ── Listen for real-time sync from other tabs ──
    _listenForSync() {
        window.dataStore.onUpdate((msg) => {
            // Immediate update on new data
            this._update();
            // Flash effect
            this._flashNewData(msg.type);
        });
    }

    // ── Main update method ──
    _update() {
        const stats = window.dataStore.getStats();
        const predictions = window.aiEngine.getPredictions(stats);

        this._updateCounters(stats);
        this._updateMoodChart(stats);
        this._updateBarChart(stats);
        this._updateLineChart(stats);
        this._updatePrediction(predictions);
        this._updateHeatmap(stats);
        this._updateLeaderboard(stats);
        this._updateFeed(stats);
        this._updateInsights(predictions);

        this.previousStats = stats;
    }

    // ── Update stat counters ──
    _updateCounters(stats) {
        this._animateCounter('total-visitors', stats.uniqueVisitors);
        this._animateCounter('total-submissions', stats.totalSubmissions);
        this._animateCounter('total-moods', Object.values(stats.moodCounts).reduce((a, b) => a + b, 0));
        this._animateCounter('total-polls', stats.polls.length);
    }

    _animateCounter(id, value) {
        const el = document.getElementById(id);
        if (!el) return;
        const current = parseInt(el.textContent) || 0;
        if (current === value) return;

        // Bump animation
        el.classList.add('bump');
        setTimeout(() => el.classList.remove('bump'), 400);

        // Animate the number
        const duration = 500;
        const start = performance.now();
        const step = (timestamp) => {
            const progress = Math.min((timestamp - start) / duration, 1);
            const eased = 1 - Math.pow(1 - progress, 3); // easeOutCubic
            el.textContent = Math.round(current + (value - current) * eased);
            if (progress < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }

    // ── Update Mood Doughnut ──
    _updateMoodChart(stats) {
        if (!this.charts.mood) return;
        const { moodCounts } = stats;
        this.charts.mood.data.datasets[0].data = [
            moodCounts.Happy, moodCounts.Neutral, moodCounts.Excited, moodCounts.Curious
        ];
        this.charts.mood.update('none');
    }

    // ── Update Bar Chart ──
    _updateBarChart(stats) {
        if (!this.charts.bar) return;
        const { pollCounts } = stats;

        // Aggregate all poll choices
        const allChoices = {};
        Object.values(pollCounts).forEach(qCounts => {
            Object.entries(qCounts).forEach(([choice, count]) => {
                allChoices[choice] = (allChoices[choice] || 0) + count;
            });
        });

        const sorted = Object.entries(allChoices).sort((a, b) => b[1] - a[1]).slice(0, 8);
        const colors = [
            'rgba(0, 240, 255, 0.6)', 'rgba(255, 0, 229, 0.6)', 'rgba(0, 255, 136, 0.6)',
            'rgba(255, 107, 53, 0.6)', 'rgba(168, 85, 247, 0.6)', 'rgba(250, 204, 21, 0.6)',
            'rgba(59, 130, 246, 0.6)', 'rgba(236, 72, 153, 0.6)'
        ];

        this.charts.bar.data.labels = sorted.map(([c]) => c);
        this.charts.bar.data.datasets[0].data = sorted.map(([, v]) => v);
        this.charts.bar.data.datasets[0].backgroundColor = sorted.map((_, i) => colors[i] || colors[0]);
        this.charts.bar.data.datasets[0].borderColor = sorted.map((_, i) => colors[i]?.replace('0.6', '1') || colors[0]);
        this.charts.bar.update('none');
    }

    // ── Update Line Chart ──
    _updateLineChart(stats) {
        if (!this.charts.line) return;
        const { timeSeries } = stats;

        this.charts.line.data.labels = timeSeries.map(t => `${t.minute}m`);
        this.charts.line.data.datasets[0].data = timeSeries.map(t => t.count);
        this.charts.line.update('none');
    }

    // ── Update AI Prediction Card ──
    _updatePrediction(predictions) {
        const { nextMood } = predictions;

        // Gauge
        this._drawGauge(nextMood.confidence);

        // Value
        const gaugeVal = document.getElementById('gauge-value');
        if (gaugeVal) gaugeVal.textContent = nextMood.confidence + '%';

        // Prediction text
        const predVal = document.getElementById('prediction-value');
        if (predVal) {
            const emojiMap = { Happy: '😊', Neutral: '😐', Excited: '🤩', Curious: '🤔' };
            predVal.textContent = `${emojiMap[nextMood.mood] || '🎭'} ${nextMood.mood}`;
        }

        const predReason = document.getElementById('prediction-reasoning');
        if (predReason) predReason.textContent = nextMood.reasoning;

        // Probability list
        const listEl = document.getElementById('prediction-list');
        if (listEl && nextMood.probabilities) {
            listEl.innerHTML = nextMood.probabilities.map(p => `
        <div class="prediction-item">
          <span class="prediction-item-name">${this._getMoodEmoji(p.mood)} ${p.mood}</span>
          <span class="prediction-item-prob">${p.probability}%</span>
        </div>
      `).join('');
        }
    }

    _getMoodEmoji(mood) {
        const map = { Happy: '😊', Neutral: '😐', Excited: '🤩', Curious: '🤔' };
        return map[mood] || '🎭';
    }

    // ── Draw gauge arc ──
    _drawGauge(percentage) {
        const canvas = document.getElementById('gauge-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const size = 100;
        canvas.width = size * 2; // retina
        canvas.height = size * 2;
        ctx.scale(2, 2);

        const centerX = size / 2;
        const centerY = size / 2;
        const radius = 38;
        const lineWidth = 6;
        const startAngle = 0.75 * Math.PI;
        const endAngle = 2.25 * Math.PI;
        const progressAngle = startAngle + (endAngle - startAngle) * (percentage / 100);

        // Background arc
        ctx.clearRect(0, 0, size, size);
        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, startAngle, endAngle);
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.06)';
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';
        ctx.stroke();

        // Progress arc
        const gradient = ctx.createLinearGradient(0, 0, size, size);
        gradient.addColorStop(0, '#00f0ff');
        gradient.addColorStop(0.5, '#ff00e5');
        gradient.addColorStop(1, '#00ff88');

        ctx.beginPath();
        ctx.arc(centerX, centerY, radius, startAngle, progressAngle);
        ctx.strokeStyle = gradient;
        ctx.lineWidth = lineWidth;
        ctx.lineCap = 'round';
        ctx.stroke();
    }

    // ── Draw Heatmap ──
    _updateHeatmap(stats) {
        const canvas = document.getElementById('heatmap-canvas');
        if (!canvas) return;
        const ctx = canvas.getContext('2d');
        const container = canvas.parentElement;
        canvas.width = container.offsetWidth * 2;
        canvas.height = 200 * 2;
        ctx.scale(2, 2);

        const w = container.offsetWidth;
        const h = 200;
        const { heatmap } = stats;
        const maxVal = Math.max(...heatmap, 1);
        const cols = heatmap.length;
        const rows = 4;
        const cellW = w / cols;
        const cellH = h / rows;

        ctx.clearRect(0, 0, w, h);

        for (let col = 0; col < cols; col++) {
            for (let row = 0; row < rows; row++) {
                // Simulate multi-row heatmap with slight variation
                const baseVal = heatmap[col];
                const variation = baseVal * (0.5 + Math.random() * 0.5);
                const intensity = maxVal > 0 ? variation / maxVal : 0;

                const r = Math.round(0 + intensity * 255);
                const g = Math.round(240 * (1 - intensity * 0.3));
                const b = Math.round(255 * (1 - intensity * 0.5));
                const alpha = 0.1 + intensity * 0.7;

                ctx.fillStyle = `rgba(${r}, ${g}, ${b}, ${alpha})`;
                ctx.fillRect(col * cellW + 1, row * cellH + 1, cellW - 2, cellH - 2);

                // Border glow for high values
                if (intensity > 0.6) {
                    ctx.strokeStyle = `rgba(0, 240, 255, ${intensity * 0.4})`;
                    ctx.lineWidth = 1;
                    ctx.strokeRect(col * cellW + 1, row * cellH + 1, cellW - 2, cellH - 2);
                }
            }
        }
    }

    // ── Update Leaderboard ──
    _updateLeaderboard(stats) {
        const el = document.getElementById('leaderboard-list');
        if (!el) return;

        if (stats.leaderboard.length === 0) {
            el.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">🏆</div>
          <div>No visitors yet — be the first!</div>
        </div>
      `;
            return;
        }

        const medals = ['🥇', '🥈', '🥉', '4', '5'];
        el.innerHTML = stats.leaderboard.map((v, i) => `
      <div class="leaderboard-item">
        <span class="leaderboard-rank">${medals[i] || (i + 1)}</span>
        <span class="leaderboard-name">${this._escapeHtml(v.name)}</span>
        <span class="leaderboard-score">${v.score} pts</span>
      </div>
    `).join('');
    }

    // ── Update Recent Feed ──
    _updateFeed(stats) {
        const el = document.getElementById('feed-list');
        if (!el) return;

        if (stats.recentThoughts.length === 0 && stats.moods.length === 0) {
            el.innerHTML = `
        <div class="empty-state">
          <div class="empty-icon">💭</div>
          <div>Waiting for visitor submissions...</div>
        </div>
      `;
            return;
        }

        // Combine moods and thoughts into a single feed, sorted by time
        const feedItems = [];

        stats.recentThoughts.forEach(t => {
            feedItems.push({
                type: 'thought',
                name: t.name,
                text: t.text,
                timestamp: t.timestamp
            });
        });

        // Add recent moods
        stats.moods.slice(-10).reverse().forEach(m => {
            const emojiMap = { Happy: '😊', Neutral: '😐', Excited: '🤩', Curious: '🤔' };
            feedItems.push({
                type: 'mood',
                name: 'Visitor',
                text: `Feeling ${m.mood} ${emojiMap[m.mood] || ''}`,
                timestamp: m.timestamp
            });
        });

        // Sort by timestamp descending
        feedItems.sort((a, b) => b.timestamp - a.timestamp);

        el.innerHTML = feedItems.slice(0, 12).map(item => `
      <div class="feed-item">
        <div class="feed-item-header">
          <span class="feed-item-name">${item.type === 'mood' ? '🎭' : '💬'} ${this._escapeHtml(item.name)}</span>
          <span class="feed-item-time">${this._timeAgo(item.timestamp)}</span>
        </div>
        <div class="feed-item-text">${this._escapeHtml(item.text)}</div>
      </div>
    `).join('');
    }

    // ── Update AI Insights ──
    _updateInsights(predictions) {
        const el = document.getElementById('insights-list');
        if (!el) return;
        el.innerHTML = predictions.insights.map(i => `<div style="margin-bottom: 0.5rem; font-size: 0.85rem;">${i}</div>`).join('');
    }

    // ── Flash effect on new data ──
    _flashNewData(type) {
        // Play a subtle notification sound
        try {
            const ctx = new (window.AudioContext || window.webkitAudioContext)();
            const osc = ctx.createOscillator();
            const gain = ctx.createGain();
            osc.connect(gain);
            gain.connect(ctx.destination);
            osc.type = 'sine';
            osc.frequency.setValueAtTime(880, ctx.currentTime);
            gain.gain.setValueAtTime(0.03, ctx.currentTime);
            gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.15);
            osc.start();
            osc.stop(ctx.currentTime + 0.15);
        } catch (e) { }

        // Visual flash on relevant cards
        const cardMap = {
            mood: 'mood-card',
            poll: 'bar-card',
            thought: 'feed-card-el'
        };
        const cardEl = document.getElementById(cardMap[type]);
        if (cardEl) {
            cardEl.classList.add('flash-border');
            setTimeout(() => cardEl.classList.remove('flash-border'), 1000);
        }
    }

    // ── Utilities ──
    _timeAgo(timestamp) {
        const seconds = Math.floor((Date.now() - timestamp) / 1000);
        if (seconds < 5) return 'just now';
        if (seconds < 60) return `${seconds}s ago`;
        const minutes = Math.floor(seconds / 60);
        if (minutes < 60) return `${minutes}m ago`;
        return `${Math.floor(minutes / 60)}h ago`;
    }

    _escapeHtml(str) {
        const div = document.createElement('div');
        div.textContent = str;
        return div.innerHTML;
    }
}

window.dashboard = new Dashboard();
