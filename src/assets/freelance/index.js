/**
 * Student Entrepreneur images.
 *
 * Card / banner / hero / logo pictures are now static Unsplash photos.
 * The original drawn SVGs are kept ONLY as an automatic fallback: if a photo
 * can't load (offline, blocked network) the <img> swaps to its SVG, so the
 * page never shows a broken image. Use `onImgError` on any <img> that uses
 * these exports.
 *
 * To change a picture, replace the photo id in the URL below.
 */
import hero from "./hero.svg";
import tile from "./tile.svg";
import logoShine from "./logo-shine.svg";
import logoDeepam from "./logo-deepam.svg";
import logoBloom from "./logo-bloom.svg";
import logoPixel from "./logo-pixel.svg";
import logoSpice from "./logo-spice.svg";
import logoNova from "./logo-nova.svg";
import thumbDesign from "./thumb-design.svg";
import thumbWeb from "./thumb-web.svg";
import thumbVideo from "./thumb-video.svg";
import thumbWriting from "./thumb-writing.svg";
import thumbMarketing from "./thumb-marketing.svg";
import thumbOther from "./thumb-other.svg";

const unsplash = (id, w, h) =>
  `https://images.unsplash.com/${id}?w=${w}&h=${h}&q=80&auto=format&fit=crop`;

/* ------------------------------------------------------------------ */
/* Photos                                                              */
/* ------------------------------------------------------------------ */

// Wide card / banner pictures (600x300 is plenty for a 150-190px tall banner)
const thumb = (id) => unsplash(id, 900, 450);
// Small square logo pictures
const logo = (id) => unsplash(id, 160, 160);

// Home page tile is NOT part of this feature, so it keeps its own artwork.
export const freelanceTile = tile;

export const freelanceHero = unsplash("photo-1522202176988-66273c2fd55f", 900, 700);

export const companyLogos = {
  shine: logo("photo-1515562141207-7a88fb7ce338"),
  deepam: logo("photo-1513885535751-8b9238bd345a"),
  bloom: logo("photo-1509440159596-0249088772ff"),
  pixel: logo("photo-1561070791-2526d30994b8"),
  spice: logo("photo-1596040033229-a9821ebd058d"),
  nova: logo("photo-1522071820081-009f0129c71c"),
};

export const categoryThumbs = {
  design: thumb("photo-1561070791-2526d30994b8"),
  web: thumb("photo-1498050108023-c5249f4df085"),
  video: thumb("photo-1536240478700-b869070f9279"),
  writing: thumb("photo-1455390582262-044cdead277a"),
  marketing: thumb("photo-1460925895917-afdab827c52f"),
  other: thumb("photo-1522202176988-66273c2fd55f"),
};

/* ------------------------------------------------------------------ */
/* Fallbacks (the original drawn SVGs)                                 */
/* ------------------------------------------------------------------ */

const heroFallback = hero;

const logoFallbacks = {
  shine: logoShine,
  deepam: logoDeepam,
  bloom: logoBloom,
  pixel: logoPixel,
  spice: logoSpice,
  nova: logoNova,
};

const thumbFallbacks = {
  design: thumbDesign,
  web: thumbWeb,
  video: thumbVideo,
  writing: thumbWriting,
  marketing: thumbMarketing,
  other: thumbOther,
};

// every photo URL -> the SVG to show if that photo fails to load
const fallbackBySrc = new Map([
  [freelanceHero, heroFallback],
  ...Object.entries(companyLogos).map(([k, src]) => [src, logoFallbacks[k]]),
  ...Object.entries(categoryThumbs).map(([k, src]) => [src, thumbFallbacks[k]]),
]);

/** <img onError={onImgError}>  swaps a failed Unsplash photo for its drawn fallback (once). */
export const onImgError = (e) => {
  const img = e.currentTarget;
  const fallback = fallbackBySrc.get(img.dataset.src || img.getAttribute("src"));
  if (fallback && img.dataset.fellBack !== "1") {
    img.dataset.fellBack = "1";
    img.src = fallback;
  }
};

// Users who post a work without their own logo get one of these, picked from their name.
export const logoKeys = Object.keys(companyLogos);
