/**
 * ============================================================================
 * SAMAGRA DASHBOARD GENERATOR – DASHBOARD LOGIC MODULE (dashboard.js)
 * Renders 4 independent sections:
 *   1. District Overall  2. Local Body  3. Wards  4. Gram Panchayat
 * ============================================================================
 */

class DashboardController {
    constructor() {
        this.currentData = {};
    }

    /**
     * Master render.
     * @param {{ gp, ward, localBody, all }} sectionData
     * @param {string} districtName
     */
    renderDashboard(sectionData, districtName) {
        this.currentData = sectionData;
        const { gp, ward, localBody, all } = sectionData;

        // ── Header ──
        const titleEl = document.getElementById('dashHeaderTitle');
        if (titleEl) titleEl.textContent = `${districtName.toUpperCase()} – LOCAL BODY ONBOARDING PROGRESS`;

        const dateEl = document.getElementById('dashReportDate');
        if (dateEl) dateEl.textContent = new Date().toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' });

        this._updateSourcePills(gp, ward, localBody);

        // ── Section 1: District Overall ──
        this._renderSection({
            data:   all,
            prefix: 'o',
            kpiIds:  { target: 'oKpiTarget', tgtSub: 'oKpiTgtSub', comp: 'oKpiComp', compSub: 'oKpiCompSub', pend: 'oKpiPend', pendSub: 'oKpiPendSub', ach: 'oKpiAch' },
            perfIds: { compB: 'oPerfCompB', compU: 'oPerfCompU', nearB: 'oPerfNearB', nearU: 'oPerfNearU', partB: 'oPerfPartB', partU: 'oPerfPartU', zeroB: 'oPerfZeroB', zeroU: 'oPerfZeroU' },
            donutIds: { comp: 'oDonutComp', pend: 'oDonutPend' },
            insightId: null,         // no insights for overall strip
            label: 'District'
        });

        // ── Section 2: Local Body ──
        this._renderSection({
            data:    localBody,
            kpiIds:  { target: 'lbKpiTarget', tgtSub: 'lbKpiTgtSub', comp: 'lbKpiComp', compSub: 'lbKpiCompSub', pend: 'lbKpiPend', pendSub: 'lbKpiPendSub', ach: 'lbKpiAch' },
            perfIds: { compB: 'lbPerfCompB', compU: 'lbPerfCompU', nearB: 'lbPerfNearB', nearU: 'lbPerfNearU', partB: 'lbPerfPartB', partU: 'lbPerfPartU', zeroB: 'lbPerfZeroB', zeroU: 'lbPerfZeroU' },
            donutIds: { comp: 'lbDonutComp', pend: 'lbDonutPend' },
            insightId: 'lbInsightsList',
            label: 'Local Body'
        });

        // ── Section 3: Wards ──
        this._renderSection({
            data:    ward,
            kpiIds:  { target: 'wKpiTarget', tgtSub: 'wKpiTgtSub', comp: 'wKpiComp', compSub: 'wKpiCompSub', pend: 'wKpiPend', pendSub: 'wKpiPendSub', ach: 'wKpiAch' },
            perfIds: { compB: 'wPerfCompB', compU: 'wPerfCompU', nearB: 'wPerfNearB', nearU: 'wPerfNearU', partB: 'wPerfPartB', partU: 'wPerfPartU', zeroB: 'wPerfZeroB', zeroU: 'wPerfZeroU' },
            donutIds: { comp: 'wDonutComp', pend: 'wDonutPend' },
            insightId: 'wardInsightsList',
            label: 'Ward'
        });

        // ── Section 4: Gram Panchayat ──
        this._renderSection({
            data:    gp,
            kpiIds:  { target: 'gpKpiTarget', tgtSub: 'gpKpiTgtSub', comp: 'gpKpiComp', compSub: 'gpKpiCompSub', pend: 'gpKpiPend', pendSub: 'gpKpiPendSub', ach: 'gpKpiAch' },
            perfIds: { compB: 'gpPerfCompB', compU: 'gpPerfCompU', nearB: 'gpPerfNearB', nearU: 'gpPerfNearU', partB: 'gpPerfPartB', partU: 'gpPerfPartU', zeroB: 'gpPerfZeroB', zeroU: 'gpPerfZeroU' },
            donutIds: { comp: 'gpDonutComp', pend: 'gpDonutPend' },
            insightId: 'gpInsightsList',
            label: 'Gram Panchayat'
        });

        // ── Render all charts ──
        chartManager.renderAll(sectionData);
    }

    // ─── Internal helpers ────────────────────────────────────────────────────

    /** Render a single section's KPIs, perf table, donut legends, and insights */
    _renderSection({ data, kpiIds, perfIds, donutIds, insightId, label }) {
        const tgt  = data.reduce((s, d) => s + d.target,    0);
        const comp = data.reduce((s, d) => s + d.completed, 0);
        const pend = data.reduce((s, d) => s + d.pending,   0);
        const pct  = tgt > 0 ? Number(((comp / tgt) * 100).toFixed(1)) : 0;
        const pPct = tgt > 0 ? ((pend / tgt) * 100).toFixed(1) : '0.0';

        // KPI counters
        this._counter(kpiIds.target, tgt);
        this._counter(kpiIds.comp,   comp);
        this._counter(kpiIds.pend,   pend);
        this._counter(kpiIds.ach,    pct, '%');

        this._set(kpiIds.tgtSub,  `Across ${data.length} Local ${data.length === 1 ? 'Body' : 'Bodies'}`);
        this._set(kpiIds.compSub, `${pct}% of Target`);
        this._set(kpiIds.pendSub, `${pPct}% of Target`);

        // Performance summary table
        let cmpB = 0, cmpU = 0, nearB = 0, nearU = 0, partB = 0, partU = 0, zeroB = 0, zeroU = 0;
        for (const d of data) {
            if      (d.achievementPct === 100) { cmpB++;  cmpU  += d.target; }
            else if (d.achievementPct >= 95)   { nearB++; nearU += d.target; }
            else if (d.achievementPct > 0)     { partB++; partU += d.target; }
            else                               { zeroB++; zeroU += d.target; }
        }
        const fb = n => `${n} ${n === 1 ? 'Body' : 'Bodies'}`;
        const fu = n => `${n} ${n === 1 ? 'Unit' : 'Units'}`;

        this._set(perfIds.compB, fb(cmpB));  this._set(perfIds.compU, fu(cmpU));
        this._set(perfIds.nearB, fb(nearB)); this._set(perfIds.nearU, fu(nearU));
        this._set(perfIds.partB, fb(partB)); this._set(perfIds.partU, fu(partU));
        this._set(perfIds.zeroB, fb(zeroB)); this._set(perfIds.zeroU, fu(zeroU));

        // Donut legend text
        const fmt = (n) => `${n} (${tgt > 0 ? ((n / tgt) * 100).toFixed(1) : '0.0'}%)`;
        this._set(donutIds.comp, fmt(comp));
        this._set(donutIds.pend, fmt(pend));

        // Insights
        if (insightId) this._generateInsights(data, insightId, label);
    }

    _set(id, text) {
        const el = document.getElementById(id);
        if (el) el.textContent = text;
    }

    _counter(id, target, suffix = '') {
        const el = document.getElementById(id);
        if (!el) return;
        const dur   = 900;
        const start = performance.now();
        const isF   = !Number.isInteger(target);
        const step  = now => {
            const p   = Math.min((now - start) / dur, 1);
            const e   = 1 - (1 - p) ** 2;
            const val = target * e;
            el.textContent = (isF ? val.toFixed(1) : Math.round(val)) + suffix;
            if (p < 1) requestAnimationFrame(step);
        };
        requestAnimationFrame(step);
    }

    _updateSourcePills(gp, ward, localBody) {
        const el = document.getElementById('headerSourcePills');
        if (!el) return;
        el.innerHTML = '';
        const add = (cls, icon, label) =>
            el.insertAdjacentHTML('beforeend',
                `<span class="source-pill ${cls}"><i class="fa-solid ${icon} me-1"></i>${label}</span>`);

        add('source-pill-overall', 'fa-chart-pie',        'District Overall');
        if (localBody.length) add('source-pill-lb',   'fa-building-columns', 'Local Body');
        if (ward.length)      add('source-pill-ward',  'fa-city',            'Wards');
        if (gp.length)        add('source-pill-gp',    'fa-building-wheat',  'Gram Panchayat');
    }

    _generateInsights(data, listId, label) {
        const el = document.getElementById(listId);
        if (!el) return;
        el.innerHTML = '';

        if (!data.length) {
            el.innerHTML = `<div class="insight-row"><span class="insight-icon">ℹ️</span><span>No ${label} data uploaded for this section.</span></div>`;
            return;
        }

        const tgt   = data.reduce((s, d) => s + d.target,    0);
        const comp  = data.reduce((s, d) => s + d.completed, 0);
        const pend  = data.reduce((s, d) => s + d.pending,   0);
        const pct   = tgt > 0 ? ((comp / tgt) * 100).toFixed(1) : '0.0';

        const comp100  = data.filter(d => d.achievementPct === 100);
        const nearComp = data.filter(d => d.achievementPct < 100 && d.achievementPct >= 90);
        const zeros    = data.filter(d => d.achievementPct === 0);
        const topPart  = data.filter(d => d.achievementPct > 0 && d.achievementPct < 100).sort((a, b) => b.achievementPct - a.achievementPct)[0];
        const topPend  = [...data].sort((a, b) => b.pending - a.pending).slice(0, 2);

        const rows = [];

        rows.push({ icon: '📊', text: `<strong>${label} Progress:</strong> ${comp} of ${tgt} units onboarded — <strong>${pct}% achievement</strong>.` });

        if (comp100.length)
            rows.push({ icon: '🎯', text: `<strong>${comp100.map(d => d.localBody).join(', ')}</strong> ${comp100.length === 1 ? 'has' : 'have'} achieved <strong>100%</strong> onboarding.` });

        if (nearComp.length)
            rows.push({ icon: '🚀', text: `<strong>${nearComp.map(d => d.localBody).join(', ')}</strong> near completion — final push needed.` });
        else if (topPart)
            rows.push({ icon: '📈', text: `<strong>${topPart.localBody}</strong> leads at <strong>${topPart.achievementPct}%</strong> — ${topPart.pending} units still pending.` });

        if (zeros.length) {
            const zU = zeros.reduce((s, d) => s + d.target, 0);
            rows.push({ icon: '⚠️', text: `<strong>${zeros.length} ${label.toLowerCase()} ${zeros.length === 1 ? 'body' : 'bodies'}</strong> have not yet started (${zU} units pending).` });
        }

        if (topPend.length)
            rows.push({ icon: '👥', text: `<strong>Focus Areas:</strong> Prioritise &amp; accelerate <strong>${topPend.map(d => d.localBody).join(' &amp; ')}</strong>.` });

        for (const r of rows) {
            const div = document.createElement('div');
            div.className = 'insight-row';
            div.innerHTML = `<span class="insight-icon">${r.icon}</span><span>${r.text}</span>`;
            el.appendChild(div);
        }
    }
}

const dashboardController = new DashboardController();
