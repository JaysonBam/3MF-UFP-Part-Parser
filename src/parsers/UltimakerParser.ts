import JSZip from 'jszip';
import type { Part } from '../types/index';

export async function parseUltimaker(_zip: JSZip, startPartNumber: number): Promise<Part[]> {
    // Simulate processing delay
    await new Promise(resolve => setTimeout(resolve, 2000));

    // Mock extraction
    // const gcode = await zip.file("3D/model.gcode")?.async("string");
    
    // Mock Data
    const parts: Part[] = [
        {
            number: startPartNumber,
            name: "Ultimaker Bracket",
            printingTime: 8640,  // 2.4 hours
            imageUrl: "https://placehold.co/150x150?text=Ultimaker+Part",
            supportUsed: true,
            materials: [
                { type: "Tough PLA", brand: "Ultimaker", weight: 85.0, cost: 4.20, length: 250 }
            ]
        }
    ];

    return parts;
}
