// ============================================
// DATA LAYER — localStorage + BroadcastChannel
// ============================================

const DATA_KEY = 'ai_wall_data';
const CHANNEL_NAME = 'ai-wall-sync';

class DataStore {
  constructor() {
    this.channel = new BroadcastChannel(CHANNEL_NAME);
    this.listeners = [];
    this.channel.onmessage = (e) => {
      this.listeners.forEach(fn => fn(e.data));
    };
  }

  // ── Retrieve all data ──
  getAll() {
    const raw = localStorage.getItem(DATA_KEY);
    if (!raw) return this._defaultData();
    try {
      return JSON.parse(raw);
    } catch {
      return this._defaultData();
    }
  }

  // ── Save all data ──
  _save(data) {
    localStorage.setItem(DATA_KEY, JSON.stringify(data));
  }

  // ── Default schema ──
  _defaultData() {
    return {
      visitors: {},       // { visitorId: { name, submissions, firstSeen, lastSeen } }
      moods: [],          // { mood, visitorId, timestamp }
      polls: [],          // { questionId, choice, visitorId, timestamp }
      thoughts: [],       // { text, visitorId, name, timestamp }
      totalSubmissions: 0,
      sessionStart: Date.now()
    };
  }

  // ── Generate visitor ID ──
  getVisitorId() {
    let id = sessionStorage.getItem('visitor_id');
    if (!id) {
      id = 'v_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now();
      sessionStorage.setItem('visitor_id', id);
    }
    return id;
  }

  // ── Add a mood entry ──
  addMood(mood, visitorName) {
    const data = this.getAll();
    const visitorId = this.getVisitorId();
    const entry = { mood, visitorId, timestamp: Date.now() };
    data.moods.push(entry);
    this._updateVisitor(data, visitorId, visitorName);
    data.totalSubmissions++;
    this._save(data);
    this._broadcast({ type: 'mood', entry, visitorName });
    return entry;
  }

  // ── Add a poll response ──
  addPollResponse(questionId, choice, visitorName) {
    const data = this.getAll();
    const visitorId = this.getVisitorId();
    const entry = { questionId, choice, visitorId, timestamp: Date.now() };
    data.polls.push(entry);
    this._updateVisitor(data, visitorId, visitorName);
    data.totalSubmissions++;
    this._save(data);
    this._broadcast({ type: 'poll', entry, visitorName });
    return entry;
  }

  // ── Add a thought ──
  addThought(text, visitorName) {
    const data = this.getAll();
    const visitorId = this.getVisitorId();
    const entry = { text, visitorId, name: visitorName || 'Anonymous', timestamp: Date.now() };
    data.thoughts.push(entry);
    this._updateVisitor(data, visitorId, visitorName);
    data.totalSubmissions++;
    this._save(data);
    this._broadcast({ type: 'thought', entry, visitorName });
    return entry;
  }

  // ── Update visitor tracking ──
  _updateVisitor(data, visitorId, name) {
    if (!data.visitors[visitorId]) {
      data.visitors[visitorId] = {
        name: name || 'Anonymous',
        submissions: 0,
        firstSeen: Date.now(),
        lastSeen: Date.now()
      };
    }
    data.visitors[visitorId].submissions++;
    data.visitors[visitorId].lastSeen = Date.now();
    if (name) data.visitors[visitorId].name = name;
  }

  // ── Broadcast to other tabs ──
  _broadcast(message) {
    this.channel.postMessage(message);
  }

  // ── Listen for updates from other tabs ──
  onUpdate(fn) {
    this.listeners.push(fn);
  }

  // ── Statistics ──
  getStats() {
    const data = this.getAll();
    const now = Date.now();

    // Mood counts
    const moodCounts = { Happy: 0, Neutral: 0, Excited: 0, Curious: 0 };
    data.moods.forEach(m => { if (moodCounts[m.mood] !== undefined) moodCounts[m.mood]++; });

    // Poll counts by question
    const pollCounts = {};
    data.polls.forEach(p => {
      if (!pollCounts[p.questionId]) pollCounts[p.questionId] = {};
      if (!pollCounts[p.questionId][p.choice]) pollCounts[p.questionId][p.choice] = 0;
      pollCounts[p.questionId][p.choice]++;
    });

    // Unique visitors
    const uniqueVisitors = Object.keys(data.visitors).length;

    // Leaderboard
    const leaderboard = Object.entries(data.visitors)
      .map(([id, v]) => ({ id, name: v.name, score: v.submissions }))
      .sort((a, b) => b.score - a.score)
      .slice(0, 5);

    // Recent thoughts
    const recentThoughts = data.thoughts.slice(-20).reverse();

    // Time-series (submissions per minute for last 30 mins)
    const timeSeriesMinutes = 30;
    const timeSeries = [];
    for (let i = timeSeriesMinutes - 1; i >= 0; i--) {
      const start = now - (i + 1) * 60000;
      const end = now - i * 60000;
      const count =
        data.moods.filter(m => m.timestamp >= start && m.timestamp < end).length +
        data.polls.filter(p => p.timestamp >= start && p.timestamp < end).length +
        data.thoughts.filter(t => t.timestamp >= start && t.timestamp < end).length;
      timeSeries.push({ minute: timeSeriesMinutes - i, count });
    }

    // Heatmap data (24 slots of 5 minutes for last 2 hours)
    const heatmapSlots = 24;
    const heatmap = [];
    for (let i = heatmapSlots - 1; i >= 0; i--) {
      const start = now - (i + 1) * 300000;
      const end = now - i * 300000;
      const count =
        data.moods.filter(m => m.timestamp >= start && m.timestamp < end).length +
        data.polls.filter(p => p.timestamp >= start && p.timestamp < end).length +
        data.thoughts.filter(t => t.timestamp >= start && t.timestamp < end).length;
      heatmap.push(count);
    }

    return {
      moodCounts,
      pollCounts,
      uniqueVisitors,
      totalSubmissions: data.totalSubmissions,
      leaderboard,
      recentThoughts,
      timeSeries,
      heatmap,
      moods: data.moods,
      polls: data.polls
    };
  }

  // ── Clear all data ──
  clearAll() {
    localStorage.removeItem(DATA_KEY);
    this._broadcast({ type: 'clear' });
  }
}

// Singleton export
window.dataStore = new DataStore();
