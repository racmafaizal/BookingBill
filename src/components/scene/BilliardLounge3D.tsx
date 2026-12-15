"use client";

import React, { useEffect, useRef, useState } from "react";
import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows, Grid, Html, OrbitControls } from "@react-three/drei";
import * as THREE from "three";
import { BilliardTable, STATUS_META } from "@/types/billiard";
import { Compass, Eye, RotateCcw, Sparkles } from "lucide-react";

type CameraPreset = "ISO" | "TOP" | "VIP";

const CAMERA_PRESETS: Record<
  CameraPreset,
  { pos: [number, number, number]; target: [number, number, number] }
> = {
  ISO: { pos: [-11, 13.5, 14.5], target: [0.5, 0, 0] },
  TOP: { pos: [0.5, 22, 0.01], target: [0.5, 0, 0] },
  VIP: { pos: [12.5, 8.5, 9.5], target: [6.4, 0, 0] },
};

const LED_COLORS = {
  AVAILABLE: "#22c55e",
  BOOKED: "#f59e0b",
  PLAYING: "#06b6d4",
  MAINTENANCE: "#64748b",
};

function CameraController({
  preset,
  presetTick,
}: {
  preset: CameraPreset;
  presetTick: number;
}) {
  const { camera } = useThree();
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const controlsRef = useRef<any>(null);
  const animRef = useRef(false);
  const goalPos = useRef(new THREE.Vector3(...CAMERA_PRESETS.ISO.pos));
  const goalTarget = useRef(new THREE.Vector3(...CAMERA_PRESETS.ISO.target));

  useEffect(() => {
    const cfg = CAMERA_PRESETS[preset];
    goalPos.current.set(...cfg.pos);
    goalTarget.current.set(...cfg.target);
    animRef.current = true;
  }, [preset, presetTick]);

  useFrame((_, delta) => {
    if (!animRef.current || !controlsRef.current) return;
    const step = Math.min(1, delta * 5.5);
    camera.position.lerp(goalPos.current, step);
    controlsRef.current.target.lerp(goalTarget.current, step);
    controlsRef.current.update();
    if (
      camera.position.distanceTo(goalPos.current) < 0.08 &&
      controlsRef.current.target.distanceTo(goalTarget.current) < 0.08
    ) {
      animRef.current = false;
    }
  });

  return (
    <OrbitControls
      ref={controlsRef}
      makeDefault
      enableDamping
      dampingFactor={0.08}
      minDistance={6}
      maxDistance={32}
      maxPolarAngle={Math.PI / 2.15}
      onStart={() => {
        animRef.current = false;
      }}
    />
  );
}

function FpsMonitor({
  onFps,
  onLowFps,
}: {
  onFps: (fps: number) => void;
  onLowFps: () => void;
}) {
  const frames = useRef(0);
  const lastTime = useRef(performance.now());
  const lowStreak = useRef(0);

  useFrame(() => {
    frames.current += 1;
    const now = performance.now();
    if (now - lastTime.current >= 1000) {
      const fps = Math.round((frames.current * 1000) / (now - lastTime.current));
      onFps(fps);
      if (fps < 20) {
        lowStreak.current += 1;
        if (lowStreak.current >= 4) {
          onLowFps();
        }
      } else {
        lowStreak.current = 0;
      }
      frames.current = 0;
      lastTime.current = now;
    }
  });
  return null;
}

function BilliardTableMesh({
  table,
  selected,
  onSelect,
}: {
  table: BilliardTable;
  selected: boolean;
  onSelect: (id: string) => void;
}) {
  const [hovered, setHovered] = useState(false);
  const ledColor = LED_COLORS[table.status];
  const feltColor =
    table.status === "MAINTENANCE"
      ? "#334155"
      : table.category === "VIP"
        ? "#0f4c5c"
        : "#0d5c3e";
  const rotRad = (table.rotation_y * Math.PI) / 180;

  return (
    <group
      position={[table.pos_x, 0, table.pos_z]}
      rotation={[0, rotRad, 0]}
      onClick={(e) => {
        e.stopPropagation();
        onSelect(table.id);
      }}
      onPointerOver={(e) => {
        e.stopPropagation();
        setHovered(true);
        document.body.style.cursor = "pointer";
      }}
      onPointerOut={() => {
        setHovered(false);
        document.body.style.cursor = "default";
      }}
    >
      {/* Selection / Hover Ring (Bitly Orange when selected) */}
      {(selected || hovered) && (
        <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
          <ringGeometry args={[1.85, 2.08, 36]} />
          <meshBasicMaterial
            color={selected ? "#ee6123" : ledColor}
            transparent
            opacity={selected ? 0.95 : 0.55}
          />
        </mesh>
      )}

      {/* Status Under-Glow Pad */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.01, 0]}>
        <planeGeometry args={[3.1, 1.85]} />
        <meshBasicMaterial color={ledColor} transparent opacity={0.16} />
      </mesh>

      {/* 4 Legs */}
      {[
        [-1.15, 0.38, -0.58],
        [1.15, 0.38, -0.58],
        [-1.15, 0.38, 0.58],
        [1.15, 0.38, 0.58],
      ].map(([x, y, z], idx) => (
        <mesh key={idx} position={[x, y, z]} castShadow>
          <boxGeometry args={[0.16, 0.76, 0.16]} />
          <meshStandardMaterial color="#0f172a" metalness={0.5} roughness={0.4} />
        </mesh>
      ))}

      {/* Cabinet Body */}
      <mesh position={[0, 0.76, 0]} castShadow receiveShadow>
        <boxGeometry args={[2.8, 0.24, 1.56]} />
        <meshStandardMaterial
          color={table.category === "VIP" ? "#1e293b" : "#16263b"}
          metalness={0.35}
          roughness={0.45}
        />
      </mesh>

      {/* Status LED Strip */}
      <mesh position={[0, 0.66, 0]}>
        <boxGeometry args={[2.84, 0.045, 1.6]} />
        <meshStandardMaterial
          color={ledColor}
          emissive={ledColor}
          emissiveIntensity={selected ? 2.0 : 1.1}
        />
      </mesh>

      {/* Felt Surface */}
      <mesh position={[0, 0.89, 0]} receiveShadow>
        <boxGeometry args={[2.52, 0.04, 1.28]} />
        <meshStandardMaterial color={feltColor} roughness={0.85} />
      </mesh>

      {/* Cushion Rails */}
      <mesh position={[0, 0.93, -0.71]} castShadow>
        <boxGeometry args={[2.82, 0.11, 0.14]} />
        <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[0, 0.93, 0.71]} castShadow>
        <boxGeometry args={[2.82, 0.11, 0.14]} />
        <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[-1.34, 0.93, 0]} castShadow>
        <boxGeometry args={[0.14, 0.11, 1.56]} />
        <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.3} />
      </mesh>
      <mesh position={[1.34, 0.93, 0]} castShadow>
        <boxGeometry args={[0.14, 0.11, 1.56]} />
        <meshStandardMaterial color="#0f172a" roughness={0.35} metalness={0.3} />
      </mesh>

      {/* 6 Pockets */}
      {[
        [-1.24, 0.92, -0.62],
        [0, 0.92, -0.64],
        [1.24, 0.92, -0.62],
        [-1.24, 0.92, 0.62],
        [0, 0.92, 0.64],
        [1.24, 0.92, 0.62],
      ].map(([x, y, z], i) => (
        <mesh key={i} position={[x, y, z]}>
          <cylinderGeometry args={[0.075, 0.075, 0.05, 12]} />
          <meshStandardMaterial color="#020617" />
        </mesh>
      ))}

      {/* Billiard Balls */}
      {table.status !== "MAINTENANCE" && (
        <group position={[0, 0.945, 0]}>
          <mesh position={[-0.7, 0, table.status === "PLAYING" ? 0.18 : 0]}>
            <sphereGeometry args={[0.04, 12, 12]} />
            <meshStandardMaterial color="#f8fafc" roughness={0.15} />
          </mesh>
          {(table.status === "PLAYING"
            ? [
                [0.45, -0.22, "#ee6123"],
                [0.82, 0.15, "#f59e0b"],
                [0.12, 0.3, "#2a5bd7"],
                [0.65, 0.02, "#111827"],
                [-0.15, -0.25, "#a855f7"],
              ]
            : [
                [0.62, 0, "#f59e0b"],
                [0.7, -0.045, "#ee6123"],
                [0.7, 0.045, "#2a5bd7"],
                [0.78, -0.09, "#22c55e"],
                [0.78, 0, "#111827"],
                [0.78, 0.09, "#a855f7"],
              ]
          ).map(([bx, bz, col], idx) => (
            <mesh key={idx} position={[bx as number, 0, bz as number]}>
              <sphereGeometry args={[0.04, 12, 12]} />
              <meshStandardMaterial color={col as string} roughness={0.2} />
            </mesh>
          ))}
        </group>
      )}

      {/* Overhead Lamp */}
      <group position={[0, 2.35, 0]}>
        <mesh>
          <boxGeometry args={[1.9, 0.07, 0.22]} />
          <meshStandardMaterial color="#031f39" metalness={0.7} roughness={0.3} />
        </mesh>
        <mesh position={[0, -0.04, 0]}>
          <boxGeometry args={[1.75, 0.02, 0.14]} />
          <meshStandardMaterial
            color={table.status === "PLAYING" ? "#e0f2fe" : ledColor}
            emissive={table.status === "PLAYING" ? "#38bdf8" : ledColor}
            emissiveIntensity={table.status === "PLAYING" ? 2.2 : 0.8}
          />
        </mesh>
      </group>

      {/* Crisp Floating Badge */}
      <Html
        position={[0, 1.55, 0]}
        center
        distanceFactor={15}
        style={{ pointerEvents: "none" }}
      >
        <div
          className={`flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-0.5 text-[11px] font-bold shadow-md transition ${
            selected
              ? "scale-110 border-[#ee6123] bg-[#ee6123] text-white"
              : "border-white/20 bg-[#031f39]/90 text-white"
          }`}
        >
          <span
            className="h-2 w-2 rounded-full"
            style={{ backgroundColor: selected ? "#ffffff" : ledColor }}
          />
          <span className="tabular-nums">{table.code}</span>
          {table.category === "VIP" && (
            <span
              className={`rounded-full px-1.5 text-[9px] font-extrabold ${
                selected ? "bg-white/25 text-white" : "bg-amber-400/20 text-amber-300"
              }`}
            >
              VIP
            </span>
          )}
        </div>
      </Html>
    </group>
  );
}

function VenueArchitecture() {
  return (
    <group>
      {/* Bitly Deep Navy Lounge Floor */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0.5, -0.01, 0]} receiveShadow>
        <planeGeometry args={[22, 18]} />
        <meshStandardMaterial color="#041b31" roughness={0.88} metalness={0.1} />
      </mesh>

      <Grid
        position={[0.5, 0.002, 0]}
        args={[22, 18]}
        cellSize={1}
        cellThickness={0.5}
        cellColor="#0f3356"
        sectionSize={4}
        sectionThickness={1}
        sectionColor="#1d4d7a"
        fadeDistance={36}
      />

      {/* VIP Lounge Floor Highlight */}
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[6.4, 0.004, 0]}>
        <planeGeometry args={[5.8, 13.6]} />
        <meshStandardMaterial color="#082744" roughness={0.8} />
      </mesh>

      {/* VIP Glass Partition */}
      <mesh position={[3.45, 1.1, 0]}>
        <boxGeometry args={[0.08, 2.2, 13.6]} />
        <meshStandardMaterial
          color="#38bdf8"
          transparent
          opacity={0.14}
          roughness={0.1}
          metalness={0.8}
        />
      </mesh>
      <mesh position={[3.45, 2.22, 0]}>
        <boxGeometry args={[0.12, 0.06, 13.6]} />
        <meshStandardMaterial color="#ee6123" emissive="#ee6123" emissiveIntensity={0.8} />
      </mesh>

      {/* Cashier / Bar Counter */}
      <group position={[-3, 0.55, -8.3]}>
        <mesh castShadow receiveShadow>
          <boxGeometry args={[9, 1.1, 1.1]} />
          <meshStandardMaterial color="#0a2d4d" roughness={0.4} metalness={0.3} />
        </mesh>
        <mesh position={[0, 0.57, 0]}>
          <boxGeometry args={[9.1, 0.06, 1.2]} />
          <meshStandardMaterial color="#1d4d7a" roughness={0.3} metalness={0.5} />
        </mesh>
        <Html position={[0, 1.15, 0]} center distanceFactor={18} style={{ pointerEvents: "none" }}>
          <div className="whitespace-nowrap rounded-full border border-white/20 bg-[#031f39]/90 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-slate-200">
            POS Kasir &amp; Bar Counter
          </div>
        </Html>
      </group>

      {/* VIP Label */}
      <Html position={[6.4, 2.55, -6.5]} center distanceFactor={18} style={{ pointerEvents: "none" }}>
        <div className="whitespace-nowrap rounded-full border border-[#ee6123]/60 bg-[#ee6123]/20 px-3 py-0.5 text-[10px] font-bold uppercase tracking-widest text-orange-200">
          VIP Private Lounge
        </div>
      </Html>
    </group>
  );
}

export function BilliardLounge3D({
  tables,
  selectedTableId,
  onSelectTable,
  onAutoFallback,
}: {
  tables: BilliardTable[];
  selectedTableId: string | null;
  onSelectTable: (id: string) => void;
  onAutoFallback: (reason: string) => void;
}) {
  const [preset, setPreset] = useState<CameraPreset>("ISO");
  const [presetTick, setPresetTick] = useState(0);
  const [fps, setFps] = useState(60);

  const activeTables = tables.filter((t) => t.is_active);
  const selectPreset = (p: CameraPreset) => {
    setPreset(p);
    setPresetTick((n) => n + 1);
  };

  return (
    <div className="relative h-full w-full overflow-hidden rounded-2xl bg-[#031f39]">
      <Canvas
        shadows
        dpr={[1, 1.5]}
        camera={{ position: CAMERA_PRESETS.ISO.pos, fov: 42, near: 0.1, far: 100 }}
        onCreated={({ gl }) => {
          const dom = gl.domElement;
          dom.addEventListener("webglcontextlost", (e) => {
            e.preventDefault();
            onAutoFallback("WebGL context terputus — dialihkan otomatis ke Denah 2D.");
          });
        }}
      >
        <color attach="background" args={["#031f39"]} />
        <fog attach="fog" args={["#031f39", 24, 54]} />

        <ambientLight intensity={0.7} />
        <directionalLight
          position={[-8, 18, 10]}
          intensity={1.2}
          castShadow
          shadow-mapSize={[1024, 1024]}
        />
        <pointLight position={[6.4, 6, 0]} intensity={1.3} color="#fed7aa" distance={18} />
        <pointLight position={[-3, 6, 0]} intensity={1.1} color="#bae6fd" distance={20} />

        <VenueArchitecture />

        {activeTables.map((table) => (
          <BilliardTableMesh
            key={table.id}
            table={table}
            selected={table.id === selectedTableId}
            onSelect={onSelectTable}
          />
        ))}

        <ContactShadows
          position={[0.5, 0.005, 0]}
          opacity={0.45}
          scale={24}
          blur={2}
          far={4}
        />

        <CameraController preset={preset} presetTick={presetTick} />
        <FpsMonitor
          onFps={setFps}
          onLowFps={() =>
            onAutoFallback("Performa WebGL < 20 FPS terdeteksi — beralih ke Denah 2D ringan.")
          }
        />
      </Canvas>

      {/* Camera Preset Pills */}
      <div className="absolute left-3.5 top-3.5 z-10 flex flex-wrap items-center gap-1 rounded-xl border border-white/15 bg-[#031f39]/85 p-1 backdrop-blur">
        {(
          [
            { id: "ISO", label: "Isometrik", icon: RotateCcw },
            { id: "TOP", label: "Top View", icon: Eye },
            { id: "VIP", label: "VIP Zone", icon: Sparkles },
          ] as const
        ).map((item) => {
          const Icon = item.icon;
          const active = preset === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => selectPreset(item.id)}
              className={`flex items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[11px] font-bold transition ${
                active
                  ? "bg-[#ee6123] text-white shadow-xs"
                  : "text-slate-300 hover:bg-white/10 hover:text-white"
              }`}
            >
              <Icon className="h-3 w-3" />
              {item.label}
            </button>
          );
        })}
      </div>

      {/* Bottom FPS & Controls Hint */}
      <div className="absolute bottom-3.5 left-3.5 z-10 flex items-center gap-3 rounded-xl border border-white/15 bg-[#031f39]/85 px-3 py-1.5 text-[11px] text-slate-300 backdrop-blur">
        <span className="flex items-center gap-1.5">
          <Compass className="h-3.5 w-3.5 text-[#ee6123]" />
          Drag putar · Scroll zoom · Klik meja untuk kelola
        </span>
        <span className="border-l border-white/15 pl-3 font-mono tabular-nums font-bold text-emerald-400">
          {fps} FPS
        </span>
      </div>
    </div>
  );
}
