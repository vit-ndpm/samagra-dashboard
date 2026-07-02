/**
 * ============================================================================
 * SAMAGRA DASHBOARD GENERATOR – EXPORT & PRESENTATION MODULE (export.js)
 * Implements high-resolution PNG rendering (1920x1080 & 3840x2160), PDF
 * generation via jsPDF + html2canvas, and optimized browser print triggers.
 * ============================================================================
 */

class ExportManager {
    constructor() {
        this.isExporting = false;
    }

    /**
     * Show loading toast notifications during heavy canvas rendering
     */
    showToast(message, type = 'info') {
        const container = document.getElementById('toastContainer');
        if (!container) return;

        const toastId = 'toast_' + Date.now();
        const bgClass = type === 'info' ? 'bg-navy text-white' : (type === 'success' ? 'bg-success text-white' : 'bg-danger text-white');
        const icon = type === 'info' ? 'fa-spinner fa-spin text-warning' : (type === 'success' ? 'fa-check-circle' : 'fa-exclamation-triangle');

        const toastHtml = `
            <div id="${toastId}" class="toast show align-items-center ${bgClass} border-0 shadow-lg rounded-3" role="alert" aria-live="assertive" aria-atomic="true">
                <div class="d-flex p-2">
                    <div class="toast-body d-flex align-items-center gap-2 fw-semibold">
                        <i class="fa-solid ${icon} fs-5"></i>
                        <span>${message}</span>
                    </div>
                </div>
            </div>
        `;

        container.insertAdjacentHTML('beforeend', toastHtml);

        setTimeout(() => {
            const el = document.getElementById(toastId);
            if (el) el.remove();
        }, 4000);
    }

    /**
     * Export target dashboard element as PNG image at specific dimensions
     * @param {number} targetWidth - e.g. 1920 or 3840
     * @param {string} qualityLabel - e.g. '1080p_FHD' or '4K_UHD'
     */
    async exportPNG(targetWidth, qualityLabel) {
        if (this.isExporting) return;
        this.isExporting = true;

        const captureEl = document.getElementById('dashboardCaptureTarget');
        if (!captureEl) {
            this.isExporting = false;
            return;
        }

        this.showToast(`Rendering ${qualityLabel} presentation PNG... Please wait.`, 'info');

        try {
            // Store original inline styling
            const origStyle = captureEl.getAttribute('style') || '';
            const origClass = captureEl.className;

            // Apply fixed presentation width for clean capture
            captureEl.classList.add('exporting-mode');
            
            // Allow Chart.js animation/layout to settle at 1920px width
            chartManager.resizeAll();
            await new Promise(r => setTimeout(r, 400));

            const currentWidth = captureEl.offsetWidth || 1920;
            const scaleFactor = targetWidth / currentWidth;

            const canvas = await html2canvas(captureEl, {
                scale: scaleFactor,
                useCORS: true,
                allowTaint: true,
                backgroundColor: '#ffffff',
                logging: false,
                windowWidth: 1920
            });

            // Restore original UI state
            captureEl.className = origClass;
            captureEl.setAttribute('style', origStyle);
            chartManager.resizeAll();

            // Trigger file download
            const imageURI = canvas.toDataURL('image/png');
            const link = document.createElement('a');
            const districtTitle = (document.getElementById('districtInput').value || 'District').replace(/[^a-zA-Z0-9]/g, '_');
            link.download = `${districtTitle}_Dashboard_${qualityLabel}_${Date.now()}.png`;
            link.href = imageURI;
            document.body.appendChild(link);
            link.click();
            document.body.removeChild(link);

            this.showToast(`Dashboard successfully downloaded as ${qualityLabel} PNG!`, 'success');
        } catch (err) {
            console.error("PNG Export error:", err);
            this.showToast(`Failed to generate PNG image: ${err.message}`, 'error');
        } finally {
            this.isExporting = false;
        }
    }

    /**
     * Export dashboard as high-resolution PDF document
     */
    async exportPDF() {
        if (this.isExporting) return;
        this.isExporting = true;

        const captureEl = document.getElementById('dashboardCaptureTarget');
        if (!captureEl) {
            this.isExporting = false;
            return;
        }

        this.showToast("Generating Executive PDF Document... Please wait.", 'info');

        try {
            const origStyle = captureEl.getAttribute('style') || '';
            const origClass = captureEl.className;

            captureEl.classList.add('exporting-mode');
            chartManager.resizeAll();
            await new Promise(r => setTimeout(r, 400));

            const canvas = await html2canvas(captureEl, {
                scale: 1.5,
                useCORS: true,
                backgroundColor: '#ffffff',
                logging: false,
                windowWidth: 1920
            });

            captureEl.className = origClass;
            captureEl.setAttribute('style', origStyle);
            chartManager.resizeAll();

            const imgData = canvas.toDataURL('image/png');
            const { jsPDF } = window.jspdf;
            
            // Create A3/A4 landscape PDF
            const pdf = new jsPDF({
                orientation: 'landscape',
                unit: 'mm',
                format: 'a3'
            });

            const pdfWidth = pdf.internal.pageSize.getWidth();
            const pdfHeight = pdf.internal.pageSize.getHeight();

            const imgProps = pdf.getImageProperties(imgData);
            const ratio = imgProps.width / imgProps.height;
            let drawWidth = pdfWidth;
            let drawHeight = pdfWidth / ratio;

            if (drawHeight > pdfHeight) {
                drawHeight = pdfHeight;
                drawWidth = pdfHeight * ratio;
            }

            const xOffset = (pdfWidth - drawWidth) / 2;
            const yOffset = (pdfHeight - drawHeight) / 2;

            pdf.addImage(imgData, 'PNG', xOffset, yOffset, drawWidth, drawHeight);
            
            const districtTitle = (document.getElementById('districtInput').value || 'District').replace(/[^a-zA-Z0-9]/g, '_');
            pdf.save(`${districtTitle}_Executive_Dashboard_${Date.now()}.pdf`);

            this.showToast("Executive PDF generated successfully!", 'success');
        } catch (err) {
            console.error("PDF Export error:", err);
            this.showToast(`Failed to generate PDF: ${err.message}`, 'error');
        } finally {
            this.isExporting = false;
        }
    }

    /**
     * Trigger browser print dialog
     */
    triggerPrint() {
        window.print();
    }
}

const exportManager = new ExportManager();
