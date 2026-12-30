"use client";
import { useEffect, useRef, useState } from "react";
import type {
  ObjectDetector,
  FaceLandmarker,
  HandLandmarker,
} from "@mediapipe/tasks-vision";
import { Camera, Square, Save, LoaderCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Scene } from "@/components/scene-loader";
type Kind = "vision" | "expression" | "gestures";
export function Perception({ kind }: { kind: Kind }) {
  const video = useRef<HTMLVideoElement>(null),
    stream = useRef<MediaStream | null>(null),
    model = useRef<ObjectDetector | FaceLandmarker | HandLandmarker | null>(
      null,
    ),
    frame = useRef<number>(0),
    alive = useRef(true),
    last = useRef(0),
    pinch = useRef(false),
    generation = useRef(0);
  const [status, setStatus] = useState("idle"),
    [error, setError] = useState(""),
    [results, setResults] = useState<{ label: string; score: number }[]>([]),
    [rotation, setRotation] = useState(0),
    [selected, setSelected] = useState(0);
  function stop() {
    generation.current++;
    cancelAnimationFrame(frame.current);
    stream.current?.getTracks().forEach((t) => t.stop());
    stream.current = null;
    if (video.current) video.current.srcObject = null;
    model.current?.close();
    model.current = null;
    if (alive.current) {
      setStatus("idle");
      setResults([]);
    }
  }
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      stop();
    };
  }, []);
  async function start() {
    stop();
    const g = generation.current;
    setError("");
    setStatus("permission");
    let phase = "camera";
    try {
      if (!navigator.mediaDevices?.getUserMedia)
        throw Error(
          "Camera access needs localhost or HTTPS and a supported browser.",
        );
      const s = await navigator.mediaDevices.getUserMedia({
        video: { width: 640, height: 480, facingMode: "user" },
        audio: false,
      });
      if (!alive.current || g !== generation.current) {
        s.getTracks().forEach((t) => t.stop());
        return;
      }
      stream.current = s;
      video.current!.srcObject = s;
      await video.current!.play();
      phase = "model";
      setStatus("loading");
      const mp = await import("@mediapipe/tasks-vision");
      const fs = await mp.FilesetResolver.forVisionTasks("/vendor/mediapipe");
      let loaded: ObjectDetector | FaceLandmarker | HandLandmarker;
      if (kind === "vision")
        loaded = await mp.ObjectDetector.createFromOptions(fs, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/object_detector/efficientdet_lite0/float32/latest/efficientdet_lite0.tflite",
            delegate: "CPU",
          },
          runningMode: "VIDEO",
          scoreThreshold: 0.4,
          maxResults: 6,
        });
      else if (kind === "expression")
        loaded = await mp.FaceLandmarker.createFromOptions(fs, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/latest/face_landmarker.task",
            delegate: "CPU",
          },
          runningMode: "VIDEO",
          numFaces: 1,
          outputFaceBlendshapes: true,
        });
      else
        loaded = await mp.HandLandmarker.createFromOptions(fs, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/hand_landmarker/hand_landmarker/float16/latest/hand_landmarker.task",
            delegate: "CPU",
          },
          runningMode: "VIDEO",
          numHands: 1,
        });
      if (!alive.current || g !== generation.current) {
        loaded.close();
        return;
      }
      model.current = loaded;
      setStatus("running");
      last.current = 0;
      function tick(now: number) {
        if (
          !alive.current ||
          g !== generation.current ||
          !model.current ||
          !video.current
        )
          return;
        try {
          if (video.current.readyState >= 2 && now - last.current > 140) {
            last.current = now;
            if (kind === "vision") {
              const r = (model.current as ObjectDetector).detectForVideo(
                video.current,
                now,
              );
              setResults(
                r.detections.map((d) => ({
                  label: d.categories[0].categoryName,
                  score: d.categories[0].score,
                })),
              );
            } else if (kind === "expression") {
              const r = (model.current as FaceLandmarker).detectForVideo(
                video.current,
                now,
              );
              setResults(
                (r.faceBlendshapes[0]?.categories || [])
                  .filter((c) => c.categoryName !== "_neutral")
                  .sort((a, b) => b.score - a.score)
                  .slice(0, 5)
                  .map((c) => ({ label: c.categoryName, score: c.score })),
              );
            } else {
              const r = (model.current as HandLandmarker).detectForVideo(
                video.current,
                now,
              );
              const h = r.landmarks[0];
              if (h) {
                setRotation((h[0].x - 0.5) * Math.PI * 2);
                const distance = Math.hypot(h[4].x - h[8].x, h[4].y - h[8].y);
                const p = distance < 0.055;
                if (p && !pinch.current) setSelected((i) => (i + 1) % 3);
                pinch.current = p;
                setResults([
                  {
                    label: p
                      ? "Pinch detected · next station"
                      : "Move hand horizontally to rotate",
                    score: r.handedness[0]?.[0]?.score || 0,
                  },
                ]);
              } else {
                setResults([]);
                pinch.current = false;
              }
            }
          }
          frame.current = requestAnimationFrame(tick);
        } catch {
          stop();
          setError(
            "Model inference failed. Stop and restart the camera, or use manual controls.",
          );
        }
      }
      frame.current = requestAnimationFrame(tick);
    } catch (e) {
      if (!alive.current || g !== generation.current) return;
      stop();
      setError(
        phase === "model"
          ? "Model download or initialization failed. Check network access to Google model downloads, then retry."
          : e instanceof Error && e.name === "NotAllowedError"
            ? "Camera permission denied. Allow it in your browser settings or use manual controls."
            : e instanceof Error
              ? e.message
              : "Camera could not start.",
      );
    }
  }
  return (
    <div className="stack">
      <p className="notice">
        Camera frames are processed locally and never stored or uploaded. Start
        camera downloads Google MediaPipe model weights. The WASM runtime is
        served locally.{" "}
        {kind === "expression"
          ? "Blendshape scores describe visible facial movement, not emotion, intent or mental state. They are not calibrated probabilities."
          : kind === "gestures"
            ? "Move your hand left/right to rotate. Pinch thumb and index finger, then release, to select the next station."
            : "Object confidence is a model score, not a guarantee. Limited lighting or uncommon objects can reduce accuracy."}
      </p>
      <div className="work-grid">
        <div className="camera-stage">
          <video
            ref={video}
            autoPlay
            muted
            playsInline
            aria-label="Live camera feed"
          />
          {status === "idle" && (
            <div className="camera-placeholder">
              <Camera size={42} />
              <h3>Your camera is off.</h3>
              <p>Start when you’re ready.</p>
            </div>
          )}
          {(status === "permission" || status === "loading") && (
            <div className="camera-loading">
              <LoaderCircle className="spin" />
              {status === "permission"
                ? "Waiting for camera permission…"
                : "Loading local model…"}
            </div>
          )}
        </div>
        <div className="result-surface">
          {kind === "gestures" ? (
            <>
              <Scene
                kind="gesture"
                compact
                rotation={rotation}
                selected={selected}
                onSelect={setSelected}
              />
              <label className="field">
                Manual rotation
                <input
                  aria-label="Manual rotation"
                  type="range"
                  min={-3.14}
                  max={3.14}
                  step={0.01}
                  value={rotation}
                  onChange={(e) => setRotation(+e.target.value)}
                />
              </label>
              <div className="row">
                {["Sensor", "Compute", "Power"].map((s, i) => (
                  <Button
                    key={s}
                    size="sm"
                    variant={selected === i ? "secondary" : "outline"}
                    onClick={() => setSelected(i)}
                  >
                    {s}
                  </Button>
                ))}
              </div>
            </>
          ) : (
            <>
              <span className="tiny-label">
                {kind === "expression"
                  ? "VISIBLE BLENDSHAPES"
                  : "DETECTED OBJECTS"}
              </span>
              {results.length ? (
                results.map((r, i) => (
                  <div className="detection" key={i}>
                    <span>{r.label}</span>
                    <strong>{(r.score * 100).toFixed(1)}%</strong>
                    <meter min={0} max={1} value={r.score} />
                  </div>
                ))
              ) : (
                <p className="empty">
                  {status === "running"
                    ? "No confident detection. Adjust the camera angle or lighting."
                    : "Start the camera to analyze actual frames."}
                </p>
              )}
            </>
          )}
          {kind === "gestures" && (
            <p className="notice">
              {results[0]?.label ||
                "No hand detected · manual controls are available"}
            </p>
          )}
        </div>
      </div>
      <div className="row">
        <Button onClick={start} disabled={status !== "idle"}>
          <Camera size={16} />
          Start camera
        </Button>
        <Button variant="outline" onClick={stop} disabled={status === "idle"}>
          <Square size={14} />
          Stop & release camera
        </Button>
        <span className="small-text muted">
          {status === "running"
            ? "Local model running · up to 7 frames/sec"
            : "Requires camera permission and a model download"}
        </span>
      </div>
      {error && (
        <p role="alert" className="notice error">
          {error}
        </p>
      )}
    </div>
  );
}
