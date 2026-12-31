/** How a scene stages its artwork against the giant year. */
export type StoryLayout = "on" | "between" | "behind" | "side" | "sideFlip" | "apart" | "wide";

export interface StoryScene {
  id: string;
  /** Short label used on the road at the bottom of the page. */
  year: string;
  /** The year split in two, so artwork can stand in the middle of it. */
  halves: [string, string];
  heading: string;
  text: string;
  image: string;
  width: number;
  height: number;
  alt: string;
  layout: StoryLayout;
}

export interface StoryChapter {
  id: string;
  /** The sentence that carries the reader into the chapter. The first chapter uses the page title. */
  line?: string;
  tone: "cream" | "lavender" | "peach";
  scenes: StoryScene[];
}

const art = (name: string) => `/assets/legacy/story/legacy-${name}.webp`;

export const STORY_CART = art("baraf-gola");

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: "cart",
    tone: "cream",
    scenes: [
      {
        id: "y1980",
        year: "1980",
        halves: ["19", "80"],
        heading: "It began with a cart.",
        text: "Surat, 1980. A small baraf gola cart, a big dream and a love for ice. Scroll down and roll along with it.",
        image: STORY_CART,
        width: 1600,
        height: 1486,
        alt: "Baraf gola cart with syrup bottles lined up under a scalloped awning",
        layout: "on",
      },
      {
        id: "y1985",
        year: "1985",
        halves: ["19", "85"],
        heading: "Ice, meet glass",
        text: "Sharbat became the next chapter, and filled every moment with freshness.",
        image: art("sharbat"),
        width: 1263,
        height: 1600,
        alt: "Tall glass of iced sharbat with an orange slice and a straw",
        layout: "between",
      },
    ],
  },
  {
    id: "maker",
    line: "Then we started making ice cream ourselves.",
    tone: "lavender",
    scenes: [
      {
        id: "y1990",
        year: "1990",
        halves: ["19", "90"],
        heading: "From one cart to a whole factory",
        text: "This is the year our journey into ice cream manufacturing began.",
        image: art("manufacturing"),
        width: 1600,
        height: 1345,
        alt: "Ice cream factory with tall tanks, pipes and chimneys",
        layout: "behind",
      },
      {
        id: "y1995",
        year: "1995",
        halves: ["19", "95"],
        heading: "The thick shake joins in",
        text: "One tall glass, one straw, and a lot more hearts won.",
        image: art("thick-shake"),
        width: 762,
        height: 1600,
        alt: "Thick shake in a tall footed glass, topped with whipped cream",
        layout: "between",
      },
      {
        id: "y2000",
        year: "2000",
        halves: ["20", "00"],
        heading: "Our sharbat gets its own name: Sabras",
        text: "The drink from 1985 grew up, moved into bottles and became a brand of its own.",
        image: art("sabras"),
        width: 1170,
        height: 1600,
        alt: "Two 51 Sabras sharbat bottles, Kaccha Keri and Rose Khous",
        layout: "side",
      },
    ],
  },
  {
    id: "name",
    line: "The ice cream needed a name too.",
    tone: "peach",
    scenes: [
      {
        id: "y2005",
        year: "2005",
        halves: ["20", "05"],
        heading: "51 Rainbow, right there on the tub",
        text: "The Rainbow ice cream brand began its journey.",
        image: art("ice-cream-brand"),
        width: 1162,
        height: 1600,
        alt: "51 Rainbow Ice Cream tub piled high with scoops and a spoon",
        layout: "between",
      },
      {
        id: "y2010",
        year: "2010",
        halves: ["20", "10"],
        heading: "The cart gets a front door",
        text: "Our stores started spreading across Surat, one neighbourhood after another.",
        image: art("surat-store"),
        width: 1600,
        height: 1398,
        alt: "51 Rainbow Ice Cream storefront with an orange awning and potted plants",
        layout: "on",
      },
    ],
  },
  {
    id: "road",
    line: "Word got around. So did we.",
    tone: "cream",
    scenes: [
      {
        id: "y2015",
        year: "2015",
        halves: ["20", "15"],
        heading: "It started with a handshake",
        text: "The franchise model opened a new chapter, and new partners joined the story.",
        image: art("franchise"),
        width: 1600,
        height: 966,
        alt: "Two hands meeting in a firm handshake",
        layout: "apart",
      },
      {
        id: "y2016",
        year: "2016",
        halves: ["20", "16"],
        heading: "Ice cream goes live",
        text: "Live ice cream brought a whole new experience to life.",
        image: art("live-ice-cream"),
        width: 1181,
        height: 1600,
        alt: "51 Rainbow tub mid-splash, with scoops, a straw and flying drops",
        layout: "sideFlip",
      },
      {
        id: "y2017",
        year: "2017–19",
        halves: ["2017", "–2019"],
        heading: "Three years, three new countries",
        text: "Our flavours crossed the sea to the USA, KSA and UAE.",
        image: art("global-expansion"),
        width: 1600,
        height: 794,
        alt: "Landmarks labelled 2017 USA, 2018 KSA and 2019 UAE, with a plane crossing a world map",
        layout: "wide",
      },
      {
        id: "y2020",
        year: "2020",
        halves: ["20", "20"],
        heading: "70+ franchises across India",
        text: "Back home, the family kept growing, state after state.",
        image: art("india-franchises"),
        width: 1359,
        height: 1600,
        alt: "Map of India with its states in orange, peach, lavender and cream",
        layout: "side",
      },
    ],
  },
  {
    id: "table",
    line: "And there was always room for one more flavour.",
    tone: "lavender",
    scenes: [
      {
        id: "y2021",
        year: "2021",
        halves: ["20", "21"],
        heading: "Fresh, by the swirl",
        text: "Fresh ice cream joined our growing family.",
        image: art("fresh-ice-cream"),
        width: 1091,
        height: 1600,
        alt: "51 Fresh Ice Cream cup with a tall lavender and orange swirl",
        layout: "between",
      },
      {
        id: "y2024",
        year: "2024",
        halves: ["20", "24"],
        heading: "Now there is cake",
        text: "Ice cream cake arrived and brought more happiness to the table.",
        image: art("ice-cream-cake"),
        width: 1600,
        height: 1466,
        alt: "Ice cream cake with chocolate drips, whipped cream and a cherry",
        layout: "on",
      },
      {
        id: "y2026",
        year: "2026",
        halves: ["20", "26"],
        heading: "90+ franchises, and everyone is here",
        text: "More flavours. More smiles. More stories.",
        image: art("2026-store"),
        width: 1600,
        height: 841,
        alt: "Families with balloons walking up to a 51 Rainbow Ice Cream store",
        layout: "wide",
      },
    ],
  },
];
