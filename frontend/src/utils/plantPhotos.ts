export interface CuratedPlantPhoto {
  name: string;
  scientificName: string;
  url: string;
  credit: string;
}

export const CURATED_PLANT_PHOTOS: CuratedPlantPhoto[] = [
  {
    name: "Chamomile",
    scientificName: "Matricaria chamomilla",
    url: "https://images.unsplash.com/photo-1763908161582-50ef781f19ee?auto=format&fit=crop&w=800&q=80",
    credit: "Sixteen Miles Out / Unsplash",
  },
  {
    name: "Sweet Basil",
    scientificName: "Ocimum basilicum",
    url: "https://images.unsplash.com/photo-1630081015294-05e6a3044eeb?auto=format&fit=crop&w=800&q=80",
    credit: "No Revisions / Unsplash",
  },
  {
    name: "Monstera Deliciosa",
    scientificName: "Monstera deliciosa",
    url: "https://images.unsplash.com/photo-1700213040197-d13ed110bfb9?auto=format&fit=crop&w=800&q=80",
    credit: "feey / Unsplash",
  },
  {
    name: "Mint",
    scientificName: "Mentha spicata",
    url: "https://images.unsplash.com/photo-1588908933351-eeb8cd4c4521?auto=format&fit=crop&w=800&q=80",
    credit: "Eleanor Chen / Unsplash",
  },
  {
    name: "Aloe Vera",
    scientificName: "Aloe barbadensis miller",
    url: "https://images.unsplash.com/photo-1613372978247-de50228e8033?auto=format&fit=crop&w=800&q=80",
    credit: "Kamil Kalkan / Unsplash",
  },
];
