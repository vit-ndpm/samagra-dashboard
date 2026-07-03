/**
 * ============================================================================
 * SAMAGRA DASHBOARD GENERATOR – CHARTS MODULE (charts.js)
 * All charts referenced by canvas ID — fully independent.
 * Supports: 1 overall donut + 3 bar charts + 3 section donuts = 7 charts.
 * ============================================================================
 */

if (typeof ChartDataLabels !== 'undefined') Chart.register(ChartDataLabels);

/** Plugin: draw Achievement % and T=[Target] above each stacked bar */
const topLabelPlugin = {
    id: 'topLabelPlugin',
    afterDatasetsDraw(chart) {
        if (chart.config.type !== 'bar') return;
        const { ctx, data } = chart;

        ctx.save();
        ctx.textAlign    = 'center';
        ctx.textBaseline = 'bottom';

        const m0 = chart.getDatasetMeta(0);
        const m1 = chart.getDatasetMeta(1);

        data.labels.forEach((_, i) => {
            const c  = data.datasets[0].data[i] || 0;
            const p  = data.datasets[1].data[i] || 0;
            const t  = c + p;
            if (!t) return;

            const pct  = (c / t) * 100;
            const e0   = m0.data[i];
            const e1   = m1.data[i];
            if (!e0 || !e1) return;

            const topY = Math.min(e0.y, e1.y);
            const cx   = e0.x;

            let col = '#dc2626';
            if (pct >= 99) col = '#16a34a';
            else if (pct >= 25) col = '#d97706';

            ctx.font      = '800 11.5px "Plus Jakarta Sans", sans-serif';
            ctx.fillStyle = col;
            ctx.fillText(pct.toFixed(1) + '%', cx, topY - 15);

            ctx.font      = '700 10.5px "Inter", sans-serif';
            ctx.fillStyle = '#1e293b';
            ctx.fillText(`T=${t}`, cx, topY - 2);
        });

        ctx.restore();
    }
};

class ChartManager {
    constructor() {
        this.charts = {};
    }

    _destroy(id) {
        if (this.charts[id]) { this.charts[id].destroy(); delete this.charts[id]; }
    }

    _labels(data) {
        return data.map(d => {
            const parts = d.localBody.trim().split(' ');
            return parts.length > 1 ? [parts[0], parts.slice(1).join(' ')] : parts[0];
        });
    }

    /**
     * Render a stacked bar chart.
     * @param {string} canvasId
     * @param {Array}  data  – aggregated array
     */
    renderStackedBarChart(canvasId, data) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;
        this._destroy(canvasId);

        if (!data || !data.length) {
            const wrapper = canvas.closest('.chart-canvas-wrapper');
            if (wrapper) wrapper.innerHTML =
                '<div class="d-flex align-items-center justify-content-center h-100 text-muted small fw-semibold gap-2">' +
                '<i class="fa-solid fa-database text-muted"></i> No data uploaded for this section</div>';
            return;
        }

        const maxT = Math.max(...data.map(d => d.target), 10);

        this.charts[canvasId] = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: this._labels(data),
                datasets: [
                    {
                        label: 'Completed (Assigned)',
                        data: data.map(d => d.completed),
                        backgroundColor: '#16a34a',
                        borderColor:     '#14532d',
                        borderWidth: 1,
                        borderRadius: 0,
                        barPercentage:      0.72,
                        categoryPercentage: 0.82,
                        datalabels: {
                            display: true, align: 'center', anchor: 'center',
                            color: '#fff',
                            font: { family: "'Plus Jakarta Sans', sans-serif", weight: '800', size: 11 },
                            formatter: v => v > 0 ? v : ''
                        }
                    },
                    {
                        label: 'Pending',
                        data: data.map(d => d.pending),
                        backgroundColor: '#dc2626',
                        borderColor:     '#991b1b',
                        borderWidth: 1,
                        borderRadius: 0,
                        barPercentage:      0.72,
                        categoryPercentage: 0.82,
                        datalabels: {
                            display: true, align: 'center', anchor: 'center',
                            color: '#fff',
                            font: { family: "'Plus Jakarta Sans', sans-serif", weight: '800', size: 11 },
                            formatter: v => v > 0 ? v : ''
                        }
                    }
                ]
            },
            plugins: [topLabelPlugin],
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: { duration: 900, easing: 'easeOutQuart' },
                layout: { padding: { top: 42, bottom: 4 } },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(15,40,98,0.96)',
                        titleFont: { family: "'Plus Jakarta Sans', sans-serif", size: 13, weight: 'bold' },
                        bodyFont:  { family: "'Inter', sans-serif", size: 12 },
                        padding: 12, cornerRadius: 10,
                        callbacks: {
                            title:     items => data[items[0].dataIndex].localBody,
                            afterBody: ctx   => {
                                const d = data[ctx[0].dataIndex];
                                return `─────────────────\nTotal Target : ${d.target} Units\nAchievement  : ${d.achievementPct}%`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        stacked: true,
                        grid:  { display: false },
                        ticks: { font: { family: "'Plus Jakarta Sans', sans-serif", weight: '800', size: 10.5 }, color: '#1e293b' }
                    },
                    y: {
                        stacked: true,
                        suggestedMax: maxT * 1.3,
                        grid:  { color: '#e2e8f0', drawBorder: false },
                        ticks: { font: { family: "'Inter', sans-serif", weight: '700', size: 11 }, color: '#475569' },
                        title: { display: true, text: 'Total Units', font: { family: "'Plus Jakarta Sans', sans-serif", weight: '800', size: 12 }, color: '#1e293b' }
                    }
                }
            }
        });
    }

    /**
     * Render a donut chart.
     * @param {string} canvasId
     * @param {number} completed
     * @param {number} pending
     * @param {string} centerLabelId
     */
    renderDonutChart(canvasId, completed, pending, centerLabelId) {
        const canvas = document.getElementById(canvasId);
        if (!canvas) return;
        this._destroy(canvasId);

        const total  = completed + pending;
        const achPct = total > 0 ? ((completed / total) * 100).toFixed(1) : '0.0';

        const el = document.getElementById(centerLabelId);
        if (el) el.textContent = `${achPct}%`;

        this.charts[canvasId] = new Chart(canvas, {
            type: 'doughnut',
            data: {
                labels: ['Completed', 'Pending'],
                datasets: [{
                    data: [completed, pending],
                    backgroundColor:      ['#16a34a', '#dc2626'],
                    hoverBackgroundColor: ['#14532d', '#991b1b'],
                    borderWidth: 2.5,
                    borderColor: '#ffffff',
                    datalabels: { display: false }
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '72%',
                animation: { animateScale: true, animateRotate: true, duration: 900 },
                plugins: {
                    legend: { display: false },
                    tooltip: {
                        backgroundColor: 'rgba(15,40,98,0.96)',
                        callbacks: {
                            label: ctx => {
                                const pct = total > 0 ? ((ctx.raw / total) * 100).toFixed(1) : 0;
                                return `${ctx.label}: ${ctx.raw} Units (${pct}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    /**
     * Render all 7 charts for 4-section dashboard.
     * @param {{ gp, ward, localBody, all }} sectionData
     */
    renderAll({ gp, ward, localBody, all }) {
        const sum = (arr, key) => arr.reduce((s, d) => s + d[key], 0);

        // Overall donut
        this.renderDonutChart('overallDonutChart', sum(all, 'completed'), sum(all, 'pending'), 'overallDonutCenterPct');

        // Local Body section
        this.renderStackedBarChart('lbStackedBarChart', localBody);
        this.renderDonutChart('lbDonutChart', sum(localBody, 'completed'), sum(localBody, 'pending'), 'lbDonutCenterPct');

        // Wards section
        this.renderStackedBarChart('wardStackedBarChart', ward);
        this.renderDonutChart('wardDonutChart', sum(ward, 'completed'), sum(ward, 'pending'), 'wardDonutCenterPct');

        // GP section
        this.renderStackedBarChart('gpStackedBarChart', gp);
        this.renderDonutChart('gpDonutChart', sum(gp, 'completed'), sum(gp, 'pending'), 'gpDonutCenterPct');
    }

    resizeAll() {
        for (const chart of Object.values(this.charts)) if (chart) chart.resize();
    }
}

const chartManager = new ChartManager();
