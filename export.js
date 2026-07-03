/**
 * ============================================================================
 * SAMAGRA DASHBOARD GENERATOR – EXPORT MODULE (export.js) v3.0
 *
 * Landscape-first multi-section export:
 *   PNG  → 4 separate landscape slides (one per section) at 1920×1080 / 4K
 *   PDF  → 4-page landscape A3 PDF (one section per page)
 *   Print → browser landscape print triggered via CSS @page
 * ============================================================================
 */

class ExportManager {
    constructor() {
        this.isExporting = false;

        // Section definitions (IDs must match capture-wrapper divs in HTML)
        this.SECTIONS = [
            { id: 'captureOverall',   label: 'District_Overall',  num: '01', title: 'District Overall Performance' },
            { id: 'captureLocalBody', label: 'Local_Body',        num: '02', title: 'Local Body Wise Performance'  },
            { id: 'captureWards',     label: 'Wards',             num: '03', title: 'Wards Performance'            },
            { id: 'captureGP',        label: 'Gram_Panchayat',    num: '04', title: 'Gram Panchayat Performance'  },
        ];
    }

    // ─── Toast ───────────────────────────────────────────────────────────────

    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toastId = 'toast_' + Date.now();
        const bg   = type === 'success' ? 'bg-success' : type === 'error' ? 'bg-danger' : 'bg-navy';
        const icon = type === 'success' ? 'fa-circle-check' : type === 'error' ? 'fa-triangle-exclamation' : 'fa-spinner fa-spin';

        container.insertAdjacentHTML('beforeend', `
            <div id="${toastId}" class="toast show align-items-center ${bg} text-white border-0 shadow-lg rounded-3" role="alert">
                <div class="d-flex p-2">
                    <div class="toast-body d-flex align-items-center gap-2 fw-semibold">
                        <i class="fa-solid ${icon} fs-5 text-warning"></i>
                        <span>${message}</span>
                    </div>
                </div>
            </div>`);

        setTimeout(() => {
            const el = document.getElementById(toastId);
            if (el) el.remove();
        }, 5000);
    }

    // ─── Helpers ─────────────────────────────────────────────────────────────

    /** Return available section divs that exist in the DOM */
    _availableSections() {
        return this.SECTIONS.filter(s => document.getElementById(s.id));
    }

    /** District title string for filenames */
    _districtSlug() {
        return (document.getElementById('districtInput')?.value || 'District')
            .replace(/[^a-zA-Z0-9]/g, '_').replace(/_+/g, '_').replace(/^_|_$/g, '');
    }

    /** Populate mini-headers inside each capture div with current district/date */
    _populateMiniHeaders() {
        const district = document.getElementById('dashHeaderTitle')?.textContent?.trim() || '';
        const date     = document.getElementById('dashReportDate')?.textContent?.trim()  || '';
        this.SECTIONS.forEach(s => {
            const dEl = document.getElementById(`mhDistrict_${s.id}`);
            const dtEl = document.getElementById(`mhDate_${s.id}`);
            if (dEl)  dEl.textContent  = district;
            if (dtEl) dtEl.textContent = `Data as on: ${date}`;
        });
    }

    /** Enter export mode: apply class, show mini-headers, wait for charts to settle */
    async _enterExportMode() {
        this._populateMiniHeaders();
        document.getElementById('dashboardCaptureTarget')?.classList.add('exporting-mode');
        chartManager.resizeAll();
        await new Promise(r => setTimeout(r, 600));
    }

    /** Exit export mode */
    _exitExportMode() {
        document.getElementById('dashboardCaptureTarget')?.classList.remove('exporting-mode');
        chartManager.resizeAll();
    }

    /**
     * Capture a single DOM element as an html2canvas canvas.
     * @param {HTMLElement} el
     * @param {number}      scale
     */
    async _capture(el, scale = 2) {
        return html2canvas(el, {
            scale,
            useCORS:         true,
            allowTaint:      true,
            backgroundColor: '#f1f5f9',
            logging:         false,
            windowWidth:     1920,
            scrollX: 0,
            scrollY: -window.scrollY
        });
    }

    /** Download a canvas as a PNG file */
    _downloadCanvas(canvas, filename) {
        const link = document.createElement('a');
        link.download = filename;
        link.href = canvas.toDataURL('image/png');
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
    }

    // ─── PNG Export ──────────────────────────────────────────────────────────

    /**
     * Export each section as a separate landscape PNG.
     * @param {number} targetWidth  – 1920 for FHD, 3840 for 4K
     * @param {string} qualityLabel – '1080p_FHD' | '4K_UHD'
     */
    async exportPNG(targetWidth, qualityLabel) {
        if (this.isExporting) return;
        this.isExporting = true;

        const sections = this._availableSections();
        if (!sections.length) {
            this.showToast('No dashboard sections found. Generate the dashboard first.', 'error');
            this.isExporting = false;
            return;
        }

        this.showToast(`Rendering ${sections.length} landscape slides at ${qualityLabel}… please wait.`, 'info');

        try {
            await this._enterExportMode();

            const slug = this._districtSlug();

            for (const s of sections) {
                const el = document.getElementById(s.id);
                if (!el) continue;

                // Scale so that the section renders at exactly targetWidth
                const elW   = el.offsetWidth || 1920;
                const scale = targetWidth / elW;

                const canvas = await this._capture(el, scale);
                this._downloadCanvas(canvas, `${slug}_S${s.num}_${s.label}_${qualityLabel}.png`);

                await new Promise(r => setTimeout(r, 500)); // throttle between downloads
            }

            this.showToast(`✓ ${sections.length} landscape PNG slides downloaded!`, 'success');
        } catch (err) {
            console.error('PNG export error:', err);
            this.showToast(`PNG export failed: ${err.message}`, 'error');
        } finally {
            this._exitExportMode();
            this.isExporting = false;
        }
    }

    // ─── PDF Export ──────────────────────────────────────────────────────────

    /**
     * Generate a multi-page landscape A3 PDF (one section per page).
     */
    async exportPDF() {
        if (this.isExporting) return;
        this.isExporting = true;

        const sections = this._availableSections();
        if (!sections.length) {
            this.showToast('No dashboard sections found. Generate the dashboard first.', 'error');
            this.isExporting = false;
            return;
        }

        this.showToast(`Building ${sections.length}-page landscape PDF… please wait.`, 'info');

        try {
            await this._enterExportMode();

            const { jsPDF } = window.jspdf;
            const pdf  = new jsPDF({ orientation: 'landscape', unit: 'mm', format: 'a3' });
            const pdfW = pdf.internal.pageSize.getWidth();   // 420mm (A3 landscape)
            const pdfH = pdf.internal.pageSize.getHeight();  // 297mm

            // Margins (mm)
            const marginX = 8;
            const marginY = 8;
            const usableW = pdfW - marginX * 2;
            const usableH = pdfH - marginY * 2;

            const slug = this._districtSlug();

            for (let i = 0; i < sections.length; i++) {
                const s  = sections[i];
                const el = document.getElementById(s.id);
                if (!el) continue;

                // Capture at 2× scale for crisp PDF rendering
                const canvas  = await this._capture(el, 2);
                const imgData = canvas.toDataURL('image/png');

                const imgW    = canvas.width;
                const imgH    = canvas.height;
                const ratio   = imgW / imgH;

                // Fit image to usable area maintaining aspect ratio
                let drawW = usableW;
                let drawH = usableW / ratio;
                if (drawH > usableH) {
                    drawH = usableH;
                    drawW = usableH * ratio;
                }

                const xOff = marginX + (usableW - drawW) / 2;
                const yOff = marginY + (usableH - drawH) / 2;

                if (i > 0) pdf.addPage('a3', 'landscape');

                // White background for this page
                pdf.setFillColor(241, 245, 249); // #f1f5f9
                pdf.rect(0, 0, pdfW, pdfH, 'F');

                pdf.addImage(imgData, 'PNG', xOff, yOff, drawW, drawH, '', 'FAST');

                // Page footer
                pdf.setFontSize(7);
                pdf.setTextColor(148, 163, 184);
                pdf.text(
                    `${slug.replace(/_/g, ' ')}  ·  ${s.title}  ·  Page ${i + 1} of ${sections.length}`,
                    pdfW / 2,
                    pdfH - 3,
                    { align: 'center' }
                );

                await new Promise(r => setTimeout(r, 300)); // allow GC between pages
            }

            pdf.save(`${slug}_Executive_Dashboard_${sections.length}Sections_Landscape.pdf`);
            this.showToast(`✓ ${sections.length}-page landscape PDF generated!`, 'success');
        } catch (err) {
            console.error('PDF export error:', err);
            this.showToast(`PDF export failed: ${err.message}`, 'error');
        } finally {
            this._exitExportMode();
            this.isExporting = false;
        }
    }

    // ─── Print ───────────────────────────────────────────────────────────────

    triggerPrint() {
        window.print();
    }
}

const exportManager = new ExportManager();
