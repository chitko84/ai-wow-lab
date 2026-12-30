"use client";
import { Canvas, useFrame } from "@react-three/fiber";
import { OrbitControls, RoundedBox, Float, Line } from "@react-three/drei";
import {
  Component,
  Suspense,
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";
import * as THREE from "three";
import { useLab, type State } from "./provider";
export type SceneKind =
  | "robot"
  | "orb"
  | "analytics"
  | "world"
  | "twin"
  | "map"
  | "gesture";
export type SceneProps = {
  kind?: SceneKind;
  state?: State;
  hologram?: boolean;
  values?: number[];
  selected?: number;
  onSelect?: (i: number) => void;
  rotation?: number;
  temperature?: number;
  compact?: boolean;
};
class Boundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? (
      <div className="scene-fallback">
        3D is unavailable on this device. Use the controls and data below.
      </div>
    ) : (
      this.props.children
    );
  }
}
function Robot({
  state = "idle",
  hologram = false,
  reduced = false,
}: {
  state: State;
  hologram: boolean;
  reduced: boolean;
}) {
  const root = useRef<THREE.Group>(null),
    head = useRef<THREE.Group>(null),
    arm = useRef<THREE.Group>(null),
    mouth = useRef<THREE.Mesh>(null),
    eyes = useRef<THREE.Group>(null);
  const { setState } = useLab();
  useFrame(({ clock, pointer }) => {
    const t = clock.elapsedTime;
    if (
      !root.current ||
      !head.current ||
      !arm.current ||
      !mouth.current ||
      !eyes.current
    )
      return;
    root.current.position.y = reduced ? 0 : Math.sin(t * 1.6) * 0.06;
    head.current.rotation.y = THREE.MathUtils.lerp(
      head.current.rotation.y,
      pointer.x * 0.25,
      0.08,
    );
    head.current.rotation.x = THREE.MathUtils.lerp(
      head.current.rotation.x,
      -pointer.y * 0.12,
      0.08,
    );
    arm.current.rotation.z =
      state === "greeting"
        ? -0.9 + (reduced ? 0 : Math.sin(t * 9) * 0.35)
        : state === "success"
          ? -1.5
          : -0.12;
    eyes.current.scale.y =
      !reduced && Math.sin(t * 0.8) > 0.992
        ? 0.08
        : state === "thinking"
          ? 0.55
          : 1;
    mouth.current.scale.y =
      state === "speaking" ? 1.5 + Math.abs(Math.sin(t * 16)) * 3 : 0.65;
    if (state === "success" && !reduced)
      root.current.position.y += Math.abs(Math.sin(t * 5)) * 0.18;
  });
  const mat = {
    color: hologram ? "#a9ffd5" : "#dce4d8",
    metalness: hologram ? 0.25 : 0.48,
    roughness: 0.28,
    transparent: hologram,
    opacity: hologram ? 0.4 : 1,
    wireframe: false,
  };
  return (
    <group
      ref={root}
      onClick={() => setState("greeting")}
      rotation={[0, -0.16, 0]}
      position={[0, 0, 0]}
    >
      <group ref={head} position={[0, 0.78, 0]}>
        <RoundedBox args={[1.75, 1.18, 1.08]} radius={0.28} smoothness={4}>
          <meshStandardMaterial {...mat} />
        </RoundedBox>
        <RoundedBox
          args={[1.45, 0.76, 0.12]}
          radius={0.23}
          position={[0, 0, 0.52]}
        >
          <meshStandardMaterial
            color="#142522"
            roughness={0.2}
            metalness={0.65}
          />
        </RoundedBox>
        <group ref={eyes} position={[0, 0.09, 0.6]}>
          {[-0.38, 0.38].map((x) => (
            <RoundedBox
              key={x}
              args={[0.22, 0.24, 0.05]}
              radius={0.08}
              position={[x, 0, 0]}
            >
              <meshStandardMaterial
                color="#c5ffac"
                emissive="#b2ff94"
                emissiveIntensity={1.6}
              />
            </RoundedBox>
          ))}
        </group>
        <mesh ref={mouth} position={[0, -0.19, 0.6]}>
          <boxGeometry args={[0.24, 0.045, 0.03]} />
          <meshStandardMaterial
            color="#b8f99c"
            emissive="#a5ef83"
            emissiveIntensity={1}
          />
        </mesh>
        {[-1, 1].map((x) => (
          <mesh
            key={x}
            position={[x * 0.94, 0.02, 0]}
            rotation={[0, 0, Math.PI / 2]}
          >
            <cylinderGeometry args={[0.22, 0.22, 0.18, 24]} />
            <meshStandardMaterial
              color="#8c9a8a"
              metalness={0.8}
              roughness={0.25}
            />
          </mesh>
        ))}
        <mesh position={[0, 0.8, 0]}>
          <cylinderGeometry args={[0.025, 0.025, 0.36, 10]} />
          <meshStandardMaterial color="#819878" metalness={0.6} />
        </mesh>
        <mesh position={[0, 1, 0]}>
          <sphereGeometry args={[0.095, 16, 16]} />
          <meshStandardMaterial
            color="#c2f3ab"
            emissive="#9de981"
            emissiveIntensity={1.5}
          />
        </mesh>
      </group>
      <RoundedBox
        args={[1.13, 0.92, 0.8]}
        radius={0.24}
        position={[0, -0.39, 0]}
      >
        <meshStandardMaterial {...mat} />
      </RoundedBox>
      <mesh position={[0, -0.3, 0.43]} rotation={[Math.PI / 2, 0, 0]}>
        <torusGeometry args={[0.13, 0.026, 12, 32]} />
        <meshStandardMaterial
          color="#b6f296"
          emissive="#a5f68a"
          emissiveIntensity={1}
        />
      </mesh>
      <group position={[-0.8, -0.18, 0]} rotation={[0, 0, -0.22]}>
        <RoundedBox args={[0.28, 0.66, 0.35]} radius={0.13}>
          <meshStandardMaterial {...mat} />
        </RoundedBox>
        <mesh position={[0, -0.38, 0]}>
          <sphereGeometry args={[0.19, 20, 16]} />
          <meshStandardMaterial {...mat} />
        </mesh>
      </group>
      <group ref={arm} position={[0.77, 0, 0]}>
        <RoundedBox
          args={[0.28, 0.65, 0.35]}
          radius={0.13}
          position={[0, -0.26, 0]}
        >
          <meshStandardMaterial {...mat} />
        </RoundedBox>
        <mesh position={[0, -0.64, 0]}>
          <sphereGeometry args={[0.19, 20, 16]} />
          <meshStandardMaterial {...mat} />
        </mesh>
      </group>
      {[-0.34, 0.34].map((x) => (
        <RoundedBox
          key={x}
          args={[0.4, 0.28, 0.57]}
          radius={0.1}
          position={[x, -1.04, 0.09]}
        >
          <meshStandardMaterial {...mat} />
        </RoundedBox>
      ))}
      {hologram &&
        Array.from({ length: 12 }, (_, i) => (
          <mesh
            key={i}
            position={[0, -1.1 + i * 0.24, 0]}
            rotation={[-Math.PI / 2, 0, 0]}
          >
            <ringGeometry args={[1.1, 1.11, 48]} />
            <meshBasicMaterial
              color="#91ffcf"
              transparent
              opacity={0.13}
              side={THREE.DoubleSide}
            />
          </mesh>
        ))}
    </group>
  );
}
function Orb({ state, reduced }: { state: State; reduced: boolean }) {
  const r = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (r.current && !reduced) {
      r.current.rotation.y = clock.elapsedTime * 0.22;
      r.current.rotation.z = clock.elapsedTime * 0.1;
      r.current.scale.setScalar(
        1 +
          Math.sin(clock.elapsedTime * (state === "speaking" ? 9 : 2)) *
            (state === "idle" ? 0.035 : 0.12),
      );
    }
  });
  return (
    <group>
      <mesh ref={r}>
        <icosahedronGeometry args={[1.08, 3]} />
        <meshStandardMaterial
          color={state === "thinking" ? "#dcc298" : "#b8fda3"}
          roughness={0.2}
          metalness={0.7}
          wireframe
        />
      </mesh>
      <mesh>
        <sphereGeometry args={[0.86, 40, 32]} />
        <meshStandardMaterial
          color="#274c40"
          roughness={0.18}
          metalness={0.8}
        />
      </mesh>
      {[0, 1, 2].map((i) => (
        <mesh key={i} rotation={[i * 0.6, 0, i * 0.8]}>
          <torusGeometry args={[1.36, 0.014, 8, 80]} />
          <meshBasicMaterial color="#a1dca0" transparent opacity={0.5} />
        </mesh>
      ))}
    </group>
  );
}
const sites = [
  { name: "Kuala Lumpur", lat: 3.14, lon: 101.69 },
  { name: "Tokyo", lat: 35.68, lon: 139.69 },
  { name: "London", lat: 51.51, lon: -0.13 },
  { name: "San Francisco", lat: 37.77, lon: -122.42 },
  { name: "Sydney", lat: -33.87, lon: 151.21 },
];
export { sites };
function globePoint(
  lat: number,
  lon: number,
  r = 1.6,
): [number, number, number] {
  const a = (lat * Math.PI) / 180,
    b = (lon * Math.PI) / 180;
  return [
    r * Math.cos(a) * Math.sin(b),
    r * Math.sin(a),
    r * Math.cos(a) * Math.cos(b),
  ];
}
function Globe({
  selected,
  onSelect,
}: {
  selected: number;
  onSelect?: (i: number) => void;
}) {
  return (
    <group rotation={[0.1, -1.8, 0]}>
      <mesh>
        <sphereGeometry args={[1.55, 48, 32]} />
        <meshStandardMaterial color="#203e35" roughness={0.6} metalness={0.5} />
      </mesh>
      {[-60, -30, 0, 30, 60].map((lat) => (
        <Line
          key={lat}
          points={Array.from({ length: 97 }, (_, i) =>
            globePoint(lat, (i / 96) * 360, 1.56),
          )}
          color="#557465"
          lineWidth={0.65}
        />
      ))}
      {Array.from({ length: 12 }, (_, j) => (
        <Line
          key={j}
          points={Array.from({ length: 97 }, (_, i) =>
            globePoint((i / 96) * 360, j * 30, 1.56),
          )}
          color="#557465"
          lineWidth={0.65}
        />
      ))}
      {sites.map((s, i) => (
        <group key={s.name} position={globePoint(s.lat, s.lon, 1.64)}>
          <mesh
            onClick={(e) => {
              e.stopPropagation();
              onSelect?.(i);
            }}
          >
            <sphereGeometry args={[i === selected ? 0.105 : 0.065, 16, 16]} />
            <meshStandardMaterial
              color={i === selected ? "#f0d194" : "#bef5a9"}
              emissive="#9fdf8f"
              emissiveIntensity={0.8}
            />
          </mesh>
        </group>
      ))}
    </group>
  );
}
function Bars({
  values = [1, 2, 3, 2],
  selected,
  onSelect,
}: {
  values?: number[];
  selected: number;
  onSelect?: (i: number) => void;
}) {
  const max = Math.max(...values, 1);
  return (
    <group position={[-1.35, -1, 0]}>
      {values.slice(0, 6).map((v, i) => {
        const h = 0.12 + (v / max) * 2;
        return (
          <RoundedBox
            key={i}
            args={[0.42, h, 0.5]}
            radius={0.05}
            position={[i * 0.55, h / 2, 0]}
            onClick={(e) => {
              e.stopPropagation();
              onSelect?.(i);
            }}
          >
            <meshStandardMaterial
              color={i === selected ? "#e9d6a1" : "#99d5a5"}
              metalness={0.4}
              roughness={0.35}
            />
          </RoundedBox>
        );
      })}
    </group>
  );
}
function World({
  selected,
  onSelect,
  rotation = 0,
  twin = false,
  temperature = 24,
}: {
  selected: number;
  onSelect?: (i: number) => void;
  rotation?: number;
  twin?: boolean;
  temperature?: number;
}) {
  return (
    <group rotation={[0, rotation, 0]}>
      <RoundedBox args={[4, 0.16, 3.4]} radius={0.1} position={[0, -1, 0]}>
        <meshStandardMaterial color="#36483a" />
      </RoundedBox>
      {[
        [-1, 0],
        [1, 0.1],
        [0, -1],
      ].map(([x, z], i) => (
        <group
          key={i}
          position={[x, -0.45, z]}
          onClick={(e) => {
            e.stopPropagation();
            onSelect?.(i);
          }}
        >
          <RoundedBox args={[0.65, 1, 0.6]} radius={0.06}>
            <meshStandardMaterial
              color={i === selected ? "#c2f3ab" : "#889887"}
              metalness={0.45}
              roughness={0.4}
            />
          </RoundedBox>
          <mesh position={[0, 0.25, 0.31]}>
            <planeGeometry args={[0.4, 0.26]} />
            <meshStandardMaterial
              color={twin && temperature > 28 ? "#e4a06e" : "#254d40"}
              emissive="#3e8563"
              emissiveIntensity={0.2}
            />
          </mesh>
        </group>
      ))}
      <mesh position={[0, -0.05, -1.6]}>
        <boxGeometry args={[4, 1.8, 0.08]} />
        <meshStandardMaterial color="#6f9184" transparent opacity={0.24} />
      </mesh>
      <mesh position={[-2, -0.05, 0]}>
        <boxGeometry args={[0.08, 1.8, 3.2]} />
        <meshStandardMaterial color="#6f9184" transparent opacity={0.2} />
      </mesh>
      {twin && (
        <Float speed={2} floatIntensity={0.2}>
          <mesh position={[0, 0.65, 0]}>
            <torusGeometry args={[0.5, 0.035, 8, 40]} />
            <meshStandardMaterial
              color={temperature > 28 ? "#eeaf77" : "#c2f3ab"}
            />
          </mesh>
        </Float>
      )}
    </group>
  );
}
export default function Scene({
  kind = "robot",
  state: override,
  hologram: overrideH,
  values,
  selected = 0,
  onSelect,
  rotation,
  temperature,
  compact,
}: SceneProps) {
  const lab = useLab();
  const [webgl, setWebgl] = useState<boolean | null>(null),
    [reduced, setReduced] = useState(false);
  useEffect(() => {
    const q = matchMedia("(prefers-reduced-motion: reduce)");
    setReduced(q.matches);
    const update = () => setReduced(q.matches);
    q.addEventListener("change", update);
    try {
      const c = document.createElement("canvas");
      const gl = c.getContext("webgl2") || c.getContext("webgl");
      setWebgl(!!gl);
      gl?.getExtension("WEBGL_lose_context")?.loseContext();
    } catch {
      setWebgl(false);
    }
    return () => q.removeEventListener("change", update);
  }, []);
  const state = override || lab.state;
  return (
    <div
      className={`scene ${compact ? "compact" : ""}`}
      role="img"
      aria-label={`Interactive ${kind} scene`}
    >
      <Boundary>
        {webgl === false ? (
          <div className="scene-fallback">
            <span>3D unavailable</span>
            <p>
              Your browser cannot create a WebGL context.
              <br />
              All manual controls remain available.
            </p>
          </div>
        ) : webgl === null ? (
          <div className="scene-fallback">Preparing scene…</div>
        ) : (
          <Canvas
            dpr={lab.quality ? [1, 1.7] : 1}
            camera={{
              position:
                kind === "world" || kind === "twin" || kind === "gesture"
                  ? [4, 3.5, 5]
                  : [0, 1, 5.9],
              fov: 40,
            }}
            gl={{ antialias: lab.quality, alpha: true }}
            onCreated={({ gl }) => {
              gl.domElement.addEventListener(
                "webglcontextlost",
                (e) => {
                  e.preventDefault();
                  setWebgl(false);
                },
                { once: true },
              );
            }}
          >
            <ambientLight intensity={1.5} />
            <directionalLight
              position={[3, 5, 4]}
              intensity={3}
              color="#e7f6de"
            />
            <pointLight position={[-3, 1, -2]} intensity={15} color="#75c9ac" />
            <Suspense fallback={null}>
              {kind === "robot" ? (
                <Robot
                  state={state}
                  hologram={overrideH ?? lab.hologram}
                  reduced={reduced}
                />
              ) : kind === "orb" ? (
                <Orb state={state} reduced={reduced} />
              ) : kind === "map" ? (
                <Globe selected={selected} onSelect={onSelect} />
              ) : kind === "analytics" ? (
                <Bars values={values} selected={selected} onSelect={onSelect} />
              ) : (
                <World
                  selected={selected}
                  onSelect={onSelect}
                  rotation={rotation}
                  twin={kind === "twin"}
                  temperature={temperature}
                />
              )}
              <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.25, 0]}>
                <circleGeometry args={[kind === "robot" ? 1.8 : 3, 64]} />
                <meshStandardMaterial
                  color="#20332b"
                  transparent
                  opacity={0.55}
                />
              </mesh>
              <gridHelper
                args={[12, 24, "#344e3d", "#25362c"]}
                position={[0, -1.26, 0]}
              />
            </Suspense>
            <OrbitControls
              enablePan={kind === "world"}
              enableZoom
              minDistance={3}
              maxDistance={10}
              minPolarAngle={0.3}
              maxPolarAngle={Math.PI / 2 + 0.15}
            />
          </Canvas>
        )}
      </Boundary>
    </div>
  );
}
