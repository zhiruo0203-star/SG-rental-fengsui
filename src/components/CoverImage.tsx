import { photoUrl } from "@/lib/client";
import type { Property } from "@/lib/types";

export function coverSrc(property: Pick<Property, "coverPhotoId" | "coverImageUrl" | "photos">): string | null {
  const uploaded = property.photos.find((photo) => photo.kind === "cover");
  if (uploaded) return photoUrl(uploaded.id);
  if (property.coverImageUrl) return property.coverImageUrl;
  if (property.coverPhotoId) return photoUrl(property.coverPhotoId);
  return null;
}

export function CoverImage({
  property,
  className,
  alt,
}: {
  property: Pick<Property, "name" | "coverPhotoId" | "coverImageUrl" | "photos">;
  className?: string;
  alt?: string;
}) {
  const src = coverSrc(property);
  if (!src) {
    return (
      <div className={`cover-fallback ${className ?? ""}`} aria-hidden="true">
        <span>封面待补</span>
      </div>
    );
  }
  return <img className={className} src={src} alt={alt ?? property.name} />;
}
