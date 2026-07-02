/**
 * ============================================================================
 * SAMAGRA DASHBOARD GENERATOR – CHARTS & VISUALIZATION MODULE (charts.js)
 * High-definition graphics matching reference report specifications.
 * ============================================================================
 */

if (typeof ChartDataLabels !== 'undefined') {
    Chart.register(ChartDataLabels);
}

/**
 * Custom Chart.js plugin to draw Achievement % and T=[Target] above stacked bars
 */
const topStackedBarLabelsPlugin = {
    id: 'topStackedBarLabelsPlugin',
    afterDatasetsDraw(chart) {
        const { ctx, data } = chart;
        
        if (chart.config.type !== 'bar') return;

        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'bottom';

        const completedMeta = chart.getDatasetMeta(0);
        const pendingMeta = chart.getDatasetMeta(1);

        data.labels.forEach((label, index) => {
            const completedVal = data.datasets[0].data[index] || 0;
            const pendingVal = data.datasets[1].data[index] || 0;
            const targetVal = completedVal + pendingVal;
            if (targetVal === 0) return;

            const achPct = ((completedVal / targetVal) * 100).toFixed(1) + '%';

            const elem0 = completedMeta.data[index];
            const elem1 = pendingMeta.data[index];
            if (!elem0 || !elem1) return;

            const topY = Math.min(elem0.y, elem1.y);
            const centerX = elem0.x;

            const numericPct = Number((completedVal / targetVal) * 100);
            let pctColor = '#dc3545'; // Red
            if (numericPct >= 99) pctColor = '#198754'; // Green
            else if (numericPct >= 25) pctColor = '#fd7e14'; // Orange

            // Draw Achievement %
            ctx.font = '800 13px "Plus Jakarta Sans", sans-serif';
            ctx.fillStyle = pctColor;
            ctx.fillText(achPct, centerX, topY - 17);

            // Draw T=[Target] below achievement %
            ctx.font = '800 11.5px "Inter", sans-serif';
            ctx.fillStyle = '#212529';
            ctx.fillText(`T=${targetVal}`, centerX, topY - 3);
        });

        ctx.restore();
    }
};

class ChartManager {
    constructor() {
        this.mainBarChartInstance = null;
        this.donutChartInstance = null;
    }

    renderStackedBarChart(consolidatedData) {
        const canvas = document.getElementById('mainStackedBarChart');
        if (!canvas) return;

        if (this.mainBarChartInstance) {
            this.mainBarChartInstance.destroy();
        }

        // Format multi-line X labels (e.g. "JP SEONI" -> ["JP", "SEONI"])
        const labels = consolidatedData.map(d => {
            const parts = d.localBody.trim().split(' ');
            if (parts.length > 1) {
                return [parts[0], parts.slice(1).join(' ')];
            }
            return parts[0];
        });

        const completedData = consolidatedData.map(d => d.completed);
        const pendingData = consolidatedData.map(d => d.pending);

        const maxTarget = Math.max(...consolidatedData.map(d => d.target), 10);

        this.mainBarChartInstance = new Chart(canvas, {
            type: 'bar',
            data: {
                labels: labels,
                datasets: [
                    {
                        label: 'Completed (Assigned)',
                        data: completedData,
                        backgroundColor: '#198754',
                        borderColor: '#146c43',
                        borderWidth: 1,
                        borderRadius: 0,
                        barPercentage: 0.72,
                        categoryPercentage: 0.82,
                        datalabels: {
                            display: true,
                            align: 'center',
                            anchor: 'center',
                            color: '#ffffff',
                            font: {
                                family: "'Plus Jakarta Sans', sans-serif",
                                weight: '800',
                                size: 13
                            },
                            formatter: (val) => val > 0 ? val : ''
                        }
                    },
                    {
                        label: 'Pending (To be Onboarded)',
                        data: pendingData,
                        backgroundColor: '#dc3545',
                        borderColor: '#b02a37',
                        borderWidth: 1,
                        borderRadius: 0,
                        barPercentage: 0.72,
                        categoryPercentage: 0.82,
                        datalabels: {
                            display: true,
                            align: 'center',
                            anchor: 'center',
                            color: '#ffffff',
                            font: {
                                family: "'Plus Jakarta Sans', sans-serif",
                                weight: '800',
                                size: 13
                            },
                            formatter: (val) => val > 0 ? val : ''
                        }
                    }
                ]
            },
            plugins: [topStackedBarLabelsPlugin],
            options: {
                responsive: true,
                maintainAspectRatio: false,
                animation: {
                    duration: 900,
                    easing: 'easeOutQuart'
                },
                layout: {
                    padding: {
                        top: 45,
                        bottom: 5
                    }
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(15, 40, 98, 0.96)',
                        titleFont: { family: "'Plus Jakarta Sans', sans-serif", size: 14, weight: 'bold' },
                        bodyFont: { family: "'Inter', sans-serif", size: 13 },
                        padding: 14,
                        cornerRadius: 8,
                        callbacks: {
                            title: (items) => {
                                const idx = items[0].dataIndex;
                                return consolidatedData[idx].localBody;
                            },
                            afterBody: (context) => {
                                const idx = context[0].dataIndex;
                                const item = consolidatedData[idx];
                                return `------------------------\nTotal Target: ${item.target} Units\nAchievement: ${item.achievementPct}%`;
                            }
                        }
                    }
                },
                scales: {
                    x: {
                        stacked: true,
                        grid: {
                            display: false
                        },
                        ticks: {
                            font: {
                                family: "'Plus Jakarta Sans', sans-serif",
                                weight: '800',
                                size: 11.5
                            },
                            color: '#212529'
                        }
                    },
                    y: {
                        stacked: true,
                        suggestedMax: maxTarget * 1.32,
                        grid: {
                            color: '#e9ecef',
                            drawBorder: false
                        },
                        ticks: {
                            font: {
                                family: "'Inter', sans-serif",
                                weight: '700',
                                size: 12
                            },
                            color: '#495057'
                        },
                        title: {
                            display: true,
                            text: 'Total Units',
                            font: {
                                family: "'Plus Jakarta Sans', sans-serif",
                                weight: '800',
                                size: 13
                            },
                            color: '#212529'
                        }
                    }
                }
            }
        });
    }

    renderDonutChart(completedUnits, pendingUnits) {
        const canvas = document.getElementById('donutChart');
        if (!canvas) return;

        if (this.donutChartInstance) {
            this.donutChartInstance.destroy();
        }

        const total = completedUnits + pendingUnits;
        const achPct = total > 0 ? ((completedUnits / total) * 100).toFixed(1) : 0;

        const centerEl = document.getElementById('donutCenterPct');
        if (centerEl) {
            centerEl.textContent = `${achPct}%`;
        }

        this.donutChartInstance = new Chart(canvas, {
            type: 'doughnut',
            data: {
                labels: ['Completed Units', 'Pending Units'],
                datasets: [{
                    data: [completedUnits, pendingUnits],
                    backgroundColor: ['#198754', '#dc3545'],
                    hoverBackgroundColor: ['#146c43', '#b02a37'],
                    borderWidth: 2.5,
                    borderColor: '#ffffff',
                    datalabels: {
                        display: false
                    }
                }]
            },
            options: {
                responsive: true,
                maintainAspectRatio: false,
                cutout: '72%',
                animation: {
                    animateScale: true,
                    animateRotate: true,
                    duration: 900
                },
                plugins: {
                    legend: {
                        display: false
                    },
                    tooltip: {
                        backgroundColor: 'rgba(15, 40, 98, 0.96)',
                        callbacks: {
                            label: (ctx) => {
                                const val = ctx.raw;
                                const pct = total > 0 ? ((val / total) * 100).toFixed(1) : 0;
                                return `${ctx.label}: ${val} Units (${pct}%)`;
                            }
                        }
                    }
                }
            }
        });
    }

    resizeAll() {
        if (this.mainBarChartInstance) this.mainBarChartInstance.resize();
        if (this.donutChartInstance) this.donutChartInstance.resize();
    }
}

const chartManager = new ChartManager();
