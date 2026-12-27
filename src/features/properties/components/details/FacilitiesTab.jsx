import {
  AirVent,
  Armchair,
  Bed,
  Camera,
  CarFront,
  ChefHat,
  CircleCheck,
  Dumbbell,
  HousePlug,
  Refrigerator,
  Shield,
  ShowerHead,
  Sparkles,
  WashingMachine,
  Wifi,
  Zap,
} from 'lucide-react';

import { EmptyState } from '@/components/common/EmptyState';
import { Card } from '@/components/ui/Card';

const AMENITY_ICONS = {
  'Wi-Fi': Wifi,
  CCTV: Camera,
  Parking: CarFront,
  Laundry: WashingMachine,
  'Food / Mess': ChefHat,
  AC: AirVent,
  'Power Backup': Zap,
  Housekeeping: Sparkles,
  'Water Supply': ShowerHead,
  'Common Area': Armchair,
  'Security Guard': Shield,
  Lift: HousePlug,
  Gym: Dumbbell,
  Refrigerator,
};

export function FacilitiesTab({ property }) {
  const amenities = property.amenities ?? [];
  if (!amenities.length) {
    return <Card><EmptyState description="No facilities were configured for this property." title="No amenities" /></Card>;
  }

  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
      {amenities.map((amenity) => {
        const Icon = AMENITY_ICONS[amenity] ?? Bed;
        return (
          <Card className="flex items-center gap-4 p-5" key={amenity}>
            <span className="rounded-xl bg-primary/10 p-3 text-primary"><Icon className="size-5" /></span>
            <div className="min-w-0 flex-1">
              <p className="font-medium">{amenity}</p>
              <p className="text-xs text-muted-foreground">Available on site</p>
            </div>
            <CircleCheck className="size-4 text-emerald-500" />
          </Card>
        );
      })}
    </div>
  );
}
