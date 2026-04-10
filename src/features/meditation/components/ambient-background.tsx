type AmbientBackgroundProps = {
  imageUrl?: string;
};

export function AmbientBackground({ imageUrl }: AmbientBackgroundProps) {
  return (
    <div
      className={imageUrl ? "ambient-background has-image" : "ambient-background fallback"}
      data-testid="ambient-background"
      style={imageUrl ? { backgroundImage: `url(${imageUrl})` } : undefined}
    >
      <div className="ambient-overlay" />
    </div>
  );
}

