import { VERTICAL_MILESTONES_DATA } from "./legacy-vertical-data";

export interface NotebookMilestone {
  id: string;
  year: string;
  heading: string;
  description: string;
  image: string;
  alt: string;
}

/** The purple, orange and cream illustrations, which carry the same file names as the older set. */
const artwork = (src: string) => src.replace("/assets/legacy/", "/assets/legacy/story/");

/** Descriptions of those illustrations, in milestone order. */
const ALTS = [
  "Baraf gola cart with syrup bottles under a scalloped awning",
  "Tall glass of iced sharbat with an orange slice and a straw",
  "Ice cream factory with tall tanks, pipes and chimneys",
  "Thick shake in a tall footed glass, topped with whipped cream",
  "Two 51 Sabras sharbat bottles, Kaccha Keri and Rose Khous",
  "51 Rainbow Ice Cream tub piled high with scoops",
  "51 Rainbow Ice Cream storefront with an orange awning",
  "Two hands meeting in a firm handshake",
  "51 Rainbow tub mid-splash, with scoops and a straw",
  "Landmarks labelled 2017 USA, 2018 KSA and 2019 UAE beside a world map",
  "Map of India with its states in orange, peach, lavender and cream",
  "51 Fresh Ice Cream cup with a tall swirl",
  "Ice cream cake with chocolate drips, whipped cream and a cherry",
  "Families with balloons walking up to a 51 Rainbow Ice Cream store",
];

/** "STORES IN SURAT" becomes "Stores in Surat". The words themselves stay the same. */
function sentenceCase(heading: string) {
  const lower = heading.toLowerCase();
  return (lower.charAt(0).toUpperCase() + lower.slice(1)).replace(
    /\b(rainbow|sabras|surat|india)\b/g,
    (name) => name.charAt(0).toUpperCase() + name.slice(1),
  );
}

export const NOTEBOOK_MILESTONES: NotebookMilestone[] = VERTICAL_MILESTONES_DATA.map((milestone, index) => ({
  id: milestone.id,
  year: milestone.year,
  heading: sentenceCase(milestone.heading),
  description: milestone.description,
  image: artwork(milestone.imageSrc),
  alt: ALTS[index],
}));
