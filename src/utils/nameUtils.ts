import JSZip from 'jszip';

interface BBoxObject {
    name: string;
}

export async function generatePartName(zip: JSZip, plateIndex: number, defaultName: string): Promise<string> {
    const jsonFilename = `Metadata/plate_${plateIndex}.json`;
    const jsonFile = zip.file(jsonFilename);

    if (!jsonFile) {
        console.warn(`${jsonFilename} not found, using default name.`);
        return defaultName;
    }

    try {
        const content = await jsonFile.async("string");
        const data = JSON.parse(content); 
        const bboxObjects = data.bbox_objects as BBoxObject[];

        if (!bboxObjects || !Array.isArray(bboxObjects)) {
            return defaultName;
        }

        const nameCounts: Record<string, number> = {};

        for (const obj of bboxObjects) {
             const rawName = obj.name || "Unknown Object";
             if (rawName === "wipe_tower") continue;

             nameCounts[rawName] = (nameCounts[rawName] || 0) + 1;
        }

        const parts: string[] = [];
        const sortedNames = Object.keys(nameCounts).sort();

        for (const name of sortedNames) {
            const count = nameCounts[name];
            if (count > 1) {
                parts.push(`${name} x${count}`);
            } else {
                parts.push(name);
            }
        }

        if (parts.length === 0) return defaultName;

        return parts.join(", ");

    } catch (error) {
        console.error(`Failed to parse ${jsonFilename}:`, error);
        return defaultName;
    }
}
