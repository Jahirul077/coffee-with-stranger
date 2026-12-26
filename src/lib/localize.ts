import type { Locale, UserProfile } from "@/types/coffee";

export function localizedName(peer: UserProfile, locale: Locale): string {
  return locale === "bn" && peer.nameBn ? peer.nameBn : peer.name;
}

export function localizedArea(peer: UserProfile, locale: Locale): string {
  return locale === "bn" && peer.areaBn ? peer.areaBn : peer.area;
}

export function localizedBio(peer: UserProfile, locale: Locale): string {
  return locale === "bn" && peer.bioBn ? peer.bioBn : peer.bio;
}

export function localizedHobbies(peer: UserProfile, locale: Locale): string[] {
  return locale === "bn" && peer.hobbiesBn && peer.hobbiesBn.length > 0
    ? peer.hobbiesBn
    : peer.hobbies;
}
