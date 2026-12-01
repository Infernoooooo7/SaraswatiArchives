"use client";

import { useState } from "react";
import Image from "next/image";
import Lightbox from "yet-another-react-lightbox";
import Captions from "yet-another-react-lightbox/plugins/captions";
import Zoom from "yet-another-react-lightbox/plugins/zoom";
import "yet-another-react-lightbox/styles.css";
import "yet-another-react-lightbox/plugins/captions.css";

export function Gallery({
  images,
}: {
  images: Array<{ url: string; caption: string | null }>;
}) {
  const [index, setIndex] = useState(-1);
  if (images.length === 0) return null;

  return (
    <>
      <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3">
        {images.map((img, i) => (
          <li key={img.url}>
            <button
              type="button"
              onClick={() => setIndex(i)}
              className="group relative block aspect-square w-full overflow-hidden rounded-lg outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
              aria-label={img.caption ? `Open photo: ${img.caption}` : `Open photo ${i + 1}`}
            >
              <Image
                src={img.url}
                alt={img.caption ?? ""}
                fill
                sizes="(min-width: 640px) 240px, 50vw"
                className="object-cover transition-transform duration-300 group-hover:scale-[1.03]"
              />
            </button>
          </li>
        ))}
      </ul>
      <Lightbox
        open={index >= 0}
        index={index}
        close={() => setIndex(-1)}
        slides={images.map((img) => ({ src: img.url, description: img.caption ?? undefined }))}
        plugins={[Captions, Zoom]}
      />
    </>
  );
}
