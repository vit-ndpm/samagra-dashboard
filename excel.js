/**
 * ============================================================================
 * SAMAGRA DASHBOARD GENERATOR – EXCEL PROCESSING MODULE (excel.js)
 * Responsible for parsing SheetJS workbooks, validating schemas, consolidating
 * Gram Panchayat & Ward datasets, and generating presentation-grade sample data.
 * ============================================================================
 */

class ExcelProcessor {
    constructor() {
        this.rawGPData = null;
        this.rawWardData = null;
        this.consolidatedData = [];
        this.districtName = "NARMADAPURAM DISTRICT";
    }

    /**
     * Parse an uploaded file into JSON rows using SheetJS
     * @param {File} file 
     * @param {string} type - 'GP' or 'WARD'
     * @returns {Promise<Array>}
     */
    async parseFile(file, type) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();

            reader.onload = (e) => {
                try {
                    const data = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });

                    if (workbook.SheetNames.length === 0) {
                        return reject(new Error(`The uploaded ${file.name} contains no worksheets.`));
                    }

                    const firstSheetName = workbook.SheetNames[0];
                    const worksheet = workbook.Sheets[firstSheetName];

                    // Convert to JSON array with raw headers
                    const jsonData = XLSX.utils.sheet_to_json(worksheet, { defval: "" });

                    if (jsonData.length === 0) {
                        return reject(new Error(`The worksheet in ${file.name} appears to be empty.`));
                    }

                    // Validate and clean rows
                    const cleanedData = this.validateAndCleanRows(jsonData, file.name);
                    
                    if (type === 'GP') {
                        this.rawGPData = cleanedData;
                    } else {
                        this.rawWardData = cleanedData;
                    }

                    resolve(cleanedData);
                } catch (err) {
                    console.error("Error reading workbook:", err);
                    reject(new Error(`Failed to parse Excel file ${file.name}: ${err.message}`));
                }
            };

            reader.onerror = () => reject(new Error(`File reading error for ${file.name}.`));
            reader.readAsArrayBuffer(file);
        });
    }

    /**
     * Robustly identify required columns (Local Body & Status) and clean records
     * @param {Array} rows 
     * @param {string} fileName 
     */
    validateAndCleanRows(rows, fileName) {
        if (!rows || rows.length === 0) return [];

        const firstRow = rows[0];
        const keys = Object.keys(firstRow);

        // Find candidate header keys with case-insensitive matching
        let localBodyKey = null;
        let statusKey = null;

        for (const k of keys) {
            const normalized = k.trim().toLowerCase();
            if (
                normalized === 'local body' ||
                normalized === 'localbody' ||
                normalized === 'gram panchayat' ||
                normalized === 'ward' ||
                normalized === 'janpad panchayat' ||
                normalized === 'ulb' ||
                normalized.includes('body') ||
                normalized.includes('panchayat')
            ) {
                if (!localBodyKey) localBodyKey = k;
            }

            if (
                normalized === 'status' ||
                normalized === 'onboarding status' ||
                normalized === 'current status' ||
                normalized.includes('status')
            ) {
                if (!statusKey) statusKey = k;
            }
        }

        if (!localBodyKey || !statusKey) {
            throw new Error(
                `Missing required columns in "${fileName}". Expected columns like "Local Body" and "Status". Found columns: [${keys.join(", ")}]`
            );
        }

        const validRows = [];

        for (const row of rows) {
            const lbValue = String(row[localBodyKey] || "").trim();
            const stValue = String(row[statusKey] || "").trim();

            // Skip completely blank rows
            if (!lbValue && !stValue) continue;

            // Normalize Status
            let normalizedStatus = "UNKNOWN";
            const stUpper = stValue.toUpperCase();

            if (stUpper === 'ASSIGNED' || stUpper.includes('COMPLETED') || stUpper.includes('ASSIGNED')) {
                normalizedStatus = 'ASSIGNED';
            } else if (stUpper.includes('TO BE ONBOARDED') || stUpper.includes('PENDING') || stUpper.includes('ONBOARD')) {
                normalizedStatus = 'To be Onboarded';
            } else if (stValue === "") {
                normalizedStatus = 'To be Onboarded'; // Default empty status to pending
            }

            validRows.push({
                localBody: lbValue || "Unnamed Body",
                status: normalizedStatus,
                rawStatus: stValue
            });
        }

        return validRows;
    }

    /**
     * Consolidate Gram Panchayat and Ward datasets and calculate KPI metrics
     */
    consolidateDatasets() {
        const gpRows = this.rawGPData || [];
        const wardRows = this.rawWardData || [];
        const allRows = [...gpRows, ...wardRows];

        if (allRows.length === 0) {
            throw new Error("Both datasets are empty. Please upload valid Excel datasets.");
        }

        const bodyMap = new Map();

        for (const record of allRows) {
            const lb = record.localBody;
            if (!bodyMap.has(lb)) {
                bodyMap.set(lb, {
                    localBody: lb,
                    completed: 0,
                    pending: 0,
                    target: 0,
                    achievementPct: 0
                });
            }

            const item = bodyMap.get(lb);
            if (record.status === 'ASSIGNED') {
                item.completed += 1;
            } else {
                item.pending += 1;
            }
        }

        const consolidated = [];

        for (const [lbName, stats] of bodyMap.entries()) {
            stats.target = stats.completed + stats.pending;
            stats.achievementPct = stats.target > 0 ? Number(((stats.completed / stats.target) * 100).toFixed(1)) : 0;
            consolidated.push(stats);
        }

        // Step 6 requirement: Automatically sort Local Bodies by Target descending
        consolidated.sort((a, b) => {
            if (b.target !== a.target) {
                return b.target - a.target;
            }
            return b.achievementPct - a.achievementPct;
        });

        this.consolidatedData = consolidated;
        return consolidated;
    }

    /**
     * Load exact sample dataset matching Narmadapuram District official report screenshot
     */
    loadSampleNarmadapuramData() {
        this.districtName = "NARMADAPURAM DISTRICT";
        
        // Exact 16 Local Bodies from official screenshot breakdown
        const sampleBreakdown = [
            { localBody: "JP SEONI", completed: 95, pending: 1 },
            { localBody: "JP SOHA", completed: 0, pending: 65 },
            { localBody: "JP BABAI", completed: 30, pending: 34 },
            { localBody: "JP BANKHEDI", completed: 0, pending: 53 },
            { localBody: "JP PIPARIYA", completed: 0, pending: 53 },
            { localBody: "JP KESLA", completed: 0, pending: 52 },
            { localBody: "JP HOSH.", completed: 0, pending: 49 },
            { localBody: "NP ITARSI", completed: 0, pending: 34 },
            { localBody: "NP NARMADA", completed: 33, pending: 0 },
            { localBody: "NP PIPARIYA", completed: 0, pending: 21 },
            { localBody: "NP SEONI", completed: 0, pending: 16 },
            { localBody: "NP BANKHEDI", completed: 0, pending: 15 },
            { localBody: "NPar MAKHAN", completed: 15, pending: 0 },
            { localBody: "NPar SOHAGPUR", completed: 0, pending: 15 },
            { localBody: "NPar PACHMADHI CANT.", completed: 0, pending: 6 },
            { localBody: "NPar PACHMADHI SADA", completed: 0, pending: 1 }
        ];

        // Populate raw synthetic rows so export/download works seamlessly
        const syntheticGP = [];
        const syntheticWard = [];

        for (const item of sampleBreakdown) {
            const isWard = item.localBody.startsWith("NP") || item.localBody.startsWith("NPar");
            const targetArray = isWard ? syntheticWard : syntheticGP;

            for (let i = 0; i < item.completed; i++) {
                targetArray.push({ localBody: item.localBody, status: "ASSIGNED", rawStatus: "ASSIGNED" });
            }
            for (let i = 0; i < item.pending; i++) {
                targetArray.push({ localBody: item.localBody, status: "To be Onboarded", rawStatus: "To be Onboarded" });
            }
        }

        this.rawGPData = syntheticGP;
        this.rawWardData = syntheticWard;

        return this.consolidateDatasets();
    }

    /**
     * Generate and trigger download for sample Excel files (.xlsx)
     */
    downloadSampleExcelFiles() {
        if (!this.rawGPData || !this.rawWardData) {
            this.loadSampleNarmadapuramData();
        }

        // Create GP Workbook
        const gpRows = (this.rawGPData.length > 0 ? this.rawGPData : [{ localBody: "JP SEONI", status: "ASSIGNED" }]).map(r => ({
            "Local Body": r.localBody,
            "Status": r.status
        }));
        const wsGP = XLSX.utils.json_to_sheet(gpRows);
        const wbGP = XLSX.utils.book_new();
        XLSX.utils.book_append_sheet(wbGP, wsGP, "Gram Panchayats");
        XLSX.writeFile(wbGP, "NARMADAPURAM_Gram_Panchayat.xlsx");

        // Delay slightly for second file download
        setTimeout(() => {
            const wardRows = (this.rawWardData.length > 0 ? this.rawWardData : [{ localBody: "NP NARMADA", status: "ASSIGNED" }]).map(r => ({
                "Local Body": r.localBody,
                "Status": r.status
            }));
            const wsWard = XLSX.utils.json_to_sheet(wardRows);
            const wbWard = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wbWard, wsWard, "Wards");
            XLSX.writeFile(wbWard, "NARMADAPURAM_Ward.xlsx");
        }, 300);
    }
}

// Global Excel Processor instance
const excelProcessor = new ExcelProcessor();
