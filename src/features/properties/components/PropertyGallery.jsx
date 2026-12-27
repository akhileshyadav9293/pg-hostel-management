import { useState } from 'react';

import { Card } from '@/components/ui/Card';
import { cn } from '@/utils/cn';

export function PropertyGallery({ property }) {
  const images = [property.coverImage || '/property-images/indore-pg.svg', ...(property.galleryImages ?? [])]
    .filter(Boolean);
  const [active, setActive] = useState(0);
  const activeImage = images[active] ?? images[0];

  return (
    <Card className="overflow-hidden">
      <div className="grid gap-2 lg:grid-cols-[1fr_180px]">
        <img
          alt={`${property.name} ${active + 1}`}
          className="h-64 w-full object-cover sm:h-80 lg:h-[390px]"
          src={activeImage}
        />
        <div className="grid grid-cols-3 gap-2 p-2 pt-0 lg:grid-cols-1 lg:p-2 lg:pl-0">
          {images.slice(0, 6).map((image, index) => (
            <button
              aria-label={`Show property image ${index + 1}`}
              className={cn(
                'min-h-20 overflow-hidden rounded-lg border-2',
                active === index ? 'border-primary' : 'border-transparent opacity-70 hover:opacity-100',
              )}
              key={`${image}-${index}`}
              onClick={() => setActive(index)}
              type="button"
            >
              <img alt="" className="size-full object-cover" src={image} />
            </button>
          ))}
        </div>
      </div>
    </Card>
  );
}
