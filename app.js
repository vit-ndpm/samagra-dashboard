/**
 * ============================================================================
 * SAMAGRA DASHBOARD GENERATOR – APPLICATION CORE MODULE (app.js)
 * Manages DOM events, drag-and-drop zones (3 files), view switching,
 * and Service Worker registration for PWA offline capability.
 * ============================================================================
 */

document.addEventListener('DOMContentLoaded', () => {

    // ── PWA Service Worker ───────────────────────────────────────
    if ('serviceWorker' in navigator) {
        navigator.serviceWorker.register('service-worker.js')
            .then(r  => console.log('SW registered:', r.scope))
            .catch(e => console.warn('SW registration failed:', e));
    }

    // ── DOM References ───────────────────────────────────────────
    const dropZoneGP        = document.getElementById('dropZoneGP');
    const fileGP            = document.getElementById('fileGP');
    const statusGP          = document.getElementById('statusGP');

    const dropZoneWard      = document.getElementById('dropZoneWard');
    const fileWard          = document.getElementById('fileWard');
    const statusWard        = document.getElementById('statusWard');

    const dropZoneLocalBody = document.getElementById('dropZoneLocalBody');
    const fileLocalBody     = document.getElementById('fileLocalBody');
    const statusLocalBody   = document.getElementById('statusLocalBody');

    const districtInput       = document.getElementById('districtInput');
    const btnLoadSample       = document.getElementById('btnLoadSample');
    const btnDownloadSamples  = document.getElementById('btnDownloadSamples');
    const btnResetFiles       = document.getElementById('btnResetFiles');
    const btnGenerateDashboard= document.getElementById('btnGenerateDashboard');
    const btnBackToUpload     = document.getElementById('btnBackToUpload');

    const uploadSection    = document.getElementById('uploadSection');
    const dashboardSection = document.getElementById('dashboardSection');

    const btnExport1080p = document.getElementById('btnExport1080p');
    const btnExport4K    = document.getElementById('btnExport4K');
    const btnExportPDF   = document.getElementById('btnExportPDF');
    const btnPrint       = document.getElementById('btnPrint');

    // ── Drag-and-Drop Setup ──────────────────────────────────────
    function setupDropZone(dropEl, fileEl, statusEl, typeLabel) {
        ['dragenter', 'dragover'].forEach(ev =>
            dropEl.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); dropEl.classList.add('dragover'); }, false)
        );
        ['dragleave', 'drop'].forEach(ev =>
            dropEl.addEventListener(ev, e => { e.preventDefault(); e.stopPropagation(); dropEl.classList.remove('dragover'); }, false)
        );

        dropEl.addEventListener('drop', e => {
            const files = e.dataTransfer.files;
            if (files.length > 0) handleFileSelection(files[0], statusEl, typeLabel, dropEl);
        });

        fileEl.addEventListener('change', e => {
            if (e.target.files.length > 0) handleFileSelection(e.target.files[0], statusEl, typeLabel, dropEl);
        });
    }

    // ── File Selection Handler ───────────────────────────────────
    async function handleFileSelection(file, statusEl, typeLabel, dropEl) {
        statusEl.className = 'badge bg-warning-subtle text-warning px-3 py-2 rounded-pill fw-medium';
        statusEl.innerHTML = `<i class="fa-solid fa-spinner fa-spin me-1"></i> Parsing ${file.name}…`;
        dropEl.classList.remove('file-loaded');

        try {
            const rows = await excelProcessor.parseFile(file, typeLabel);
            statusEl.className = 'badge bg-success-subtle text-success px-3 py-2 rounded-pill fw-bold';
            statusEl.innerHTML = `<i class="fa-solid fa-circle-check me-1"></i> ${file.name} (${rows.length} records)`;
            dropEl.classList.add('file-loaded');
            exportManager.showToast(`✓ Loaded ${rows.length} records from ${file.name}`, 'success');
        } catch (err) {
            statusEl.className = 'badge bg-danger-subtle text-danger px-3 py-2 rounded-pill fw-bold';
            statusEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation me-1"></i> Invalid Dataset`;
            exportManager.showToast(err.message, 'error');
            console.error('File load error:', err);
        }
    }

    // Initialise all three drop zones
    setupDropZone(dropZoneGP,        fileGP,        statusGP,        'GP');
    setupDropZone(dropZoneWard,      fileWard,      statusWard,      'WARD');
    setupDropZone(dropZoneLocalBody, fileLocalBody, statusLocalBody, 'LOCAL_BODY');

    // ── View Switching ───────────────────────────────────────────
    function switchView(toDashboard) {
        if (toDashboard) {
            uploadSection.classList.add('d-none');
            dashboardSection.classList.remove('d-none');
            window.scrollTo({ top: 0, behavior: 'smooth' });
            setTimeout(() => chartManager.resizeAll(), 250);
        } else {
            dashboardSection.classList.add('d-none');
            uploadSection.classList.remove('d-none');
            window.scrollTo({ top: 0, behavior: 'smooth' });
        }
    }

    // ── Reset Badge Helper ───────────────────────────────────────
    function resetBadge(statusEl) {
        statusEl.className = 'badge bg-secondary-subtle text-secondary px-3 py-2 rounded-pill fw-medium';
        statusEl.innerHTML = '<i class="fa-solid fa-circle-exclamation me-1"></i> No file selected';
    }

    // ── Load Sample Data ─────────────────────────────────────────
    btnLoadSample.addEventListener('click', () => {
        districtInput.value = 'NARMADAPURAM DISTRICT';

        statusGP.className = statusWard.className = statusLocalBody.className =
            'badge bg-success-subtle text-success px-3 py-2 rounded-pill fw-bold';
        statusGP.innerHTML        = '<i class="fa-solid fa-circle-check me-1"></i> NARMADAPURAM_Gram_Panchayat.xlsx (Sample)';
        statusWard.innerHTML      = '<i class="fa-solid fa-circle-check me-1"></i> NARMADAPURAM_Ward.xlsx (Sample)';
        statusLocalBody.innerHTML = '<i class="fa-solid fa-circle-check me-1"></i> Narmadapuram_localbody.xlsx (Sample)';

        [dropZoneGP, dropZoneWard, dropZoneLocalBody].forEach(z => z.classList.add('file-loaded'));

        const data = excelProcessor.loadSampleNarmadapuramData();
        dashboardController.renderDashboard(data, districtInput.value);
        switchView(true);
        exportManager.showToast('Loaded official sample dataset for Narmadapuram District!', 'success');
    });

    // ── Download Sample Files ────────────────────────────────────
    if (btnDownloadSamples) {
        btnDownloadSamples.addEventListener('click', () => {
            excelProcessor.downloadSampleExcelFiles();
            exportManager.showToast('Downloading sample Excel files (.xlsx)…', 'info');
        });
    }

    // ── Generate Dashboard ───────────────────────────────────────
    btnGenerateDashboard.addEventListener('click', () => {
        const hasAny = excelProcessor.rawGPData || excelProcessor.rawWardData || excelProcessor.rawLocalBodyData;
        if (!hasAny) {
            exportManager.showToast("Please upload at least one Excel dataset or click 'Load Sample Data'.", 'error');
            return;
        }

        try {
            const data      = excelProcessor.consolidateDatasets();
            const distName  = (districtInput.value || 'DISTRICT').trim();
            dashboardController.renderDashboard(data, distName);
            switchView(true);
            exportManager.showToast('Executive Dashboard generated successfully!', 'success');
        } catch (err) {
            exportManager.showToast(err.message, 'error');
        }
    });

    // ── Back to Upload ───────────────────────────────────────────
    btnBackToUpload.addEventListener('click', () => switchView(false));

    // ── Reset ────────────────────────────────────────────────────
    btnResetFiles.addEventListener('click', () => {
        excelProcessor.rawGPData        = null;
        excelProcessor.rawWardData      = null;
        excelProcessor.rawLocalBodyData = null;

        fileGP.value = fileWard.value = fileLocalBody.value = '';

        resetBadge(statusGP);
        resetBadge(statusWard);
        resetBadge(statusLocalBody);

        [dropZoneGP, dropZoneWard, dropZoneLocalBody].forEach(z => z.classList.remove('file-loaded'));

        exportManager.showToast('All uploaded datasets have been reset.', 'info');
    });

    // ── Export Handlers ──────────────────────────────────────────
    btnExport1080p.addEventListener('click', () => exportManager.exportPNG(1920, '1080p_FHD'));
    btnExport4K.addEventListener('click',    () => exportManager.exportPNG(3840, '4K_UHD'));
    btnExportPDF.addEventListener('click',   () => exportManager.exportPDF());
    btnPrint.addEventListener('click',       () => exportManager.triggerPrint());

    // ── Responsive Resize ────────────────────────────────────────
    window.addEventListener('resize', () => chartManager.resizeAll());
});
