// ============================================
// AI ENGINE — Predictions, Trends, Clustering
// ============================================

class AIEngine {
    constructor() {
        this.predictionCache = null;
        this.lastPredictionTime = 0;
    }

    // ── Main prediction method ──
    getPredictions(stats) {
        const now = Date.now();
        // Cache predictions for 3 seconds to avoid excessive computation
        if (this.predictionCache && now - this.lastPredictionTime < 3000) {
            return this.predictionCache;
        }

        const predictions = {
            nextMood: this._predictNextMood(stats),
            nextPollChoice: this._predictNextPollChoice(stats),
            trendDirection: this._detectTrend(stats),
            moodClusters: this._clusterMoods(stats),
            activityForecast: this._forecastActivity(stats),
            insights: this._generateInsights(stats)
        };

        this.predictionCache = predictions;
        this.lastPredictionTime = now;
        return predictions;
    }

    // ── Predict next most likely mood ──
    _predictNextMood(stats) {
        const { moodCounts, moods } = stats;
        const totalMoods = Object.values(moodCounts).reduce((a, b) => a + b, 0);
        if (totalMoods === 0) {
            return { mood: 'Excited', confidence: 50, reasoning: 'Default prediction — no data yet' };
        }

        // Weight recent moods more heavily (exponential decay)
        const recentWeight = {};
        const allMoods = ['Happy', 'Neutral', 'Excited', 'Curious'];
        allMoods.forEach(m => recentWeight[m] = 0);

        const recentMoods = moods.slice(-20);
        recentMoods.forEach((m, i) => {
            const weight = Math.pow(1.2, i); // More recent = higher weight
            recentWeight[m.mood] = (recentWeight[m.mood] || 0) + weight;
        });

        // Combine historical frequency with recent trend
        const scores = {};
        allMoods.forEach(m => {
            const historicalScore = (moodCounts[m] / totalMoods) * 100;
            const trendScore = recentWeight[m] || 0;
            scores[m] = historicalScore * 0.4 + trendScore * 0.6;
        });

        // Find top prediction
        const sorted = Object.entries(scores).sort((a, b) => b[1] - a[1]);
        const topMood = sorted[0][0];
        const totalScore = sorted.reduce((sum, [, s]) => sum + s, 0);
        const confidence = totalScore > 0 ? Math.round((sorted[0][1] / totalScore) * 100) : 25;

        // Generate reasoning
        const trendDir = this._getMoodTrend(moods, topMood);
        const reasoning = `Based on ${totalMoods} mood samples. ${topMood} is ${trendDir} in recent submissions.`;

        return {
            mood: topMood,
            confidence: Math.min(95, Math.max(20, confidence)),
            reasoning,
            probabilities: sorted.map(([mood, score]) => ({
                mood,
                probability: totalScore > 0 ? Math.round((score / totalScore) * 100) : 25
            }))
        };
    }

    _getMoodTrend(moods, targetMood) {
        if (moods.length < 5) return 'stable';
        const recent5 = moods.slice(-5);
        const prev5 = moods.slice(-10, -5);
        const recentCount = recent5.filter(m => m.mood === targetMood).length;
        const prevCount = prev5.filter(m => m.mood === targetMood).length;
        if (recentCount > prevCount) return 'trending upward ⬆️';
        if (recentCount < prevCount) return 'trending downward ⬇️';
        return 'holding steady ➡️';
    }

    // ── Predict next poll choice ──
    _predictNextPollChoice(stats) {
        const { pollCounts, polls } = stats;
        if (polls.length === 0) {
            return { choice: 'Unknown', confidence: 0, reasoning: 'No poll data yet' };
        }

        // Find the most recent question's distribution
        const latestQuestionId = polls[polls.length - 1].questionId;
        const qCounts = pollCounts[latestQuestionId] || {};
        const total = Object.values(qCounts).reduce((a, b) => a + b, 0);

        if (total === 0) {
            return { choice: 'Unknown', confidence: 0, reasoning: 'No responses for current poll' };
        }

        const sorted = Object.entries(qCounts).sort((a, b) => b[1] - a[1]);
        const topChoice = sorted[0][0];
        const confidence = Math.round((sorted[0][1] / total) * 100);

        return {
            choice: topChoice,
            confidence: Math.min(95, confidence),
            reasoning: `Leading with ${sorted[0][1]} of ${total} votes`,
            distribution: sorted.map(([choice, count]) => ({
                choice,
                count,
                percentage: Math.round((count / total) * 100)
            }))
        };
    }

    // ── Detect overall trend direction ──
    _detectTrend(stats) {
        const { timeSeries } = stats;
        if (timeSeries.length < 6) return { direction: 'stable', momentum: 0 };

        const recent = timeSeries.slice(-5).reduce((s, t) => s + t.count, 0);
        const previous = timeSeries.slice(-10, -5).reduce((s, t) => s + t.count, 0);

        const momentum = previous > 0 ? ((recent - previous) / previous) * 100 : (recent > 0 ? 100 : 0);

        let direction = 'stable';
        if (momentum > 20) direction = 'rising';
        else if (momentum < -20) direction = 'declining';

        return { direction, momentum: Math.round(momentum) };
    }

    // ── Simple mood clustering ──
    _clusterMoods(stats) {
        const { moods } = stats;
        if (moods.length < 5) return { clusters: [], dominantCluster: 'N/A' };

        // Time-based clustering: group moods into 5-minute windows
        const windows = {};
        moods.forEach(m => {
            const windowKey = Math.floor(m.timestamp / 300000);
            if (!windows[windowKey]) windows[windowKey] = [];
            windows[windowKey].push(m.mood);
        });

        // Determine dominant mood per window
        const clusters = Object.entries(windows).map(([key, moodList]) => {
            const counts = {};
            moodList.forEach(m => counts[m] = (counts[m] || 0) + 1);
            const dominant = Object.entries(counts).sort((a, b) => b[1] - a[1])[0][0];
            return { timeWindow: parseInt(key), dominant, total: moodList.length };
        });

        // Overall dominant cluster
        const clusterCounts = {};
        clusters.forEach(c => clusterCounts[c.dominant] = (clusterCounts[c.dominant] || 0) + 1);
        const dominantCluster = Object.entries(clusterCounts).sort((a, b) => b[1] - a[1])[0]?.[0] || 'N/A';

        return { clusters, dominantCluster };
    }

    // ── Forecast future activity ──
    _forecastActivity(stats) {
        const { timeSeries } = stats;
        if (timeSeries.length < 3) return { predicted: 0, trend: 'insufficient data' };

        // Simple moving average of last 5 periods
        const recent = timeSeries.slice(-5);
        const avg = recent.reduce((s, t) => s + t.count, 0) / recent.length;

        // Linear regression on recent data
        const n = recent.length;
        const xMean = (n - 1) / 2;
        const yMean = avg;
        let numerator = 0, denominator = 0;
        recent.forEach((t, i) => {
            numerator += (i - xMean) * (t.count - yMean);
            denominator += (i - xMean) * (i - xMean);
        });
        const slope = denominator !== 0 ? numerator / denominator : 0;
        const predicted = Math.max(0, Math.round(yMean + slope));

        return {
            predicted,
            trend: slope > 0.5 ? 'increasing' : slope < -0.5 ? 'decreasing' : 'steady'
        };
    }

    // ── Generate human-readable insights ──
    _generateInsights(stats) {
        const insights = [];
        const { moodCounts, uniqueVisitors, totalSubmissions } = stats;
        const totalMoods = Object.values(moodCounts).reduce((a, b) => a + b, 0);

        if (totalSubmissions === 0) {
            insights.push('🚀 Waiting for first visitor interaction...');
            return insights;
        }

        // Engagement rate
        if (uniqueVisitors > 0) {
            const avgPerVisitor = (totalSubmissions / uniqueVisitors).toFixed(1);
            insights.push(`📊 Avg ${avgPerVisitor} interactions per visitor`);
        }

        // Dominant mood
        if (totalMoods > 0) {
            const topMood = Object.entries(moodCounts).sort((a, b) => b[1] - a[1])[0];
            const pct = Math.round((topMood[1] / totalMoods) * 100);
            insights.push(`${this._getMoodEmoji(topMood[0])} ${topMood[0]} dominates at ${pct}%`);
        }

        // Activity trend
        const trend = this._detectTrend(stats);
        if (trend.direction === 'rising') {
            insights.push('📈 Activity is rising — engagement increasing!');
        } else if (trend.direction === 'declining') {
            insights.push('📉 Activity slowing — try engaging visitors');
        }

        return insights;
    }

    _getMoodEmoji(mood) {
        const map = { Happy: '😊', Neutral: '😐', Excited: '🤩', Curious: '🤔' };
        return map[mood] || '🎭';
    }
}

window.aiEngine = new AIEngine();
