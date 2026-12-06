import React from 'react';
import {
  LuHospital, LuSprout, LuTruck, LuGraduationCap, LuHandCoins, LuChefHat, LuUsers, LuHouse,
  LuFactory, LuHotel, LuZap, LuScale, LuRecycle, LuShieldCheck, LuTicket, LuPill, LuDumbbell,
  LuHardHat, LuScissors, LuWheat, LuBookOpen, LuShoppingCart, LuFootprints, LuSmartphone, LuShoppingBag,
} from 'react-icons/lu';

// Lucide icons (ISC licence) via react-icons (MIT). See documentation/IMAGE_SOURCES.md.
const MAP: Record<string, React.ComponentType<{ size?: number | string; className?: string }>> = {
  hospital: LuHospital, sprout: LuSprout, truck: LuTruck, graduation: LuGraduationCap, coins: LuHandCoins,
  chef: LuChefHat, users: LuUsers, house: LuHouse, factory: LuFactory, hotel: LuHotel, zap: LuZap,
  scale: LuScale, recycle: LuRecycle, shield: LuShieldCheck, ticket: LuTicket, pill: LuPill,
  dumbbell: LuDumbbell, hardhat: LuHardHat, scissors: LuScissors, wheat: LuWheat, book: LuBookOpen,
  cart: LuShoppingCart, shoe: LuFootprints, phone: LuSmartphone, bag: LuShoppingBag,
};

export const ICON_NAMES = () => Object.keys(MAP);

export const SystemIcon = ({ name, size = 22, className }: { name: string; size?: number; className?: string }) => {
  const C = MAP[name] ?? LuBookOpen;
  return <C size={size} className={className} aria-hidden="true" />;
};
