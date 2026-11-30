/**
 * Quiet, realistic menu backdrop: a dark room under a single warm lamp, with a
 * few BLIND cards lying on the dark surface at the edges of the light.
 */

const CARDS = [
  { src: "/cards-hd/back.webp", className: "menu-card menu-card--a" },
  { src: "/cards-hd/S/A.webp", className: "menu-card menu-card--b" },
  { src: "/cards-hd/back.webp", className: "menu-card menu-card--c" },
  { src: "/cards-hd/C/K.webp", className: "menu-card menu-card--d" },
];

export function MenuBackdrop() {
  return (
    <div className="menu-backdrop" aria-hidden>
      <div className="menu-backdrop-light" />
      {CARDS.map((card, i) => (
        // eslint-disable-next-line @next/next/no-img-element
        <img key={i} src={card.src} alt="" className={card.className} draggable={false} />
      ))}
      <div className="menu-backdrop-shade" />
      <div className="menu-backdrop-grain" />
    </div>
  );
}
