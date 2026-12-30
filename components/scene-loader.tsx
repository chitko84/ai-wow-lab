"use client";
import dynamic from "next/dynamic";
export const Scene = dynamic(() => import("./scene"), {
  ssr: false,
  loading: () => (
    <div className="scene scene-fallback">Loading 3D workspace…</div>
  ),
});
