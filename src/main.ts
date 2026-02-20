// src/main.ts
import './style.css';
import { QueueProcessor } from './queue/QueueProcessor';
import type { Part } from './types/index';

// --- DOM Elements ---
const fileInput = document.getElementById('file-input') as HTMLInputElement;
const queueCountEl = document.getElementById('queue-count') as HTMLElement;
const progressBarFill = document.getElementById('progress-bar-fill') as HTMLElement;
const statusText = document.getElementById('status-text') as HTMLElement;
const logOutput = document.getElementById('log-output') as HTMLElement;
const resultsPanel = document.getElementById('results-panel') as HTMLElement;
const jsonOutput = document.getElementById('json-output') as HTMLTextAreaElement;
const tableContainer = document.getElementById('table-container') as HTMLElement;

// --- Initialize Queue Processor ---
const processor = new QueueProcessor({
    onProgress: (processedCount, totalCount, currentFileName) => {
        // UI Updates
        const percentage = Math.round((processedCount / totalCount) * 100);
        progressBarFill.style.width = `${percentage}%`;
        statusText.textContent = `Processing file ${processedCount} of ${totalCount}: ${currentFileName}`;
        queueCountEl.textContent = `${totalCount - processedCount} files remaining`;
    },
    onLog: (message, type) => {
        const p = document.createElement('p');
        p.textContent = `[${new Date().toLocaleTimeString()}] ${message}`;
        p.className = `log-${type}`;
        logOutput.appendChild(p);
        logOutput.scrollTop = logOutput.scrollHeight; // Auto-scroll
    },
    onPartsAdded: (newParts) => {
        // Optional: Update a live counter of total parts found so far
        console.log(`Added ${newParts.length} parts.`);
    },
    onComplete: (allParts) => {
        statusText.textContent = "All files processed!";
        queueCountEl.textContent = "Done";
        progressBarFill.style.width = "100%";
        
        displayResults(allParts);
    }
});

// --- Event Listeners ---
fileInput.addEventListener('change', (e) => {
    const target = e.target as HTMLInputElement;
    if (target.files && target.files.length > 0) {
        processor.addFiles(target.files);
        // Clear input so same files can be re-selected if needed (optional)
        target.value = '';
    }
});

// --- Helper Functions ---
function displayResults(parts: Part[]) {
    resultsPanel.classList.remove('hidden');
    jsonOutput.value = JSON.stringify(parts, null, 2);
    
    // Build Table
    if (parts.length === 0) {
        tableContainer.innerHTML = "<p>No parts found.</p>";
        return;
    }

    const table = document.createElement('table');
    table.className = 'parts-table';
    
    // Header
    const thead = document.createElement('thead');
    thead.innerHTML = `
        <tr>
            <th>#</th>
            <th>Image</th>
            <th>Name</th>
            <th>Time</th>
            <th>Materials Usage Details</th>
        </tr>
    `;
    table.appendChild(thead);

    // Body
    const tbody = document.createElement('tbody');
    parts.forEach(part => {
        // Format material details as a nested list or detailed string
        const materialDetails = part.materials.map(m => `
            <div class="material-detail">
                <strong>${m.brand} ${m.type}</strong><br>
                ${m.weight.toFixed(2)}g | ${m.length.toFixed(2)}m | $${m.cost.toFixed(2)}
            </div>
        `).join('');

        const row = document.createElement('tr');
        row.innerHTML = `
            <td>${part.number}</td>
            <td class="part-image-cell"><img src="${part.imageUrl}" alt="${part.name}" class="part-thumbnail"></td>
            <td class="part-name-cell">${part.name}</td>
            <td>${formatTime(part.printingTime)}</td>
            <td>${materialDetails}</td>
        `;
        tbody.appendChild(row);
    });
    table.appendChild(tbody);
    
    tableContainer.innerHTML = '';
    tableContainer.appendChild(table);
}

function formatTime(seconds: number): string {
    const h = Math.floor(seconds / 3600);
    const m = Math.floor((seconds % 3600) / 60);
    return `${h}h ${m}m`;
}
