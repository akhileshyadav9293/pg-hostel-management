import { ImagePlus, Trash2, UploadCloud } from 'lucide-react';
import { useState } from 'react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';

import { IMAGE_ACCEPT_TYPES, MAX_IMAGE_SIZE } from '../data/propertyConstants';
import { readFileAsDataUrl } from '../services/propertyService';

function ImageTile({ source, alt, onRemove }) {
  return (
    <div className="group relative aspect-[4/3] overflow-hidden rounded-lg border border-border bg-muted">
      <img alt={alt} className="size-full object-cover" src={source} />
      <Button
        aria-label={`Remove ${alt}`}
        className="absolute right-2 top-2 size-8 bg-background/90"
        onClick={onRemove}
        size="icon"
        type="button"
        variant="secondary"
      >
        <Trash2 />
      </Button>
    </div>
  );
}

function validateImage(file) {
  if (!IMAGE_ACCEPT_TYPES.includes(file.type)) {
    return 'Choose a JPG, PNG or WebP image.';
  }
  if (file.size > MAX_IMAGE_SIZE) {
    return 'Each image must be 512 KB or smaller for local browser storage.';
  }
  return '';
}

export function PropertyImagePicker({ coverImage, galleryImages, onCoverChange, onGalleryChange }) {
  const [error, setError] = useState('');

  const choose = async (event, multiple) => {
    const files = [...event.target.files];
    event.target.value = '';
    const errors = files.map(validateImage).filter(Boolean);
    if (errors.length) {
      setError(errors[0]);
      return toast.error(errors[0]);
    }
    if (multiple && galleryImages.length + files.length > 6) {
      const message = 'Add no more than 6 gallery images.';
      setError(message);
      return toast.error(message);
    }
    setError('');
    try {
      const dataUrls = await Promise.all(files.map(readFileAsDataUrl));
      if (multiple) onGalleryChange([...galleryImages, ...dataUrls]);
      else onCoverChange(dataUrls[0]);
    } catch (uploadError) {
      setError(uploadError.message);
      toast.error(uploadError.message);
    }
  };

  return (
    <div className="sm:col-span-2">
      <div className="grid gap-6 lg:grid-cols-[minmax(220px,0.8fr)_1.2fr]">
        <div>
          <p className="text-sm font-medium">Cover image</p>
          <p className="mt-0.5 text-xs text-muted-foreground">JPG, PNG or WebP. Maximum 512 KB.</p>
          <div className="mt-3">
            {coverImage ? (
              <ImageTile alt="cover image" onRemove={() => onCoverChange('')} source={coverImage} />
            ) : (
              <label className="flex aspect-[4/3] cursor-pointer flex-col items-center justify-center rounded-lg border border-dashed border-border bg-muted/30 text-center hover:bg-muted/50">
                <ImagePlus className="size-7 text-muted-foreground" />
                <span className="mt-2 text-sm font-medium">Choose cover image</span>
                <span className="mt-1 text-xs text-muted-foreground">Browser preview only</span>
                <input
                  accept={IMAGE_ACCEPT_TYPES.join(',')}
                  className="sr-only"
                  onChange={(event) => choose(event, false)}
                  type="file"
                />
              </label>
            )}
          </div>
        </div>

        <div>
          <p className="text-sm font-medium">Gallery images</p>
          <p className="mt-0.5 text-xs text-muted-foreground">Add up to 6 supporting photos.</p>
          <label className="mt-3 flex h-20 cursor-pointer items-center justify-center gap-3 rounded-lg border border-dashed border-border bg-muted/30 px-4 hover:bg-muted/50">
            <UploadCloud className="size-6 text-primary" />
            <span>
              <span className="block text-sm font-medium">Upload gallery images</span>
              <span className="text-xs text-muted-foreground">{galleryImages.length}/6 added</span>
            </span>
            <input
              accept={IMAGE_ACCEPT_TYPES.join(',')}
              className="sr-only"
              multiple
              onChange={(event) => choose(event, true)}
              type="file"
            />
          </label>
          {galleryImages.length ? (
            <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {galleryImages.map((image, index) => (
                <ImageTile
                  alt={`gallery image ${index + 1}`}
                  key={`${image.slice(-30)}-${index}`}
                  onRemove={() => onGalleryChange(galleryImages.filter((_, itemIndex) => itemIndex !== index))}
                  source={image}
                />
              ))}
            </div>
          ) : null}
        </div>
      </div>
      {error ? <p className="mt-3 text-xs text-destructive" role="alert">{error}</p> : null}
    </div>
  );
}
