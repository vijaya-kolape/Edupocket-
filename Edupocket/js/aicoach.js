/* ═══════════════════════════════════════════
   EduPocket · AI Study Coach
   File: js/aicoach.js
   Uses: Anthropic Claude API
   Purpose: Generates personalised study
            advice based on user's FPI,
            type, cognitive load & subjects
═══════════════════════════════════════════ */

const AICoach = {

  /* ─────────────────────────────────────
     Main function — fetches coaching advice
     Returns: string (the advice text)
  ───────────────────────────────────── */
  async getAdvice(results, profile) {
    const prompt = this._buildPrompt(results, profile);

    const response = await fetch('https://api.anthropic.com/v1/messages', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        model:      'claude-sonnet-4-20250514',
        max_tokens: 1000,
        messages:   [{ role: 'user', content: prompt }]
      })
    });

    if (!response.ok) {
      throw new Error('API request failed: ' + response.status);
    }

    const data = await response.json();
    return data.content.map(b => b.text || '').join('');
  },

  /* ─────────────────────────────────────
     Build a detailed prompt from results
  ───────────────────────────────────── */
  _buildPrompt(results, profile) {
    return `You are EduPocket's AI Study Coach — a warm, direct, expert memory science advisor for students.

A student just completed the EduPocket Forgetfulness Detection quiz. Here is their full profile:

STUDENT PROFILE:
- Name: ${profile.name}
- Study Level: ${profile.studyLevel}
- Daily Study Hours: ${profile.studyHours}
- Revision Style: ${profile.revisionStyle || 'Not specified'}
- Subjects: ${profile.subjects.join(', ')}

FORGETFULNESS ANALYSIS RESULTS:
- Forgetfulness Pattern Index (FPI): ${results.fpi}/100 (higher = worse)
- Quiz Accuracy: ${results.accuracy}%
- Cognitive Load Level: ${results.cogLoad}
- Primary Forgetfulness Type: ${results.primaryType.type}
- Secondary Type: ${results.sortedTypes[1]?.type || 'N/A'}
- Next Recommended Review: ${results.nextReview} days

CONTEXT PATTERNS DETECTED:
${results.contextItems.map(c => `- ${c.key}: ${c.val}`).join('\n')}

YOUR TASK:
Write a personalised, motivating coaching message for ${profile.name}. Structure it as follows:

1. **Your Memory Profile** (2 sentences — summarise what their FPI + type combination means specifically for them)
2. **Your #1 Biggest Risk** (1–2 sentences — the most dangerous forgetting pattern you see in their data)
3. **3 Specific Techniques** (bullet points — each technique must be named, explained in 1 sentence, and directly linked to their specific forgetfulness type and subjects like ${profile.subjects[0] || 'their subjects'})
4. **Your Weekly Focus** (2 sentences — what they should prioritise THIS week based on their cognitive load and next review date)
5. **Coach's Encouragement** (1 sentence — warm, specific, not generic)

Tone: Direct, knowledgeable, warm. Like a brilliant tutor who really knows them.
Length: 200–250 words total.
Format: Use the bold headers exactly as shown. Use bullet points for technique 3.
Do NOT use generic advice. Every sentence must reference their specific data.`;
  },

  /* ─────────────────────────────────────
     Render the coach panel in the DOM
  ───────────────────────────────────── */
  async renderCoachPanel(results, profile) {
    const panel   = document.getElementById('coach-panel');
    const content = document.getElementById('coach-content');
    const btn     = document.getElementById('coach-btn');

    /* Show loading state */
    panel.style.display = 'block';
    content.innerHTML   = `
      <div class="coach-loading">
        <div class="coach-spinner"></div>
        <span>AI Coach is analysing your results…</span>
      </div>`;
    btn.disabled    = true;
    btn.textContent = 'Loading…';

    try {
      const advice = await this.getAdvice(results, profile);
      content.innerHTML = this._formatAdvice(advice);
      btn.textContent   = '🔄 Refresh Advice';
      btn.disabled      = false;
    } catch (err) {
      content.innerHTML = `
        <div class="coach-error">
          <p>⚠️ Could not connect to AI Coach.</p>
          <p style="font-size:12px;margin-top:6px;opacity:0.7;">
            Make sure you're connected to the internet. Error: ${err.message}
          </p>
        </div>`;
      btn.textContent = '🔄 Try Again';
      btn.disabled    = false;
    }
  },

  /* ─────────────────────────────────────
     Format markdown-style text to HTML
  ───────────────────────────────────── */
  _formatAdvice(text) {
    return text
      /* Bold headers **text** */
      .replace(/\*\*(.+?)\*\*/g, '<strong>$1</strong>')
      /* Bullet points */
      .replace(/^[-•]\s(.+)$/gm, '<li>$1</li>')
      .replace(/(<li>.*<\/li>)/gs, '<ul>$1</ul>')
      /* Line breaks */
      .replace(/\n\n/g, '</p><p>')
      .replace(/\n/g, '<br>')
      .replace(/^/, '<p>')
      .replace(/$/, '</p>');
  }
};
