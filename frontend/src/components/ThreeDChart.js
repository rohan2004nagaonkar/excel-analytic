import React, { useRef, useMemo } from 'react';
import { Canvas, useFrame } from '@react-three/fiber';
import { OrbitControls, Text } from '@react-three/drei';
import * as THREE from 'three';

const ThreeDChart = ({ chartData, chartType }) => {
  const { xAxis, yAxis, zAxis, data, title } = chartData;
  
  // Convert data points to Three.js vertices
  const points = useMemo(() => {
    return data.map(point => ({
      x: parseFloat(point[xAxis]),
      y: parseFloat(point[yAxis]),
      z: parseFloat(point[zAxis] || 0),
      label: point.label || ''
    }));
  }, [data, xAxis, yAxis, zAxis]);

  // Find data ranges for scaling
  const ranges = useMemo(() => {
    const xValues = points.map(p => p.x);
    const yValues = points.map(p => p.y);
    const zValues = points.map(p => p.z);
    
    return {
      x: { min: Math.min(...xValues), max: Math.max(...xValues) },
      y: { min: Math.min(...yValues), max: Math.max(...yValues) },
      z: { min: Math.min(...zValues), max: Math.max(...zValues) }
    };
  }, [points]);

  // Create a single geometry for all points for better performance
  const pointsGeometry = useMemo(() => {
    const geometry = new THREE.BufferGeometry();
    const positions = new Float32Array(points.length * 3);
    const colors = new Float32Array(points.length * 3);
    
    points.forEach((point, i) => {
      // Scale points to fit in -5 to 5 range
      const x = ((point.x - ranges.x.min) / (ranges.x.max - ranges.x.min || 1)) * 10 - 5;
      const y = ((point.y - ranges.y.min) / (ranges.y.max - ranges.y.min || 1)) * 10 - 5;
      const z = ((point.z - ranges.z.min) / (ranges.z.max - ranges.z.min || 1)) * 10 - 5;
      
      positions[i * 3] = x;
      positions[i * 3 + 1] = y;
      positions[i * 3 + 2] = z;
      
      // Assign colors based on z-value (or any other dimension)
      const color = new THREE.Color();
      color.setHSL((z + 5) / 10, 0.8, 0.5);
      colors[i * 3] = color.r;
      colors[i * 3 + 1] = color.g;
      colors[i * 3 + 2] = color.b;
    });
    
    geometry.setAttribute('position', new THREE.BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
    
    return geometry;
  }, [points, ranges]);

  // Axes component
  const Axes = () => {
    const length = 6;
    const arrowSize = 0.5;
    
    return (
      <group>
        {/* X axis */}
        <line>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={2}
              array={new Float32Array([0, 0, 0, length, 0, 0])}
              itemSize={3}
            />
          </bufferGeometry>
          <lineBasicMaterial color="red" linewidth={2} />
        </line>
        
        {/* Y axis */}
        <line>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={2}
              array={new Float32Array([0, 0, 0, 0, length, 0])}
              itemSize={3}
            />
          </bufferGeometry>
          <lineBasicMaterial color="green" linewidth={2} />
        </line>
        
        {/* Z axis */}
        <line>
          <bufferGeometry>
            <bufferAttribute
              attach="attributes-position"
              count={2}
              array={new Float32Array([0, 0, 0, 0, 0, length])}
              itemSize={3}
            />
          </bufferGeometry>
          <lineBasicMaterial color="blue" linewidth={2} />
        </line>
        
        {/* Axis labels */}
        <Text position={[length + 0.5, 0, 0]} fontSize={0.5} color="red">
          {xAxis}
        </Text>
        <Text position={[0, length + 0.5, 0]} fontSize={0.5} color="green">
          {yAxis}
        </Text>
        <Text position={[0, 0, length + 0.5]} fontSize={0.5} color="blue">
          {zAxis}
        </Text>
      </group>
    );
  };

  // Points component
  const Points = () => {
    const pointsRef = useRef();
    
    useFrame(({ clock }) => {
      // Add a subtle rotation animation
      if (pointsRef.current) {
        pointsRef.current.rotation.y = clock.getElapsedTime() * 0.1;
      }
    });
    
    return (
      <points ref={pointsRef}>
        <primitive object={pointsGeometry} attach="geometry" />
        <pointsMaterial 
          size={0.2} 
          vertexColors 
          sizeAttenuation={true}
        />
      </points>
    );
  };

  return (
    <div className="w-full h-[70vh] bg-gray-100 rounded-lg overflow-hidden">
      <h2 className="text-xl font-semibold mb-4 text-center">{title}</h2>
      <div className="h-full w-full">
        <Canvas camera={{ position: [10, 10, 10], fov: 50 }}>
          <ambientLight intensity={0.5} />
          <pointLight position={[10, 10, 10]} />
          <Axes />
          <Points />
          <OrbitControls 
            enableZoom={true}
            enablePan={true}
            enableRotate={true}
            zoomSpeed={0.5}
            rotateSpeed={0.5}
          />
          <gridHelper args={[20, 20]} position={[0, 0, 0]} />
        </Canvas>
      </div>
      <div className="mt-2 text-sm text-gray-600 text-center">
        Drag to rotate • Scroll to zoom • Right-click to pan
      </div>
    </div>
  );
};

export default ThreeDChart;
