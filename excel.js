/**
 * ============================================================================
 * SAMAGRA DASHBOARD GENERATOR – EXCEL PROCESSING MODULE (excel.js)
 * Returns { gp, ward, localBody, all } from consolidateDatasets()
 * so each section of the dashboard gets its own independent dataset.
 * ============================================================================
 */

class ExcelProcessor {
    constructor() {
        this.rawGPData        = null;
        this.rawWardData      = null;
        this.rawLocalBodyData = null;
        this.districtName     = 'NARMADAPURAM DISTRICT';
    }

    /**
     * Parse an uploaded Excel / CSV file.
     * @param {File}   file
     * @param {string} type – 'GP' | 'WARD' | 'LOCAL_BODY'
     */
    async parseFile(file, type) {
        return new Promise((resolve, reject) => {
            const reader = new FileReader();
            reader.onload = (e) => {
                try {
                    const data     = new Uint8Array(e.target.result);
                    const workbook = XLSX.read(data, { type: 'array' });

                    if (!workbook.SheetNames.length)
                        return reject(new Error(`${file.name} contains no worksheets.`));

                    const ws       = workbook.Sheets[workbook.SheetNames[0]];
                    const jsonData = XLSX.utils.sheet_to_json(ws, { defval: '' });

                    if (!jsonData.length)
                        return reject(new Error(`Worksheet in ${file.name} is empty.`));

                    const cleaned = this.validateAndCleanRows(jsonData, file.name);

                    if      (type === 'GP')         this.rawGPData        = cleaned;
                    else if (type === 'WARD')       this.rawWardData      = cleaned;
                    else                            this.rawLocalBodyData = cleaned;

                    resolve(cleaned);
                } catch (err) {
                    reject(new Error(`Failed to parse ${file.name}: ${err.message}`));
                }
            };
            reader.onerror = () => reject(new Error(`File read error for ${file.name}.`));
            reader.readAsArrayBuffer(file);
        });
    }

    /**
     * Identify "Local Body" and "Status" columns, normalise status values.
     */
    validateAndCleanRows(rows, fileName) {
        if (!rows || !rows.length) return [];

        const keys = Object.keys(rows[0]);
        let localBodyKey = null, statusKey = null;

        for (const k of keys) {
            const n = k.trim().toLowerCase();
            if (!localBodyKey && (
                n === 'local body' || n === 'localbody' || n === 'gram panchayat' ||
                n === 'ward' || n === 'janpad panchayat' || n === 'ulb' ||
                n.includes('body') || n.includes('panchayat')
            )) localBodyKey = k;

            if (!statusKey && (
                n === 'status' || n === 'onboarding status' ||
                n === 'current status' || n.includes('status')
            )) statusKey = k;
        }

        if (!localBodyKey || !statusKey)
            throw new Error(`Missing required columns in "${fileName}". Expected "Local Body" and "Status". Found: [${keys.join(', ')}]`);

        const valid = [];
        for (const row of rows) {
            const lb = String(row[localBodyKey] || '').trim();
            const st = String(row[statusKey]    || '').trim();
            if (!lb && !st) continue;

            const stU = st.toUpperCase();
            let normStatus = 'To be Onboarded';
            if (stU === 'ASSIGNED' || stU.includes('COMPLETED') || stU.includes('ASSIGNED'))
                normStatus = 'ASSIGNED';

            valid.push({ localBody: lb || 'Unnamed Body', status: normStatus, rawStatus: st });
        }
        return valid;
    }

    /**
     * Aggregate an array of cleaned rows into per-body stats, sorted by target desc.
     */
    aggregateRows(rows) {
        const map = new Map();
        for (const rec of rows) {
            if (!map.has(rec.localBody))
                map.set(rec.localBody, { localBody: rec.localBody, completed: 0, pending: 0, target: 0, achievementPct: 0 });
            const item = map.get(rec.localBody);
            if (rec.status === 'ASSIGNED') item.completed += 1;
            else                           item.pending   += 1;
        }
        const result = [];
        for (const [, stats] of map) {
            stats.target         = stats.completed + stats.pending;
            stats.achievementPct = stats.target > 0 ? Number(((stats.completed / stats.target) * 100).toFixed(1)) : 0;
            result.push(stats);
        }
        result.sort((a, b) => b.target !== a.target ? b.target - a.target : b.achievementPct - a.achievementPct);
        return result;
    }

    /**
     * Consolidate all three datasets.
     * Returns { gp, ward, localBody, all }
     * - gp        → Gram Panchayat data
     * - ward      → Urban Ward data
     * - localBody → Local Body onboarding data
     * - all       → Combined (gp + ward + localBody)
     */
    consolidateDatasets() {
        const gpRows  = this.rawGPData        || [];
        const wdRows  = this.rawWardData      || [];
        const lbRows  = this.rawLocalBodyData || [];
        const allRows = [...gpRows, ...wdRows, ...lbRows];

        if (!allRows.length)
            throw new Error('All datasets are empty. Please upload at least one valid Excel file.');

        return {
            gp:        this.aggregateRows(gpRows),
            ward:      this.aggregateRows(wdRows),
            localBody: this.aggregateRows(lbRows),
            all:       this.aggregateRows(allRows)
        };
    }

    /**
     * Load official Narmadapuram sample data across all three files.
     */
    loadSampleNarmadapuramData() {
        this.districtName = 'NARMADAPURAM DISTRICT';

        // GP file – Janpad Panchayat bodies
        const gpBreakdown = [
            { localBody: 'JP SEONI',    completed: 95, pending: 1  },
            { localBody: 'JP SOHA',     completed: 0,  pending: 65 },
            { localBody: 'JP BABAI',    completed: 30, pending: 34 },
            { localBody: 'JP BANKHEDI', completed: 0,  pending: 53 },
            { localBody: 'JP PIPARIYA', completed: 0,  pending: 53 },
            { localBody: 'JP KESLA',    completed: 0,  pending: 52 },
            { localBody: 'JP HOSH.',    completed: 0,  pending: 49 },
        ];

        // Ward file – Nagar Panchayat bodies
        const wardBreakdown = [
            { localBody: 'NP ITARSI',   completed: 0,  pending: 34 },
            { localBody: 'NP NARMADA',  completed: 33, pending: 0  },
            { localBody: 'NP PIPARIYA', completed: 0,  pending: 21 },
            { localBody: 'NP SEONI',    completed: 0,  pending: 16 },
            { localBody: 'NP BANKHEDI', completed: 0,  pending: 15 },
        ];

        // Local Body file – Nagar Parishad bodies
        const lbBreakdown = [
            { localBody: 'NPar MAKHAN',          completed: 15, pending: 0 },
            { localBody: 'NPar SOHAGPUR',        completed: 0,  pending: 15 },
            { localBody: 'NPar PACHMADHI CANT.', completed: 0,  pending: 6 },
            { localBody: 'NPar PACHMADHI SADA',  completed: 0,  pending: 1 },
        ];

        const buildRows = (breakdown) =>
            breakdown.flatMap(({ localBody, completed, pending }) => [
                ...Array(completed).fill({ localBody, status: 'ASSIGNED',         rawStatus: 'ASSIGNED'         }),
                ...Array(pending ).fill({ localBody, status: 'To be Onboarded',   rawStatus: 'To be Onboarded'  }),
            ]);

        this.rawGPData        = buildRows(gpBreakdown);
        this.rawWardData      = buildRows(wardBreakdown);
        this.rawLocalBodyData = buildRows(lbBreakdown);

        return this.consolidateDatasets();
    }

    /**
     * Download all three sample Excel files.
     */
    downloadSampleExcelFiles() {
        if (!this.rawGPData && !this.rawWardData && !this.rawLocalBodyData)
            this.loadSampleNarmadapuramData();

        const makeAndDownload = (rows, sheetName, fileName) => {
            const data = (rows || []).map(r => ({ 'Local Body': r.localBody, 'Status': r.status }));
            const ws   = XLSX.utils.json_to_sheet(data);
            const wb   = XLSX.utils.book_new();
            XLSX.utils.book_append_sheet(wb, ws, sheetName);
            XLSX.writeFile(wb, fileName);
        };

        makeAndDownload(this.rawGPData,        'Gram Panchayats', 'NARMADAPURAM_Gram_Panchayat.xlsx');
        setTimeout(() => makeAndDownload(this.rawWardData,      'Wards',       'NARMADAPURAM_Ward.xlsx'),          300);
        setTimeout(() => makeAndDownload(this.rawLocalBodyData, 'Local Body',  'Narmadapuram_localbody.xlsx'),     600);
    }
}

const excelProcessor = new ExcelProcessor();
