import {
  Flame,
  Shield,
  Sparkles,
  Brain,
  Zap,
  Dumbbell,
} from 'lucide-react';

interface AvatarGlyphProps {
  avatarId: string;
  className?: string;
}

export function AvatarGlyph({ avatarId, className = 'w-5 h-5' }: AvatarGlyphProps) {
  switch (avatarId) {
    case 'avatar_necromancer':
    case 'avatar_monarch_aura':
      return <Sparkles className={className} />;
    case 'avatar_mage':
    case 'avatar_valkyrie':
      return <Brain className={className} />;
    case 'avatar_assassin':
    case 'avatar_cyber_samurai':
      return <Zap className={className} />;
    case 'avatar_knight':
      return <Dumbbell className={className} />;
    case 'avatar_shadow_monarch':
      return <Shield className={className} />;
    default:
      return <Flame className={className} />;
  }
}
