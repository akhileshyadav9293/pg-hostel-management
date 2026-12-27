import { ImagePlus, Trash2 } from 'lucide-react';
import { toast } from 'sonner';

import { Button } from '@/components/ui/Button';

import { readFile } from '../services/residentService';
import { ResidentAvatar } from './ResidentAvatar';

export function ResidentPhotoPicker({ resident, photo, onChange }) {
  const choose = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) return toast.error('Choose a JPG, PNG or WebP image.');
    if (file.size > 512 * 1024) return toast.error('Profile photo must be 512 KB or smaller.');
    try {
      onChange(await readFile(file));
    } catch (error) {
      toast.error(error.message);
    }
  };
  return (
    <div className="flex items-center gap-5">
      <ResidentAvatar resident={{ ...resident, profilePhoto: photo }} size="lg" />
      <div className="flex flex-wrap gap-2">
        <Button asChild size="sm" variant="secondary">
          <label><ImagePlus /> Choose photo<input accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={choose} type="file" /></label>
        </Button>
        {photo ? <Button onClick={() => onChange('')} size="sm" variant="ghost"><Trash2 /> Remove</Button> : null}
        <p className="w-full text-xs text-muted-foreground">Browser preview only · maximum 512 KB</p>
      </div>
    </div>
  );
}
