import React, { Suspense, useMemo } from 'react';
import { Canvas } from '@react-three/fiber';
import { OrbitControls, Grid, StatsGl } from '@react-three/drei';

// Convert meters to scene units (1 unit = 1 meter)
const m = (v) => Number(v || 0);

function Tank({ diameter, height, color = '#1E90FF' }) {
  const radiusTop = diameter / 2;
  const radiusBottom = diameter / 2;
  const radialSegments = 64;
  return (
    <mesh position={[0, height / 2, 0]} castShadow receiveShadow>
      <cylinderGeometry args={[radiusTop, radiusBottom, height, radialSegments]} />
      <meshStandardMaterial color={color} metalness={0.2} roughness={0.5} />
    </mesh>
  );
}

function Pit({ length, width, depth, color = '#8B4513' }) {
  return (
    <mesh position={[0, -depth / 2, 0]} receiveShadow>
      <boxGeometry args={[length, depth, width]} />
      <meshStandardMaterial color={color} opacity={0.9} transparent />
    </mesh>
  );
}

function Trench({ length, width, depth, color = '#A0522D' }) {
  return (
    <mesh position={[0, -depth / 2, 0]} receiveShadow>
      <boxGeometry args={[length, depth, width]} />
      <meshStandardMaterial color={color} opacity={0.9} transparent />
    </mesh>
  );
}

function Shaft({ diameter, depth, color = '#6B4423' }) {
  const radius = diameter / 2;
  return (
    <mesh position={[0, -depth / 2, 0]} receiveShadow>
      <cylinderGeometry args={[radius, radius, depth, 64]} />
      <meshStandardMaterial color={color} opacity={0.9} transparent />
    </mesh>
  );
}

function Ground({ size = 50 }) {
  return (
    <group>
      <mesh rotation={[-Math.PI / 2, 0, 0]} receiveShadow>
        <planeGeometry args={[size, size]} />
        <meshStandardMaterial color="#dddddd" />
      </mesh>
      <Grid infiniteGrid cellSize={1} sectionSize={5} fadeDistance={30} />
    </group>
  );
}

export default function ThreeStructureViewer({ results }) {
  const { structure, params } = useMemo(() => {
    const type = results?.recommended_structure || 'recharge_pit';
    const L = m(results?.dimensions?.length);
    const W = m(results?.dimensions?.width);
    const D = m(results?.dimensions?.depth);

    if (type === 'storage_tank') {
      // Approximate circular tank diameter from plan area (use width as diameter if provided)
      const diameter = Math.max(1, W || Math.sqrt(L * W / Math.PI) * 2 || 1.5);
      return { structure: 'tank', params: { diameter, height: D } };
    }
    if (type === 'recharge_trench') {
      return { structure: 'trench', params: { length: L, width: W, depth: D } };
    }
    if (type === 'recharge_shaft') {
      const diameter = Math.max(0.6, Math.min(L, W));
      return { structure: 'shaft', params: { diameter, depth: D } };
    }
    // Default pit
    return { structure: 'pit', params: { length: L, width: W, depth: D } };
  }, [results]);

  return (
    <Canvas shadows camera={{ position: [6, 6, 8], fov: 45 }} style={{ height: '100%', width: '100%' }}>
      <ambientLight intensity={0.6} />
      <directionalLight position={[5, 10, 5]} intensity={0.8} castShadow />
      <Suspense fallback={null}>
        <Ground />
        {structure === 'tank' && <Tank {...params} />}
        {structure === 'pit' && <Pit {...params} />}
        {structure === 'trench' && <Trench {...params} />}
        {structure === 'shaft' && <Shaft {...params} />}
      </Suspense>
      <OrbitControls makeDefault enableDamping dampingFactor={0.1} />
      <StatsGl className="stats" />
    </Canvas>
  );
}


