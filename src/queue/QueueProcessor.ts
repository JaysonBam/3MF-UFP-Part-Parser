import JSZip from 'jszip';
import type { Part } from '../types/index';
// Mock imports - in real app would use dynamic imports or dependency injection
import { parseBambu } from '../parsers/BambuParser.ts';
import { parseUltimaker } from '../parsers/UltimakerParser.ts';

export interface QueueCallbacks {
    onProgress: (processedCount: number, totalCount: number, currentFileName: string) => void;
    onLog: (message: string, type: 'info' | 'error' | 'success') => void;
    onPartsAdded: (newParts: Part[]) => void;
    onComplete: (allParts: Part[]) => void;
}

export class QueueProcessor {
    private queue: File[] = [];
    private isProcessing: boolean = false;
    private allParts: Part[] = [];
    private globalPartCounter: number = 0;
    
    // Progress tracking
    private totalFilesAdded: number = 0;
    private processedCount: number = 0;

    private callbacks: QueueCallbacks;

    constructor(callbacks: QueueCallbacks) {
        this.callbacks = callbacks;
    }

    public addFiles(fileList: FileList | null) {
        if (!fileList || fileList.length === 0) return;
        
        const files = Array.from(fileList);
        
        this.queue.push(...files);
        this.totalFilesAdded += files.length;
        
        this.callbacks.onLog(`Added ${files.length} files to queue. Total pending: ${this.queue.length}`, 'info');
        
        this.processQueue();
    }

    private async processQueue() {
        if (this.isProcessing) return;

        if (this.queue.length === 0) {
            this.callbacks.onLog('Queue empty. All files processed.', 'success');
            // Reset counts for next batch? Or keep cumulative?
            // "When the queue is completely empty, render the final allParts data"
            this.callbacks.onComplete(this.allParts);
            return;
        }

        this.isProcessing = true;
        
        // Peek at first item
        const currentFile = this.queue[0];
        if (!currentFile) {
             this.isProcessing = false;
             return;
        }

        // Processing index = current + 1
        // Wait, I should not increment `processedCount` until done?
        // Let's show "Processing file X of Y" where X = processed + 1
        this.callbacks.onProgress(this.processedCount + 1, this.totalFilesAdded, currentFile.name);
        
        try {
            // Validation: "Check the file extension..."
            const isBambu = currentFile.name.endsWith('.gcode.3mf');
            const isUltimaker = currentFile.name.endsWith('.ufp');

            if (!isBambu && !isUltimaker) {
                // "If invalid... discard it, and immediately move on"
                // Throwing here is caught by catch block and logged as error.
                throw new Error("Invalid file extension. Only .gcode.3mf and .ufp supported.");
            }

            this.callbacks.onLog(`Valid extension. Extracting ${currentFile.name}...`, 'info');
            
            // Extraction
            let zip: JSZip;
            try {
                // JSZip.loadAsync reads the file data
                zip = await JSZip.loadAsync(currentFile);
            } catch (e) {
                // throw new Error("Failed to unzip file. It might be corrupted.");
                 throw e;
            }

            // Routing
            let newParts: Part[] = [];
            
            // We pass the start index for part numbering
            // The parser returns parts starting at this index
            const startIndex = this.globalPartCounter + 1; 

            // Extract bare filename (remove extension)
            const bareFilename = currentFile.name.replace(/(\.gcode\.3mf|\.ufp)$/i, '');

            if (isBambu) {
                this.callbacks.onLog(`Routing to Bambu Parser...`, 'info');
                newParts = await parseBambu(zip, startIndex, bareFilename);
            } else if (isUltimaker) {
                this.callbacks.onLog(`Routing to Ultimaker Parser...`, 'info');
                newParts = await parseUltimaker(zip, startIndex);
            }

            // Aggregation
            if (newParts.length > 0) {
                this.allParts.push(...newParts);
                this.globalPartCounter += newParts.length;
                this.callbacks.onPartsAdded(newParts);
                this.callbacks.onLog(`Success: Found ${newParts.length} parts in ${currentFile.name}`, 'success');
            } else {
                this.callbacks.onLog(`Warning: No parts found in ${currentFile.name}`, 'info');
            }

        } catch (error) {
            const msg = error instanceof Error ? error.message : String(error);
            this.callbacks.onLog(`Error processing ${currentFile.name}: ${msg}`, 'error');
        } finally {
            // Processing complete (success or failure)
            this.processedCount++;
            this.queue.shift(); // Remove from queue
            this.isProcessing = false;
            
            // Continue to next file
            this.processQueue();
        }
    }
}
