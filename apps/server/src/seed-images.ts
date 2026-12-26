// Simple drawings, so the demo catalog needs no third-party photos.
const drawings = {
  headphones: `<path d="M210 480V400a190 190 0 0 1 380 0v80" fill="none" stroke="#4b5160" stroke-width="34" stroke-linecap="round"/>
    <rect x="160" y="430" width="110" height="180" rx="50" fill="#cfd6e2"/><rect x="530" y="430" width="110" height="180" rx="50" fill="#cfd6e2"/>
    <rect x="235" y="450" width="46" height="140" rx="22" fill="#4b5160"/><rect x="519" y="450" width="46" height="140" rx="22" fill="#4b5160"/>`,
  earbuds: `<rect x="230" y="420" width="340" height="200" rx="90" fill="#fff"/><path d="M230 500h340" stroke="#cfd6e2" stroke-width="8"/>
    <circle cx="400" cy="548" r="9" fill="#12813b"/>
    <g fill="#fff" stroke="#cfd6e2" stroke-width="6"><circle cx="310" cy="240" r="58"/><rect x="290" y="260" width="40" height="120" rx="20"/><circle cx="490" cy="240" r="58"/><rect x="470" y="260" width="40" height="120" rx="20"/></g>`,
  speaker: `<rect x="190" y="270" width="420" height="270" rx="60" fill="#0a7d89"/><circle cx="320" cy="405" r="86" fill="#063f45"/><circle cx="320" cy="405" r="36" fill="#0a7d89"/>
    <circle cx="500" cy="405" r="66" fill="#063f45"/><circle cx="500" cy="405" r="26" fill="#0a7d89"/><path d="M590 300q60-70 20-130" fill="none" stroke="#063f45" stroke-width="14"/>`,
  powerbank: `<rect x="270" y="170" width="260" height="460" rx="40" fill="#2b303b"/><rect x="320" y="230" width="160" height="80" rx="12" fill="#0b5cc2"/>
    <text x="400" y="288" font-family="sans-serif" font-size="48" font-weight="700" text-anchor="middle" fill="#fff">98</text>
    <rect x="320" y="590" width="60" height="18" rx="6" fill="#111318"/><rect x="420" y="590" width="60" height="18" rx="6" fill="#111318"/>`,
  bowl: `<ellipse cx="400" cy="340" rx="230" ry="56" fill="#e3e9f3"/><path d="M170 340c0 150 100 240 230 240s230-90 230-240c0 31-103 56-230 56s-230-25-230-56z" fill="#fff"/>
    <path d="M225 460q35-40 70 0t70 0 70 0 70 0 70 0" fill="none" stroke="#0b5cc2" stroke-width="12"/><rect x="330" y="570" width="140" height="30" rx="10" fill="#e3e9f3"/>`,
  vase: `<path d="M360 200h80v70c0 50 90 80 90 190 0 110-60 170-130 170s-130-60-130-170c0-110 90-140 90-190z" fill="#f3e8d2"/><ellipse cx="400" cy="200" rx="52" ry="14" fill="#8f7a55"/>
    <path d="M310 400l60 40-30 60 70 50M480 390l-40 60 50 50" fill="none" stroke="#c7b48c" stroke-width="5"/><path d="M400 200q-10-60-60-90M400 200q10-50 50-80" fill="none" stroke="#5f7a3c" stroke-width="8"/>
    <circle cx="336" cy="106" r="22" fill="#e58aa0"/><circle cx="454" cy="116" r="22" fill="#e58aa0"/>`,
  teapot: `<path d="M560 380c90-30 100 130-10 130" fill="none" stroke="#7a4a32" stroke-width="30"/><path d="M260 420l-110-80 30-20 110 40z" fill="#7a4a32"/>
    <ellipse cx="410" cy="450" rx="180" ry="140" fill="#8d573c"/><ellipse cx="410" cy="318" rx="90" ry="24" fill="#6a3e29"/><circle cx="410" cy="282" r="22" fill="#6a3e29"/>`,
  coffee: `<path d="M260 210h280l30 410H230z" fill="#5b3a26"/><path d="M260 210h280l4 50H256z" fill="#3f2818"/><rect x="290" y="350" width="220" height="170" rx="16" fill="#f3e8d2"/>
    <g fill="#5b3a26"><ellipse cx="365" cy="435" rx="34" ry="50" transform="rotate(20 365 435)"/><ellipse cx="440" cy="435" rx="34" ry="50" transform="rotate(-20 440 435)"/></g>
    <g stroke="#f3e8d2" stroke-width="6" fill="none"><path d="M380 392q-22 42-30 86M425 392q22 42 30 86"/></g>`,
  phin: `<rect x="340" y="190" width="120" height="30" rx="10" fill="#8b93a3"/><rect x="290" y="220" width="220" height="170" rx="14" fill="#c3cad6"/><rect x="240" y="390" width="320" height="28" rx="14" fill="#8b93a3"/>
    <path d="M290 430h220l-24 190H314z" fill="#fff" fill-opacity=".7"/><path d="M301 520h198l-13 100H314z" fill="#4a2d1b"/>`,
  tea: `<rect x="270" y="250" width="260" height="370" rx="24" fill="#2f6b4f"/><rect x="255" y="220" width="290" height="70" rx="18" fill="#245540"/>
    <g fill="#f2b8c6"><ellipse cx="400" cy="450" rx="30" ry="70"/><ellipse cx="400" cy="450" rx="30" ry="70" transform="rotate(35 400 510)"/><ellipse cx="400" cy="450" rx="30" ry="70" transform="rotate(-35 400 510)"/></g>
    <circle cx="400" cy="512" r="18" fill="#ffc234"/>`,
};

export type Drawing = keyof typeof drawings;

const backgrounds = ['#e6effb', '#fdf1dc'];

export function drawProduct(drawing: Drawing, tint: number): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" width="800" height="800" viewBox="0 0 800 800">
    <rect width="800" height="800" fill="${backgrounds[tint % backgrounds.length]}"/>
    <ellipse cx="400" cy="640" rx="230" ry="26" fill="#111318" fill-opacity=".08"/>${drawings[drawing]}</svg>`;
}
