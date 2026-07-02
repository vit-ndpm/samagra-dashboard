/**
 * ============================================================================
 * SAMAGRA DASHBOARD GENERATOR – APPLICATION CORE MODULE (app.js)
 * Main entry point managing DOM events, drag & drop zones, view switching,
 * dataset validation alerts, and Service Worker registration for PWA offline capability.
 * ============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {
    // Register PWA Service Worker
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('service-worker.js')
            .then(reg => console.log('Service Worker registered successfully:', reg.scope))
            .catch(err => console.warn('Service Worker registration failed:', err));
    }

    // DOM Elements
    const dropZoneGP = document.getElementById('dropZoneGP');
    const fileGP = document.getElementById('fileGP');
    const statusGP = document.getElementById('statusGP');

    const dropZoneWard = document.getElementById('dropZoneWard');
    const fileWard = document.getElementById('fileWard');
    const statusWard = document.getElementById('statusWard');

    const districtInput = document.getElementById('districtInput');
    const btnLoadSample = document.getElementById('btnLoadSample');
    const btnDownloadSamples = document.getElementById('btnDownloadSamples');
    const btnResetFiles = document.getElementById('btnResetFiles');
    const btnGenerateDashboard = document.getElementById('btnGenerateDashboard');
    const btnBackToUpload = document.getElementById('btnBackToUpload');

    const uploadSection = document.getElementById('uploadSection');
    const dashboardSection = document.getElementById('dashboardSection');

    // Export buttons
    const btnExport1080p = document.getElementById('btnExport1080p');
    const btnExport4K = document.getElementById('btnExport4K');
    const btnExportPDF = document.getElementById('btnExportPDF');
    const btnPrint = document.getElementById('btnPrint');

    /**
     * Setup drag-and-drop zone events
     */
    function setupDropZone(dropZoneEl, fileInputEl, statusEl, typeLabel) {
        ['dragenter', 'dragover'].forEach(eventName => {
            dropZoneEl.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropZoneEl.classList.add('dragover');
            }, false);
        });

        ['dragleave', 'drop'].forEach(eventName => {
            dropZoneEl.addEventListener(eventName, (e) => {
                e.preventDefault();
                e.stopPropagation();
                dropZoneEl.classList.remove('dragover');
            }, false);
        });

        dropZoneEl.addEventListener('drop', (e) => {
            const dt = e.dataTransfer;
            const files = dt.files;
            if (files.length > 0) {
                handleFileSelection(files[0], statusEl, typeLabel);
            }
        });

        fileInputEl.addEventListener('change', (e) => {
            if (e.target.files.length > 0) {
                handleFileSelection(e.target.files[0], statusEl, typeLabel);
            }
        });
    }

    /**
     * Parse and validate user selected Excel file
     */
    async function handleFileSelection(file, statusEl, typeLabel) {
        statusEl.className = 'badge bg-warning-subtle text-warning px-3 py-2 rounded-pill fw-medium';
        statusEl.innerHTML = `<i class="fa-solid fa-spinner fa-spin me-1"></i> Parsing ${file.name}...`;

        try {
            const parsedRows = await excelProcessor.parseFile(file, typeLabel);
            statusEl.className = 'badge bg-success-subtle text-success px-3 py-2 rounded-pill fw-bold';
            statusEl.innerHTML = `<i class="fa-solid fa-circle-check me-1"></i> ${file.name} (${parsedRows.length} valid records)`;
            exportManager.showToast(`Successfully loaded ${parsedRows.length} records from ${file.name}`, 'success');
        } catch (err) {
            statusEl.className = 'badge bg-danger-subtle text-danger px-3 py-2 rounded-pill fw-bold';
            statusEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation me-1"></i> Invalid Dataset`;
            exportManager.showToast(err.message, 'error');
            console.error("File loading failure:", err);
        }
    }

    // Initialize drop zones
    setupDropZone(dropZoneGP, fileGP, statusGP, 'GP');
    setupDropZone(dropZoneWard, fileWard, statusWard, 'WARD');

    /**
     * Switch between Configuration Upload view and Executive Dashboard view
     */
    function switchView(toDashboard) {
        if (toDashboard) {
            uploadSection.classList.add('d-none');
            dashboardSection.classList.remove('d-none');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setTimeout(() => chartManager.resizeAll(), 200);
        } else {
            dashboardSection.classList.add('d-none');
            uploadSection.classList.remove('d-none');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }

    /**
     * Load Sample Narmadapuram Data button click
     */
    btnLoadSample.addEventListener('click', () => {
        districtInput.value = "NARMADAPURAM DISTRICT";
        statusGP.className = 'badge bg-success-subtle text-success px-3 py-2 rounded-pill fw-bold';
        statusGP.innerHTML = `<i class="fa-solid fa-circle-check me-1"></i> NARMADAPURAM_Gram_Panchayat.xlsx (Sample)`;

        statusWard.className = 'badge bg-success-subtle text-success px-3 py-2 rounded-pill fw-bold';
        statusWard.innerHTML = `<i class="fa-solid fa-circle-check me-1"></i> NARMADAPURAM_Ward.xlsx (Sample)`;

        const consolidated = excelProcessor.loadSampleNarmadapuramData();
        dashboardController.renderDashboard(consolidated, districtInput.value);
        switchView(true);
        exportManager.showToast("Loaded official sample dataset for Narmadapuram District!", 'success');
    });

    /**
     * Download Sample Excel files button click
     */
    if (btnDownloadSamples) {
        btnDownloadSamples.addEventListener('click', () => {
            excelProcessor.downloadSampleExcelFiles();
            exportManager.showToast("Downloading sample Excel files (.xlsx)...", 'info');
        });
    }

    /**
     * Generate Dashboard button click
     */
    btnGenerateDashboard.addEventListener('click', () => {
        if (!excelProcessor.rawGPData && !excelProcessor.rawWardData) {
            exportManager.showToast("Please upload at least one Excel dataset or click 'Load Sample Data'.", 'error');
            return;
        }

        try {
            const consolidated = excelProcessor.consolidateDatasets();
            const distName = (districtInput.value || "DISTRICT").trim();
            dashboardController.renderDashboard(consolidated, distName);
            switchView(true);
            exportManager.showToast("Executive Dashboard generated successfully!", 'success');
        } catch (err) {
            exportManager.showToast(err.message, 'error');
        }
    });

    /**
     * Back to Configuration button click
     */
    btnBackToUpload.addEventListener('click', () => {
        switchView(false);
    });

    /**
     * Reset button click
     */
    btnResetFiles.addEventListener('click', () => {
        excelProcessor.rawGPData = null;
        excelProcessor.rawWardData = null;
        fileGP.value = '';
        fileWard.value = '';
        statusGP.className = 'badge bg-secondary-subtle text-secondary px-3 py-2 rounded-pill fw-medium';
        statusGP.innerHTML = `<i class="fa-solid fa-circle-exclamation me-1"></i> No file selected`;
        statusWard.className = 'badge bg-secondary-subtle text-secondary px-3 py-2 rounded-pill fw-medium';
        statusWard.innerHTML = `<i class="fa-solid fa-circle-exclamation me-1"></i> No file selected`;
        exportManager.showToast("Uploaded datasets reset.", 'info');
    });

    /**
     * Setup Export Handlers
     */
    btnExport1080p.addEventListener('click', () => exportManager.exportPNG(1920, '1080p_FHD'));
    btnExport4K.addEventListener('click', () => exportManager.exportPNG(3840, '4K_UHD'));
    btnExportPDF.addEventListener('click', () => exportManager.exportPDF());
    btnPrint.addEventListener('click', () => exportManager.triggerPrint());

    /**
     * Handle Responsive Resizing
     */
    window.addEventListener('resize', () => {
        chartManager.resizeAll();
    });
});
