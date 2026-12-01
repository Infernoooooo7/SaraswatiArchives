import {
  BookOpen,
  CookingPot,
  Feather,
  Flame,
  Footprints,
  Landmark,
  Music,
  Palette,
  Sparkles,
  type LucideIcon,
} from "lucide-react";

const ICONS: Record<string, LucideIcon> = {
  folklore: BookOpen,
  song: Music,
  dance: Footprints,
  festival: Sparkles,
  ritual: Flame,
  craft: Palette,
  cuisine: CookingPot,
  tradition: Landmark,
  other: Feather,
};

export function CategoryIcon({
  category,
  className,
}: {
  category: string;
  className?: string;
}) {
  const Icon = ICONS[category] ?? Feather;
  return <Icon aria-hidden="true" className={className} />;
}
