import { ImageResponse } from "next/og";

/** The light-P-on-red app icon (same as app/icon.svg) as a PNG of the given size. */
export function brandIcon(size: number) {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "#b3262a",
          color: "#f6f2ec",
          fontSize: size * 0.62,
          fontStyle: "italic",
          fontFamily: "Georgia, serif",
        }}
      >
        P
      </div>
    ),
    { width: size, height: size },
  );
}
