// The share-preview image (1200×630) shown when someone posts a Zombified
// link on WhatsApp, X, Discord, Facebook...
//
// It is drawn ONCE when the site is built and then served as a plain file,
// so it costs no computing time on Cloudflare's free plan. (Drawing a new
// image for every story would be too slow for the free plan's limits;
// stories with a cover photo use that photo instead. See the story page.)
import { ImageResponse } from "next/og";

export const alt = "Zombified: a survivor's journal of zombie stories";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

export default function OpenGraphImage() {
  return new ImageResponse(
    (
      // The desk
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          background: "radial-gradient(circle at 30% 20%, #1d1a14 0%, #0c0b09 70%)",
        }}
      >
        {/* The paper card */}
        <div
          style={{
            display: "flex",
            flexDirection: "column",
            width: 900,
            padding: "60px 70px 150px",
            background: "#ebe3d0",
            color: "#231e17",
            transform: "rotate(-2deg)",
            boxShadow: "0 30px 60px rgba(0,0,0,0.7)",
            position: "relative",
          }}
        >
          {/* Tape */}
          <div
            style={{
              position: "absolute",
              top: -22,
              left: 360,
              width: 180,
              height: 44,
              background: "rgba(232,222,190,0.85)",
              transform: "rotate(3deg)",
            }}
          />
          <div style={{ fontSize: 26, letterSpacing: 8, color: "#625846" }}>
            SURVIVOR&apos;S LOG · ENTRY OPEN
          </div>
          <div style={{ display: "flex", fontSize: 120, fontWeight: 700, letterSpacing: 6, marginTop: 10 }}>
            ZOMBIFIED
          </div>
          <div style={{ fontSize: 40, marginTop: 10, color: "#3a3226" }}>
            Zombie stories written by survivors.
          </div>
          {/* Stamp */}
          <div
            style={{
              position: "absolute",
              right: 60,
              bottom: 40,
              padding: "8px 22px",
              border: "6px solid #a3141c",
              color: "#a3141c",
              fontSize: 34,
              letterSpacing: 6,
              transform: "rotate(-10deg)",
            }}
          >
            READ IF YOU DARE
          </div>
        </div>
      </div>
    ),
    size,
  );
}
