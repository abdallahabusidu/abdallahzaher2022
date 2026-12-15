import s from "../../styles/Vice.module.css";

// Painted key art of Abdallah, generated from his own photos
export const POSTCARDS = [
  {
    src: "/art/key-talk.webp",
    alt: "Painting of Abdallah laughing and explaining an idea over coffee at a beach cafe",
    title: "Straight talk",
    text: "No jargon. You hear what's built, why, and when.",
    tilt: -3,
  },
  {
    src: "/art/key-mask.webp",
    alt: "Painting of Abdallah pulling off a pink ski mask, carrying a bag of glowing USB drives",
    title: "The heist",
    text: "Getting your data out of legacy systems, clean.",
    tilt: 2,
  },
  {
    src: "/art/key-drive.webp",
    alt: "Painting of Abdallah driving a white convertible along a coastal road at sunset",
    title: "Always moving",
    text: "From brief to shipped build without losing speed.",
    tilt: -2,
  },
  {
    src: "/art/key-chase.webp",
    alt: "Painting of Abdallah running from a swarm of bug-shaped drones with his laptop",
    title: "Bug hunt",
    text: "They run. He codes faster.",
    tilt: 3,
  },
  {
    src: "/art/key-shisha.webp",
    alt: "Painting of Abdallah at a shisha lounge blowing smoke shaped like code brackets",
    title: "Off the clock",
    text: "Best ideas show up between two brackets.",
    tilt: -4,
  },
  {
    src: "/art/key-wink.webp",
    alt: "Painting of Abdallah winking on a flamingo pool float aboard a yacht",
    title: "Weekend mode",
    text: "Ships on Friday, still answers on Saturday.",
    tilt: 2,
  },
  {
    src: "/art/key-phone.webp",
    alt: "Painting of Abdallah on the phone, leaning on a palm tree at dusk",
    title: "Always reachable",
    text: "Clients talk to the engineer who builds the thing.",
    tilt: -2,
  },
  {
    src: "/art/key-boat.webp",
    alt: "Painting of Abdallah smiling at the wheel of a speedboat past Dubai Marina at night",
    title: "Full throttle",
    text: "Web, mobile and AI, end to end.",
    tilt: 3,
  },
  {
    src: "/art/key-code.webp",
    alt: "Painting of Abdallah coding on a laptop on a rooftop at night",
    title: "After dark",
    text: "Deep work while the city lights up.",
    tilt: -3,
  },
];

// Comic-cover collage: the heist in the middle, eight scenes around it,
// cut with slanted black gutters. [grid area, clip corners in %]
const PANELS: [string, number, number, number, number][] = [
  ["a", 0, 6, 4, 0],
  ["c", 5, 0, 0, 7],
  ["d", 0, 0, 6, 5],
  ["e", 6, 4, 0, 0],
  ["f", 0, 5, 0, 4],
  ["g", 4, 0, 5, 0],
  ["h", 0, 4, 0, 6],
  ["i", 5, 0, 3, 0],
];

export default function Collage() {
  const [hero, ...scenes] = [
    POSTCARDS[1],
    ...POSTCARDS.filter((_, i) => i !== 1),
  ];
  const panels = [
    { ...hero, area: "b", clip: [3, 0, 2, 4] },
    ...scenes.map((p, i) => ({
      ...p,
      area: PANELS[i][0],
      clip: PANELS[i].slice(1) as number[],
    })),
  ];
  return (
    <div className={s.collage}>
      {panels.map((p, i) => (
        <figure
          key={p.src}
          className={s.panel}
          style={{
            gridArea: p.area,
            clipPath: `polygon(${p.clip[0]}% 0, 100% ${p.clip[1]}%, ${100 - p.clip[2]}% 100%, 0 ${100 - p.clip[3]}%)`,
          }}
        >
          <img
            src={p.src}
            srcSet={`${p.src.replace(".webp", "-s.webp")} 360w, ${p.src.replace(".webp", "-m.webp")} 640w, ${p.src} 1200w`}
            sizes="(max-width: 768px) 40vw, 30vw"
            alt={p.alt}
            // the loading screen shows these first: load now, the lead panel first
            fetchPriority={i === 0 ? "high" : "auto"}
            decoding="async"
          />
          <figcaption>{p.title}</figcaption>
        </figure>
      ))}
    </div>
  );
}
