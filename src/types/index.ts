export interface Material {
  type: string;
  brand: string;
  weight: number;
  cost: number;
}

export interface Part {
  number: number;
  name: string;
  printingTime: number; // in seconds
  imageUrl: string; 
  materials: Material[];
}
