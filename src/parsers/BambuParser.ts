import JSZip from 'jszip';
import type { Part, Material } from '../types/index';
import { extractImage } from '../utils/imageUtils';
import { generatePartName } from '../utils/nameUtils';

export async function parseBambu(zip: JSZip, startPartNumber: number, filename: string): Promise<Part[]> {
    const configFile = zip.file("Metadata/project_settings.config");
    const sliceInfoFile = zip.file("Metadata/slice_info.config");
    if (!configFile || !sliceInfoFile) {
        console.warn("Metadata/project_settings.config or slice_info.config not found.");
        return [];
    }

    // One file can contain multiple plates(parts), each plate(part) can contain multiple materials
    try {
        const projectSettings = JSON.parse(await configFile.async("string"));
        const filament_costs: number[] = projectSettings?.filament_cost || []; 
        const filament_types: string[] = projectSettings?.filament_type || [];
        const filament_vendors: string[] = projectSettings?.filament_vendor || [];

        const sliceInfoXml = new DOMParser().parseFromString(await sliceInfoFile.async("string"), "text/xml");
        const plates = sliceInfoXml.querySelectorAll("plate");
        const parts: Part[] = [];
        for (let i = 0; i < plates.length; i++) {
            const plate = plates[i];

            const number = startPartNumber + i;
            let name = filename;
            if (plates.length > 1) {
                name = `${filename}_${i + 1}`; 
            }
            // Generate Name from Plate JSON (e.g. "Torus x6, wipe_tower")
            name = await generatePartName(zip, i + 1, name);

            const predictionEl = plate.querySelector('metadata[key="prediction"]');
            const printingTime = predictionEl ? parseFloat(predictionEl.getAttribute("value") || "0") : 0;

            const supportEl = plate.querySelector('metadata[key="support"]');
            const supportUsed = supportEl ? supportEl.getAttribute("value") === "true" : false;
            const materials: Material[] = [];
            const filamentEntries = plate.querySelectorAll("filament");
            for (const filament of filamentEntries) {
                const filamentID = parseInt(filament.getAttribute("filament_id") || "1") - 1;
                const type = filament_types[filamentID] || "Unknown";
                const brand = filament_vendors[filamentID] || "Unknown";
                const weight = parseFloat(filament.getAttribute("used_g") || "0");
                const length = parseFloat(filament.getAttribute("used_m") || "0");
                const cost = filament_costs[filamentID] / 1000 * weight; // Convert cost per kg to cost for used weight
                materials.push({ type, brand, weight, length, cost });
            }         

            const imageFile = zip.file(`Metadata/plate_${i+1}.png`);
            
            const imageUrl = await extractImage(imageFile, `Part ${i+1}`);

            parts.push({
                number,
                name,
                printingTime,
                supportUsed,
                materials,
                imageUrl
            });
        }        
        return parts;
    } catch (error) {
        console.error("Failed to parse file", error);
        return [];  
    }
}