"use client";

import { useRef, useState } from "react";
import {
  Camera,
  Check,
  ImagePlus,
  LogOut,
  Plus,
  ShieldCheck,
  Star,
  Trash2,
  X,
} from "lucide-react";
import type { CoffeeOrder, Locale, PhotoItem, UserProfile } from "@/types/coffee";
import {
  COFFEE_LABELS,
  HOBBY_SUGGESTIONS,
  MOOD_LABELS,
  getText,
} from "@/lib/i18n";
import {
  MAX_PHOTOS,
  RECOMMENDED_MIN_PHOTOS,
  compressAndStripExif,
  safeId,
  sanitizeText,
  validateImageFile,
} from "@/lib/security";
import { SafeImage } from "./SafeImage";

interface ProfileViewProps {
  locale: Locale;
  profile: {
    id: string;
    email: string;
    name: string;
    age: number;
    area: string;
    bio: string;
    coffeePreference: CoffeeOrder;
    mood: UserProfile["mood"];
    hobbies: string[];
    photos: PhotoItem[];
    blockedUsers: Array<{ id: string; alias: string }>;
  };
  onSaveProfile: (payload: {
    name: string;
    age: number;
    area: string;
    bio: string;
    coffeePreference: CoffeeOrder;
    mood: UserProfile["mood"];
    hobbies: string[];
    photos: PhotoItem[];
  }) => Promise<void>;
  onUnblock: (peerId: string) => void;
  onLogout: () => void;
  onNotify: (msg: string) => void;
}

export function ProfileView({
  locale,
  profile,
  onSaveProfile,
  onUnblock,
  onLogout,
  onNotify,
}: ProfileViewProps) {
  const t = getText(locale);
  const isEn = locale === "en";
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const [name, setName] = useState(profile.name);
  const [age, setAge] = useState(String(profile.age));
  const [area, setArea] = useState(profile.area);
  const [bio, setBio] = useState(profile.bio);
  const [coffeePreference, setCoffeePreference] = useState<CoffeeOrder>(
    profile.coffeePreference
  );
  const [mood, setMood] = useState<UserProfile["mood"]>(profile.mood);
  const [hobbies, setHobbies] = useState<string[]>(profile.hobbies);
  const [customHobby, setCustomHobby] = useState("");
  const [photos, setPhotos] = useState<PhotoItem[]>(profile.photos);
  const [uploading, setUploading] = useState(false);
  const [saving, setSaving] = useState(false);

  const persist = async (nextPhotos: PhotoItem[]) => {
    await onSaveProfile({
      name: sanitizeText(name, 40) || profile.name,
      age: Math.min(99, Math.max(18, Number(age) || 18)),
      area: sanitizeText(area, 48) || profile.area,
      bio: sanitizeText(bio, 260),
      coffeePreference,
      mood,
      hobbies,
      photos: nextPhotos,
    });
  };

  const handlePhotoUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    const remaining = MAX_PHOTOS - photos.length;
    if (remaining <= 0) {
      onNotify(
        isEn ? "Maximum 12 photos reached." : "সর্বোচ্চ ১২টি ছবি যোগ করা যাবে।"
      );
      return;
    }

    setUploading(true);
    try {
      const added: PhotoItem[] = [];
      for (const file of Array.from(files).slice(0, remaining)) {
        const check = validateImageFile(file, locale);
        if (!check.ok) {
          onNotify(check.error);
          continue;
        }
        // Compress smaller so 12 photos upload reliably to Render server
        const strippedDataUrl = await compressAndStripExif(file, 720, 0.72);
        added.push({
          id: safeId("ph"),
          url: strippedDataUrl,
          caption: file.name.replace(/\.[^/.]+$/, "").slice(0, 32),
          isUploaded: true,
          exifStripped: true,
        });
      }

      if (added.length > 0) {
        const nextPhotos = [...photos, ...added].slice(0, MAX_PHOTOS);
        setPhotos(nextPhotos);
        await persist(nextPhotos);
        onNotify(
          isEn
            ? `${added.length} photo(s) uploaded with EXIF stripped!`
            : `${added.length}টি ছবি EXIF ডেটা মুছে নিরাপদে আপলোড হয়েছে!`
        );
      }
    } catch {
      onNotify(
        isEn
          ? "Could not process image. Please try another file."
          : "ছবি প্রসেস করা যায়নি। অন্য একটি ছবি চেষ্টা করুন।"
      );
    } finally {
      setUploading(false);
      if (fileInputRef.current) fileInputRef.current.value = "";
    }
  };

  const handleRemovePhoto = async (id: string) => {
    const nextPhotos = photos.filter((p) => p.id !== id);
    setPhotos(nextPhotos);
    await persist(nextPhotos);
  };

  const handleSetCover = async (id: string) => {
    const target = photos.find((p) => p.id === id);
    if (!target) return;
    const nextPhotos = [target, ...photos.filter((p) => p.id !== id)];
    setPhotos(nextPhotos);
    await persist(nextPhotos);
  };

  const toggleHobby = (label: string) => {
    setHobbies((prev) =>
      prev.includes(label)
        ? prev.filter((h) => h !== label)
        : prev.length < 10
        ? [...prev, label]
        : prev
    );
  };

  const handleAddCustomHobby = () => {
    const clean = sanitizeText(customHobby, 24);
    if (!clean || hobbies.includes(clean) || hobbies.length >= 10) return;
    setHobbies((prev) => [...prev, clean]);
    setCustomHobby("");
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      await persist(photos);
      onNotify(t.profile.savedToast);
    } finally {
      setSaving(false);
    }
  };

  const progressPct = Math.min(100, Math.round((photos.length / MAX_PHOTOS) * 100));
  const meetsGoal = photos.length >= RECOMMENDED_MIN_PHOTOS;

  return (
    <div className="grid grid-cols-1 gap-6 lg:grid-cols-[400px_1fr]">
      {/* Left: Profile Form + Security */}
      <div className="space-y-5">
        <form onSubmit={handleSave} className="web-card space-y-4 rounded-3xl p-5">
          <div className="flex items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
            <div className="flex items-center gap-3">
              <div className="h-14 w-14 overflow-hidden rounded-2xl border-2 border-[var(--accent)]">
                <SafeImage
                  src={photos[0]?.url || ""}
                  alt={name}
                  className="h-full w-full object-cover"
                />
              </div>
              <div>
                <h1 className="font-display text-lg font-bold text-[var(--fg)]">
                  {profile.name}
                </h1>
                <p className="text-[11px] text-[var(--fg-muted)]">
                  {profile.email}
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onLogout}
              className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-2 text-[11px] font-semibold text-[var(--danger)]"
            >
              <LogOut className="h-3.5 w-3.5" />
              {isEn ? "Log out" : "লগআউট"}
            </button>
          </div>

          <div className="grid grid-cols-3 gap-3">
            <div className="col-span-2">
              <label className="text-xs font-semibold text-[var(--fg-muted)]">
                {t.profile.nameLabel}
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                maxLength={40}
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[var(--fg-muted)]">
                {t.profile.ageLabel}
              </label>
              <input
                type="number"
                min={18}
                max={99}
                value={age}
                onChange={(e) => setAge(e.target.value)}
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-sm text-[var(--fg)] outline-none focus:border-[var(--accent)]"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-xs font-semibold text-[var(--fg-muted)]">
                {t.profile.areaLabel}
              </label>
              <input
                type="text"
                value={area}
                onChange={(e) => setArea(e.target.value)}
                maxLength={48}
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
              />
            </div>
            <div>
              <label className="text-xs font-semibold text-[var(--fg-muted)]">
                {t.profile.coffeeLabel}
              </label>
              <select
                value={coffeePreference}
                onChange={(e) => setCoffeePreference(e.target.value as CoffeeOrder)}
                className="mt-1 w-full rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-2 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
              >
                {(Object.keys(COFFEE_LABELS) as CoffeeOrder[]).map((key) => (
                  <option key={key} value={key}>
                    {COFFEE_LABELS[key].emoji} {COFFEE_LABELS[key][locale]}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--fg-muted)]">
              {t.profile.moodLabel}
            </label>
            <div className="mt-1.5 flex flex-wrap gap-1.5">
              {(Object.keys(MOOD_LABELS) as Array<UserProfile["mood"]>).map((m) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setMood(m)}
                  className={`rounded-xl border px-3 py-1.5 text-[11px] font-semibold transition ${
                    mood === m
                      ? "border-[var(--accent)] bg-[var(--accent)] text-white"
                      : "border-[var(--border)] bg-[var(--surface-subtle)] text-[var(--fg-muted)]"
                  }`}
                >
                  {MOOD_LABELS[m][locale]}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="text-xs font-semibold text-[var(--fg-muted)]">
              {t.profile.bioLabel}
            </label>
            <textarea
              value={bio}
              onChange={(e) => setBio(e.target.value)}
              maxLength={260}
              rows={3}
              placeholder={
                isEn
                  ? "Hidden until a match accepts your coffee request..."
                  : "অ্যাক্সেপ্ট হওয়ার আগে এই বিবরণ লুকানো থাকে..."
              }
              className="mt-1 w-full resize-none rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs leading-relaxed text-[var(--fg)] outline-none focus:border-[var(--accent)]"
            />
          </div>

          <div>
            <div className="flex items-center justify-between">
              <label className="text-xs font-semibold text-[var(--fg-muted)]">
                {t.profile.hobbiesLabel}
              </label>
              <span className="text-[11px] text-[var(--fg-soft)]">
                {hobbies.length}/10
              </span>
            </div>

            {hobbies.length > 0 && (
              <div className="mt-2 flex flex-wrap gap-1.5">
                {hobbies.map((hobby) => (
                  <button
                    key={hobby}
                    type="button"
                    onClick={() => toggleHobby(hobby)}
                    className="inline-flex items-center gap-1 rounded-full bg-[var(--accent)] px-2.5 py-1 text-[11px] font-semibold text-white"
                  >
                    {hobby}
                    <X className="h-3 w-3" />
                  </button>
                ))}
              </div>
            )}

            <div className="mt-2 flex flex-wrap gap-1.5">
              {HOBBY_SUGGESTIONS.map((item) => {
                const label = item[locale];
                if (hobbies.includes(item.bn) || hobbies.includes(item.en)) return null;
                return (
                  <button
                    key={item.en}
                    type="button"
                    onClick={() => toggleHobby(label)}
                    className="rounded-full border border-[var(--border)] bg-[var(--surface-subtle)] px-2.5 py-1 text-[11px] font-medium text-[var(--fg-muted)] hover:border-[var(--accent)]"
                  >
                    + {label}
                  </button>
                );
              })}
            </div>

            <div className="mt-2.5 flex gap-2">
              <input
                type="text"
                value={customHobby}
                onChange={(e) => setCustomHobby(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    handleAddCustomHobby();
                  }
                }}
                placeholder={t.profile.addHobbyPlaceholder}
                maxLength={24}
                className="flex-1 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3 py-2 text-xs text-[var(--fg)] outline-none focus:border-[var(--accent)]"
              />
              <button
                type="button"
                onClick={handleAddCustomHobby}
                className="inline-flex items-center gap-1 rounded-xl border border-[var(--border)] bg-[var(--surface-subtle)] px-3.5 py-2 text-xs font-semibold"
              >
                <Plus className="h-3.5 w-3.5" />
                {t.profile.addBtn}
              </button>
            </div>
          </div>

          <button
            type="submit"
            disabled={saving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--fg)] py-3 text-sm font-semibold text-[var(--surface)] transition hover:opacity-90 disabled:opacity-50"
          >
            <Check className="h-4 w-4 text-emerald-400" />
            {saving ? (isEn ? "Saving…" : "সেভ হচ্ছে…") : t.profile.saveBtn}
          </button>
        </form>

        {/* Security & Privacy */}
        <div className="space-y-3 rounded-3xl border border-[var(--emerald)]/25 bg-[var(--emerald-soft)] p-5">
          <h3 className="flex items-center gap-2 font-display text-base font-bold text-[var(--emerald-ink)]">
            <ShieldCheck className="h-4 w-4 text-[var(--emerald)]" />
            {t.profile.securityTitle}
          </h3>
          <div className="flex flex-wrap gap-1.5 text-[11px] font-semibold">
            <span className="rounded-lg border border-[var(--emerald)]/15 bg-[var(--surface)] px-2.5 py-1 text-[var(--emerald-ink)]">
              ✓ {t.profile.exifBadge}
            </span>
            <span className="rounded-lg border border-[var(--emerald)]/15 bg-[var(--surface)] px-2.5 py-1 text-[var(--emerald-ink)]">
              ✓ {t.profile.fuzzyBadge}
            </span>
            <span className="rounded-lg border border-[var(--emerald)]/15 bg-[var(--surface)] px-2.5 py-1 text-[var(--emerald-ink)]">
              ✓ {t.profile.noChatBadge}
            </span>
          </div>

          <div className="border-t border-[var(--emerald)]/15 pt-3">
            <p className="text-xs font-semibold text-[var(--emerald-ink)]">
              {t.profile.blockedUsers} ({profile.blockedUsers.length})
            </p>
            {profile.blockedUsers.length === 0 ? (
              <p className="mt-1 text-xs text-[var(--fg-muted)]">
                {t.profile.noBlocked}
              </p>
            ) : (
              <div className="mt-2 space-y-1.5">
                {profile.blockedUsers.map((b) => (
                  <div
                    key={b.id}
                    className="flex items-center justify-between rounded-xl border border-[var(--border)] bg-[var(--surface)] px-3 py-2 text-xs"
                  >
                    <span className="font-medium text-[var(--fg)]">{b.alias}</span>
                    <button
                      type="button"
                      onClick={() => onUnblock(b.id)}
                      className="rounded-lg bg-[var(--emerald-soft)] px-2.5 py-1 text-[11px] font-semibold text-[var(--emerald)]"
                    >
                      {t.profile.unblock}
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* Right: 12-Slot Real Photo Gallery */}
      <div className="web-card flex flex-col rounded-3xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="flex items-center gap-2 font-display text-xl font-bold text-[var(--fg)]">
              <Camera className="h-5 w-5 text-[var(--accent)]" />
              {t.profile.photosHeading}
            </h2>
            <p className="mt-0.5 text-xs text-[var(--fg-muted)]">
              {isEn
                ? "Your photos stay hidden on the server until you accept a coffee match. EXIF/GPS metadata is stripped on upload."
                : "ম্যাচ অ্যাক্সেপ্ট না হওয়া পর্যন্ত আপনার ছবি সার্ভারেই লকড থাকে। আপলোডের সময় EXIF/GPS ডেটা অটো মুছে যায়।"}
            </p>
          </div>
          <span className="rounded-xl bg-[var(--surface-subtle)] px-3 py-1.5 text-xs font-bold text-[var(--fg)]">
            {photos.length} / {MAX_PHOTOS}
          </span>
        </div>

        <div className="mt-4">
          <div className="mb-1 flex items-center justify-between text-xs text-[var(--fg-muted)]">
            <span>{t.profile.recommended}</span>
            <span
              className={
                meetsGoal
                  ? "font-bold text-[var(--emerald)]"
                  : "font-bold text-[var(--accent)]"
              }
            >
              {progressPct}%
            </span>
          </div>
          <div className="h-2 overflow-hidden rounded-full bg-[var(--surface-subtle)]">
            <div
              className={`h-full rounded-full transition-all duration-300 ${
                meetsGoal ? "bg-[var(--emerald)]" : "bg-[var(--accent)]"
              }`}
              style={{ width: `${progressPct}%` }}
            />
          </div>
        </div>

        <input
          ref={fileInputRef}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          multiple
          onChange={(e) => handlePhotoUpload(e.target.files)}
          className="hidden"
        />

        <div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4">
          {Array.from({ length: MAX_PHOTOS }).map((_, idx) => {
            const photo = photos[idx];
            if (!photo) {
              return (
                <button
                  key={`empty_${idx}`}
                  type="button"
                  disabled={uploading}
                  onClick={() => fileInputRef.current?.click()}
                  className="flex aspect-[3/4] flex-col items-center justify-center rounded-2xl border-2 border-dashed border-[var(--border-strong)] bg-[var(--surface-subtle)] text-[var(--fg-soft)] transition hover:border-[var(--accent)] hover:text-[var(--accent)]"
                >
                  <ImagePlus className="h-6 w-6" />
                  <span className="mt-1.5 text-xs font-semibold">
                    Slot #{idx + 1}
                  </span>
                </button>
              );
            }
            const isCover = idx === 0;
            return (
              <div
                key={photo.id}
                className="group relative aspect-[3/4] overflow-hidden rounded-2xl border border-[var(--border)] bg-[var(--surface-subtle)]"
              >
                <SafeImage
                  src={photo.url}
                  alt={photo.caption || `Photo ${idx + 1}`}
                  className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
                />
                {isCover && (
                  <span className="absolute left-2 top-2 rounded-lg bg-black/75 px-2 py-0.5 text-[10px] font-bold text-white">
                    {t.profile.cover}
                  </span>
                )}
                <span className="absolute bottom-2 left-2 rounded-lg bg-emerald-600/90 px-2 py-0.5 text-[9px] font-semibold text-white">
                  EXIF ✓
                </span>
                <div className="absolute right-2 top-2 flex flex-col gap-1.5">
                  <button
                    type="button"
                    onClick={() => handleRemovePhoto(photo.id)}
                    className="flex h-7 w-7 items-center justify-center rounded-lg bg-black/65 text-white hover:bg-red-600"
                    aria-label="Remove photo"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                  {!isCover && (
                    <button
                      type="button"
                      onClick={() => handleSetCover(photo.id)}
                      className="flex h-7 w-7 items-center justify-center rounded-lg bg-black/65 text-amber-300 hover:bg-black"
                      title={t.profile.setCover}
                    >
                      <Star className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          disabled={uploading || photos.length >= MAX_PHOTOS}
          onClick={() => fileInputRef.current?.click()}
          className="mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[var(--accent)] py-3 text-sm font-semibold text-white transition hover:bg-[var(--accent-hover)] disabled:opacity-45"
        >
          <ImagePlus className="h-4 w-4" />
          {uploading
            ? isEn
              ? "Uploading safely…"
              : "নিরাপদে আপলোড হচ্ছে…"
            : `${t.profile.uploadPhoto} (${photos.length}/${MAX_PHOTOS})`}
        </button>
      </div>
    </div>
  );
}
