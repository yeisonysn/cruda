// src/components/Interactive3DLab.tsx
// Visualizador 3D de Estudio Interactivo & Suite WebXR de CRUDA.
// Incluye selector de fondos de contraste para el escenario 3D, sincronización con Modo Oscuro,
// iluminación HDRI (RoomEnvironment), textura procedural de concreto y anclaje AR.

import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { STLLoader } from 'three/examples/jsm/loaders/STLLoader.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import {
  Camera,
  RotateCcw,
  ShoppingBag,
  MessageSquare,
  Sparkles,
  Pause,
  Play,
  Plus,
  Layers,
  Palette,
} from 'lucide-react';
import { FINISH_COLORS } from '../data/catalogData';

export interface ServerStlMatera {
  id: string;
  nombre: string;
  descripcion?: string;
  precio: number;
  color?: string;
  archivo: string;
  archivoUrl: string;
  creadoEn?: string;
}

interface Props {
  stlMateras: ServerStlMatera[];
  selectedStlUrl: string;
  onSelectStlUrl: (url: string) => void;
  onAddCustomToCart: (item: {
    name: string;
    sku: string;
    priceCop: number;
    colorHex: string;
    finishName: string;
    size: 'S' | 'M' | 'L';
    isCustomStl: boolean;
  }) => void;
  onOpenAdminModal: () => void;
  whatsappPhone?: string;
  isDarkMode?: boolean;
}

type LabMode = 'procedural-cylinder' | 'procedural-octagon' | 'procedural-cone' | 'stl-model';

interface StudioBackgroundPreset {
  id: string;
  name: string;
  swatch: string;
  gradient: string;
  isDark: boolean;
}

const STUDIO_BACKGROUNDS: StudioBackgroundPreset[] = [
  {
    id: 'light-studio',
    name: 'Estudio Claro',
    swatch: '#F2F2F2',
    gradient: 'radial-gradient(circle at 50% 52%, #FFFFFF 0%, #F2F2F2 56%, #E2E2DD 100%)',
    isDark: false,
  },
  {
    id: 'warm-sand',
    name: 'Arena Caliza',
    swatch: '#E8E0D2',
    gradient: 'radial-gradient(circle at 50% 52%, #FAF6EE 0%, #EAE2D3 56%, #D8CEBC 100%)',
    isDark: false,
  },
  {
    id: 'petrol-slate',
    name: 'Pizarra Petróleo',
    swatch: '#172A38',
    gradient: 'radial-gradient(circle at 50% 50%, #263F52 0%, #172A38 58%, #0E1A24 100%)',
    isDark: true,
  },
  {
    id: 'dark-carbon',
    name: 'Carbón Brutalista',
    swatch: '#161818',
    gradient: 'radial-gradient(circle at 50% 50%, #282B2B 0%, #161818 58%, #0C0D0D 100%)',
    isDark: true,
  },
  {
    id: 'botanical-sage',
    name: 'Bosque Botánico',
    swatch: '#1F2A22',
    gradient: 'radial-gradient(circle at 50% 50%, #314035 0%, #1F2A22 58%, #131A15 100%)',
    isDark: true,
  },
];

const SCALE_SPECS: Record<'S' | 'M' | 'L', { dimensions: string; weight: string; multiplier: number }> = {
  S: { dimensions: 'Ø 18 × H 20 cm', weight: '3.5 kg', multiplier: 0.8 },
  M: { dimensions: 'Ø 26 × H 30 cm', weight: '8.2 kg', multiplier: 1.0 },
  L: { dimensions: 'Ø 34 × H 40 cm', weight: '14.5 kg', multiplier: 1.45 },
};

/**Determina si un color HEX es oscuro por luminancia relativa */
function isHexDark(hex: string): boolean {
  const clean = hex.replace('#', '');
  if (clean.length !== 6) return false;
  const r = parseInt(clean.slice(0, 2), 16);
  const g = parseInt(clean.slice(2, 4), 16);
  const b = parseInt(clean.slice(4, 6), 16);
  const luminance = (0.299 * r + 0.587 * g + 0.114 * b) / 255;
  return luminance < 0.5;
}

/** Genera texturas procedurales de microporosidad mineral para concreto arquitectónico. */
function createConcreteTextures(): { bumpMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture } {
  const size = 256;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext('2d');

  if (bCtx && rCtx) {
    const bImg = bCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);

    for (let i = 0; i < bImg.data.length; i += 4) {
      const grain = Math.random();
      const pore = grain < 0.04 ? 95 : 185 + Math.floor((grain - 0.5) * 42);
      const rough = 195 + Math.floor((grain - 0.5) * 50);

      bImg.data[i] = pore;
      bImg.data[i + 1] = pore;
      bImg.data[i + 2] = pore;
      bImg.data[i + 3] = 255;

      rImg.data[i] = rough;
      rImg.data[i + 1] = rough;
      rImg.data[i + 2] = rough;
      rImg.data[i + 3] = 255;
    }

    bCtx.putImageData(bImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
  }

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(3, 3);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(3, 3);

  return { bumpMap, roughnessMap };
}

export const Interactive3DLab: React.FC<Props> = ({
  stlMateras,
  selectedStlUrl,
  onSelectStlUrl,
  onAddCustomToCart,
  onOpenAdminModal,
  whatsappPhone = '573108204522',
  isDarkMode = false,
}) => {
  const [labMode, setLabMode] = useState<LabMode>(stlMateras.length > 0 ? 'stl-model' : 'procedural-cylinder');
  const [userPickedMode, setUserPickedMode] = useState<boolean>(false);
  const [activeColor, setActiveColor] = useState<string>(FINISH_COLORS[1]?.hex || '#E6E4DD');
  const [activeFinishName, setActiveFinishName] = useState<string>(FINISH_COLORS[1]?.name || 'Blanco Mineral Calizo');
  const [selectedScale, setSelectedScale] = useState<'S' | 'M' | 'L'>('M');
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [isLoadingStl, setIsLoadingStl] = useState<boolean>(false);
  const [arActive, setArActive] = useState<boolean>(false);
  const [arGuide, setArGuide] = useState<string>('Apunta al suelo para detectar superficies y toca para anclar la matera');
  const [arFeedback, setArFeedback] = useState<string | null>(null);

  // Estado del fondo de contraste del estudio 3D
  const [bgPresetId, setBgPresetId] = useState<string>(isDarkMode ? 'petrol-slate' : 'light-studio');
  const [customBgHex, setCustomBgHex] = useState<string>('#2C3B42');

  // Sincronizar con el toggle global de modo oscuro cuando el usuario lo cambia en el header
  useEffect(() => {
    setBgPresetId(isDarkMode ? 'petrol-slate' : 'light-studio');
  }, [isDarkMode]);

  const activeBgPreset = STUDIO_BACKGROUNDS.find((b) => b.id === bgPresetId);
  const isStageDark = bgPresetId === 'custom' ? isHexDark(customBgHex) : Boolean(activeBgPreset?.isDark);
  const stageBackgroundStyle =
    bgPresetId === 'custom'
      ? {
          backgroundColor: customBgHex,
          backgroundImage: `radial-gradient(circle at 50% 50%, rgba(255,255,255,0.12) 0%, ${customBgHex} 68%)`,
        }
      : {
          backgroundColor: activeBgPreset?.swatch || '#F2F2F2',
          backgroundImage: activeBgPreset?.gradient,
        };

  const canvasRef = useRef<HTMLCanvasElement>(null);
  const threeRef = useRef<{
    renderer?: THREE.WebGLRenderer;
    scene?: THREE.Scene;
    camera?: THREE.PerspectiveCamera;
    controls?: OrbitControls;
    previewGroup?: THREE.Group;
    arGroup?: THREE.Group;
    reticle?: THREE.Mesh;
    contactShadow?: THREE.Mesh;
    concreteTextures?: { bumpMap: THREE.CanvasTexture; roughnessMap: THREE.CanvasTexture };
    hitTestSource?: any;
    xrSession?: any;
    placedAnchor?: any;
    currentGeometry?: THREE.BufferGeometry;
    currentMesh?: THREE.Mesh;
  }>({});

  // Cambiar automáticamente a modo STL cuando carguen los modelos del servidor si el usuario no eligió otro
  useEffect(() => {
    if (!userPickedMode && stlMateras.length > 0 && selectedStlUrl) {
      setLabMode('stl-model');
    }
  }, [stlMateras, selectedStlUrl, userPickedMode]);

  const createProceduralGeometry = (mode: LabMode): THREE.BufferGeometry => {
    if (mode === 'procedural-octagon') {
      const geo = new THREE.CylinderGeometry(0.16, 0.13, 0.32, 8);
      geo.computeVertexNormals();
      geo.translate(0, 0.16, 0);
      return geo;
    }
    if (mode === 'procedural-cone') {
      const geo = new THREE.CylinderGeometry(0.18, 0.11, 0.34, 48);
      geo.computeVertexNormals();
      geo.translate(0, 0.17, 0);
      return geo;
    }
    const geo = new THREE.CylinderGeometry(0.15, 0.15, 0.35, 64);
    geo.computeVertexNormals();
    geo.translate(0, 0.175, 0);
    return geo;
  };

  // Inicialización de Three.js con iluminación HDRI de estudio y sombras suaves
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(42, 1, 0.01, 30);
    camera.position.set(0.32, 0.36, 0.78);

    const renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
      powerPreference: 'high-performance',
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.xr.enabled = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    scene.environmentIntensity = 0.65;

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.maxDistance = 1.9;
    controls.minDistance = 0.42;
    controls.maxPolarAngle = Math.PI / 2 - 0.02;
    controls.minPolarAngle = 0.25;
    controls.target.set(0, 0.15, 0);
    controls.autoRotate = autoRotate;
    controls.autoRotateSpeed = 1.05;

    const keyLight = new THREE.DirectionalLight(0xfffaf2, 1.85);
    keyLight.position.set(1.8, 3.2, 2.0);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 1024;
    keyLight.shadow.mapSize.height = 1024;
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 8;
    const d = 0.6;
    keyLight.shadow.camera.left = -d;
    keyLight.shadow.camera.right = d;
    keyLight.shadow.camera.top = d;
    keyLight.shadow.camera.bottom = -d;
    keyLight.shadow.bias = -0.0005;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xdce6ee, 0.95);
    rimLight.position.set(-2.2, 1.8, -1.8);
    scene.add(rimLight);

    const previewGroup = new THREE.Group();
    scene.add(previewGroup);

    const arGroup = new THREE.Group();
    scene.add(arGroup);

    const shadowPlaneGeo = new THREE.PlaneGeometry(2.5, 2.5);
    const shadowPlaneMat = new THREE.ShadowMaterial({ opacity: 0.18 });
    const shadowPlane = new THREE.Mesh(shadowPlaneGeo, shadowPlaneMat);
    shadowPlane.rotation.x = -Math.PI / 2;
    shadowPlane.position.y = -0.001;
    shadowPlane.receiveShadow = true;
    previewGroup.add(shadowPlane);

    const contactGeo = new THREE.PlaneGeometry(0.55, 0.55);
    const shadowCanvas = document.createElement('canvas');
    shadowCanvas.width = 128;
    shadowCanvas.height = 128;
    const ctx = shadowCanvas.getContext('2d');
    if (ctx) {
      const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
      grad.addColorStop(0, 'rgba(10, 16, 22, 0.42)');
      grad.addColorStop(0.5, 'rgba(10, 16, 22, 0.15)');
      grad.addColorStop(1, 'rgba(10, 16, 22, 0)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, 128, 128);
    }
    const contactTex = new THREE.CanvasTexture(shadowCanvas);
    const contactMat = new THREE.MeshBasicMaterial({ map: contactTex, transparent: true, depthWrite: false });
    const contactShadow = new THREE.Mesh(contactGeo, contactMat);
    contactShadow.rotation.x = -Math.PI / 2;
    contactShadow.position.y = -0.0005;
    previewGroup.add(contactShadow);

    const reticleGeo = new THREE.RingGeometry(0.09, 0.11, 32).rotateX(-Math.PI / 2);
    const reticleMat = new THREE.MeshBasicMaterial({ color: 0xb6a17e, side: THREE.DoubleSide });
    const reticle = new THREE.Mesh(reticleGeo, reticleMat);
    reticle.matrixAutoUpdate = false;
    reticle.visible = false;
    scene.add(reticle);

    const concreteTextures = createConcreteTextures();

    threeRef.current = {
      renderer,
      scene,
      camera,
      controls,
      previewGroup,
      arGroup,
      reticle,
      contactShadow,
      concreteTextures,
    };

    const resizeObserver = new ResizeObserver(() => {
      if (!canvas) return;
      const w = canvas.clientWidth || 600;
      const h = canvas.clientHeight || 480;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    });
    resizeObserver.observe(canvas);

    renderer.setAnimationLoop((_timestamp: number, frame?: any) => {
      if (arActive && frame) {
        const refSpace = renderer.xr.getReferenceSpace();
        if (threeRef.current.hitTestSource) {
          const hitTestResults = frame.getHitTestResults(threeRef.current.hitTestSource);
          if (hitTestResults.length > 0) {
            const hit = hitTestResults[0];
            const pose = hit.getPose(refSpace);
            if (pose) {
              reticle.visible = true;
              reticle.matrix.fromArray(pose.transform.matrix);
            }
          } else {
            reticle.visible = false;
          }
        }
        if (threeRef.current.placedAnchor?.userData?.anchor) {
          const anchorPose = frame.getPose(threeRef.current.placedAnchor.userData.anchor.anchorSpace, refSpace);
          if (anchorPose) {
            threeRef.current.placedAnchor.matrix.fromArray(anchorPose.transform.matrix);
          }
        }
      } else {
        controls.update();
      }
      renderer.render(scene, camera);
    });

    return () => {
      resizeObserver.disconnect();
      renderer.setAnimationLoop(null);
      controls.dispose();

      const disposeHierarchy = (group: THREE.Object3D) => {
        group.traverse((obj) => {
          const mesh = obj as THREE.Mesh;
          if (mesh.isMesh) {
            mesh.geometry?.dispose();
            if (Array.isArray(mesh.material)) {
              mesh.material.forEach((m) => m.dispose());
            } else {
              mesh.material?.dispose();
            }
          }
        });
      };

      disposeHierarchy(previewGroup);
      disposeHierarchy(arGroup);
      reticleGeo.dispose();
      reticleMat.dispose();
      shadowPlaneGeo.dispose();
      shadowPlaneMat.dispose();
      contactGeo.dispose();
      contactMat.dispose();
      contactTex.dispose();
      concreteTextures.bumpMap.dispose();
      concreteTextures.roughnessMap.dispose();
      envTarget.dispose();
      roomEnv.dispose();
      pmremGenerator.dispose();
      renderer.dispose();
    };
  }, [arActive]);

  useEffect(() => {
    if (threeRef.current.controls) {
      threeRef.current.controls.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  useEffect(() => {
    const { previewGroup, concreteTextures, contactShadow } = threeRef.current;
    if (!previewGroup) return;

    const mountGeometry = (geometry: THREE.BufferGeometry) => {
      threeRef.current.currentGeometry = geometry;

      const meshesToRemove = previewGroup.children.filter(
        (child) => child.type === 'Mesh' && child.userData?.isPlanterMesh
      );
      meshesToRemove.forEach((m) => {
        const mesh = m as THREE.Mesh;
        mesh.geometry?.dispose();
        if (Array.isArray(mesh.material)) {
          mesh.material.forEach((mat) => mat.dispose());
        } else {
          mesh.material?.dispose();
        }
        previewGroup.remove(mesh);
      });

      const mat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(activeColor),
        roughness: 0.88,
        metalness: 0.04,
        bumpMap: concreteTextures?.bumpMap || null,
        bumpScale: 0.0022,
        roughnessMap: concreteTextures?.roughnessMap || null,
      });

      const mesh = new THREE.Mesh(geometry, mat);
      mesh.userData.isPlanterMesh = true;
      mesh.castShadow = true;
      mesh.receiveShadow = true;

      const scaleFactor = selectedScale === 'S' ? 0.82 : selectedScale === 'L' ? 1.22 : 1.0;
      mesh.scale.setScalar(scaleFactor);

      geometry.computeBoundingBox();
      if (contactShadow && geometry.boundingBox) {
        const bSize = new THREE.Vector3();
        geometry.boundingBox.getSize(bSize);
        const footprint = Math.max(bSize.x, bSize.z, 0.2) * 1.45 * scaleFactor;
        contactShadow.scale.set(footprint / 0.55, footprint / 0.55, 1);
      }

      previewGroup.add(mesh);
      threeRef.current.currentMesh = mesh;
      setIsLoadingStl(false);
    };

    if (labMode === 'stl-model' && selectedStlUrl) {
      setIsLoadingStl(true);
      const loader = new STLLoader();
      loader.load(
        selectedStlUrl,
        (geometry) => {
          geometry.computeVertexNormals();
          geometry.center();
          const box = new THREE.Box3().setFromBufferAttribute(geometry.attributes.position as THREE.BufferAttribute);
          const size = new THREE.Vector3();
          box.getSize(size);
          const maxDim = Math.max(size.x, size.y, size.z, 0.001);
          const scale = 0.32 / maxDim;
          geometry.scale(scale, scale, scale);
          geometry.computeBoundingBox();
          if (geometry.boundingBox) {
            geometry.translate(0, -geometry.boundingBox.min.y, 0);
          }
          mountGeometry(geometry);
        },
        undefined,
        () => {
          mountGeometry(createProceduralGeometry('procedural-cylinder'));
        }
      );
    } else {
      mountGeometry(createProceduralGeometry(labMode));
    }
  }, [labMode, selectedStlUrl]);

  useEffect(() => {
    const mesh = threeRef.current.currentMesh;
    const contactShadow = threeRef.current.contactShadow;
    if (!mesh) return;
    const mat = mesh.material as THREE.MeshStandardMaterial;
    mat.color.set(activeColor);
    const scaleFactor = selectedScale === 'S' ? 0.82 : selectedScale === 'L' ? 1.22 : 1.0;
    mesh.scale.setScalar(scaleFactor);

    if (contactShadow && threeRef.current.currentGeometry?.boundingBox) {
      const bSize = new THREE.Vector3();
      threeRef.current.currentGeometry.boundingBox.getSize(bSize);
      const footprint = Math.max(bSize.x, bSize.z, 0.2) * 1.45 * scaleFactor;
      contactShadow.scale.set(footprint / 0.55, footprint / 0.55, 1);
    }
  }, [activeColor, selectedScale]);

  const startWebXR = async () => {
    setArFeedback(null);
    const nav = navigator as any;
    if (!nav.xr) {
      setArFeedback(
        'La Realidad Aumentada requiere Google Chrome en Android (con soporte ARCore) bajo conexión HTTPS. En este dispositivo puedes rotar e inspeccionar libremente el modelo 3D.'
      );
      return;
    }

    try {
      const session = await nav.xr.requestSession('immersive-ar', {
        requiredFeatures: ['hit-test'],
        optionalFeatures: ['anchors', 'local-floor', 'dom-overlay'],
        domOverlay: { root: document.getElementById('cruda-ar-dom-overlay') },
      });

      const { renderer, previewGroup, arGroup, reticle, concreteTextures } = threeRef.current;
      if (!renderer) return;

      renderer.xr.setReferenceSpaceType('local');
      await renderer.xr.setSession(session);
      threeRef.current.xrSession = session;

      if (previewGroup) previewGroup.visible = false;
      if (arGroup) {
        arGroup.visible = true;
        arGroup.clear();
      }

      const viewerSpace = await session.requestReferenceSpace('viewer');
      threeRef.current.hitTestSource = await session.requestHitTestSource({ space: viewerSpace });

      session.addEventListener('select', async (event: any) => {
        if (!reticle || !reticle.visible || !threeRef.current.currentGeometry) return;

        const frame = event.frame;
        const refSpace = renderer.xr.getReferenceSpace();

        const mat = new THREE.MeshStandardMaterial({
          color: new THREE.Color(activeColor),
          roughness: 0.88,
          metalness: 0.04,
          bumpMap: concreteTextures?.bumpMap || null,
          bumpScale: 0.0022,
        });
        const model = new THREE.Mesh(threeRef.current.currentGeometry, mat);

        const pos = new THREE.Vector3();
        const quat = new THREE.Quaternion();
        const sc = new THREE.Vector3();
        reticle.matrix.decompose(pos, quat, sc);

        model.position.copy(pos);
        model.quaternion.copy(quat);

        if (frame && 'createAnchor' in frame) {
          try {
            const transform = new (window as any).XRRigidTransform(
              { x: pos.x, y: pos.y, z: pos.z },
              { x: quat.x, y: quat.y, z: quat.z, w: quat.w }
            );
            const anchor = await frame.createAnchor(transform, refSpace);
            model.userData.anchor = anchor;
          } catch (e) {
            console.warn('createAnchor omitido:', e);
          }
        }

        if (arGroup) {
          arGroup.clear();
          arGroup.add(model);
          threeRef.current.placedAnchor = model;
        }

        reticle.visible = false;
        setArGuide('Matera anclada en el espacio. Camina a su alrededor o toca nuevamente para reubicarla.');
      });

      session.addEventListener('end', () => {
        setArActive(false);
        threeRef.current.xrSession = null;
        threeRef.current.hitTestSource = null;
        if (previewGroup) previewGroup.visible = true;
        if (arGroup) arGroup.visible = false;
        if (reticle) reticle.visible = false;
        setArGuide('Apunta al suelo para detectar superficies y toca para anclar la matera');
      });

      setArActive(true);
    } catch (err: any) {
      setArFeedback(`No fue posible iniciar la sesión AR: ${err.message || 'Dispositivo no compatible'}`);
    }
  };

  const exitWebXR = () => {
    if (threeRef.current.xrSession) {
      threeRef.current.xrSession.end();
    }
  };

  const selectedStlObj = stlMateras.find((m) => m.archivoUrl === selectedStlUrl);
  const currentBasePrice =
    labMode === 'stl-model' && selectedStlObj && selectedStlObj.precio > 0
      ? selectedStlObj.precio
      : labMode === 'procedural-octagon'
      ? 235000
      : labMode === 'procedural-cone'
      ? 290000
      : 185000;

  const computedPrice = Math.round((currentBasePrice * SCALE_SPECS[selectedScale].multiplier) / 1000) * 1000;

  const activeModelTitle =
    labMode === 'stl-model' && selectedStlObj
      ? selectedStlObj.nombre
      : labMode === 'procedural-octagon'
      ? 'Prisma Octagonal'
      : labMode === 'procedural-cone'
      ? 'Cono Truncado'
      : 'Cilindro Puro';

  const activeModelCode =
    labMode === 'stl-model' && selectedStlObj
      ? `STL-${selectedStlObj.id.slice(-4).toUpperCase()}`
      : labMode === 'procedural-octagon'
      ? 'CR-002'
      : labMode === 'procedural-cone'
      ? 'CR-003'
      : 'CR-001';

  const activeModelDescription =
    labMode === 'stl-model' && selectedStlObj?.descripcion
      ? selectedStlObj.descripcion
      : 'Pieza arquitectónica vaciada en concreto UHPC pigmentado en masa, con sellado hidrófugo mate y drenaje integrado.';

  const handleOrderWhatsApp = () => {
    const text = `Hola CRUDA, estoy interesado en adquirir/cotizar esta pieza del Estudio 3D:
• Modelo: ${activeModelTitle} (${activeModelCode})
• Acabado: ${activeFinishName} (${activeColor})
• Escala: ${selectedScale} (${SCALE_SPECS[selectedScale].dimensions})
• Precio estimado: $${computedPrice.toLocaleString('es-CO')} COP
¿Podrían confirmarme disponibilidad y tiempo de entrega?`;
    window.open(`https://wa.me/${whatsappPhone}?text=${encodeURIComponent(text)}`, '_blank');
  };

  // Clases adaptativas según si el fondo seleccionado en el visor 3D es claro u oscuro
  const headingText = isStageDark ? 'text-[#F5F5F0]' : 'text-[#172A38]';
  const subText = isStageDark ? 'text-[#B4C0C8]' : 'text-[#4A555E]';
  const mutedText = isStageDark ? 'text-[#8FA0AB]' : 'text-[#6B7780]';
  const dividerBorder = isStageDark ? 'border-white/15' : 'border-[#DCDCD6]';

  return (
    <section
      id="visualizador-3d"
      className={`py-20 sm:py-24 transition-colors duration-500 border-y ${
        isStageDark ? 'border-white/10 text-[#F5F5F0]' : 'border-[#E2E2DE] text-[#172A38]'
      }`}
      style={stageBackgroundStyle}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Encabezado limpio + Selector de Fondo de Contraste */}
        <div className="flex flex-col items-center text-center max-w-3xl mx-auto mb-10 sm:mb-14">
          <div className={`inline-flex items-center gap-2 font-mono text-[10px] uppercase tracking-[0.25em] ${mutedText} mb-3`}>
            <Sparkles className="w-3.5 h-3.5 text-[#D95D24]" aria-hidden="true" />
            <span>Estudio 3D en Tiempo Real · Catálogo STL</span>
          </div>
          <h2 className={`font-serif text-3xl sm:text-5xl tracking-tight ${headingText}`}>
            MATERAS <span className={`font-light ${mutedText}`}>Adaptadas a tu espacio</span>
          </h2>

          {/* Barra de Selección de Fondo para dar Contraste */}
          <div
            className={`mt-6 inline-flex flex-wrap items-center justify-center gap-2 px-4 py-2 rounded-full border backdrop-blur-md transition-colors ${
              isStageDark
                ? 'bg-black/30 border-white/15 text-[#E5ECEF]'
                : 'bg-white/80 border-[#D4D4CE] text-[#172A38] shadow-sm'
            }`}
          >
            <span className="inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-wider mr-1">
              <Palette className="w-3.5 h-3.5 text-[#D95D24]" />
              <span>Fondo de contraste:</span>
            </span>

            {STUDIO_BACKGROUNDS.map((bg) => {
              const isSelected = bgPresetId === bg.id;
              return (
                <button
                  key={bg.id}
                  type="button"
                  onClick={() => setBgPresetId(bg.id)}
                  title={`Fondo: ${bg.name}`}
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono text-[10px] transition-all border ${
                    isSelected
                      ? isStageDark
                        ? 'border-white bg-white/15 text-white font-semibold'
                        : 'border-[#172A38] bg-[#172A38] text-white font-semibold'
                      : isStageDark
                      ? 'border-white/15 hover:border-white/40 text-[#C4CFD6]'
                      : 'border-[#DCDCD6] hover:border-[#172A38]/50 text-[#4A555E]'
                  }`}
                >
                  <span
                    className="w-3 h-3 rounded-full border border-black/20 shrink-0"
                    style={{ backgroundColor: bg.swatch }}
                  />
                  <span className="hidden sm:inline">{bg.name}</span>
                </button>
              );
            })}

            {/* Selector de color libre de fondo */}
            <label
              title="Elegir color de fondo personalizado"
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full font-mono text-[10px] cursor-pointer border transition-all ${
                bgPresetId === 'custom'
                  ? isStageDark
                    ? 'border-white bg-white/15 text-white font-semibold'
                    : 'border-[#172A38] bg-[#172A38] text-white font-semibold'
                  : isStageDark
                  ? 'border-white/15 hover:border-white/40 text-[#C4CFD6]'
                  : 'border-[#DCDCD6] hover:border-[#172A38]/50 text-[#4A555E]'
              }`}
            >
              <input
                type="color"
                value={customBgHex}
                onChange={(e) => {
                  setCustomBgHex(e.target.value);
                  setBgPresetId('custom');
                }}
                className="w-3.5 h-3.5 rounded-full border-0 p-0 bg-transparent cursor-pointer"
              />
              <span>Libre</span>
            </label>
          </div>
        </div>

        {/* Composición en 3 columnas (Especificaciones | Visor 3D Flotante | Selector STL y Pigmentos) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-6 items-center">
          {/* COLUMNA IZQUIERDA: Ficha Técnica y Escala (3 cols) */}
          <div className="lg:col-span-3 space-y-6 order-2 lg:order-1">
            <div>
              <span className={`font-mono text-[10px] uppercase tracking-[0.22em] ${mutedText} block mb-1`}>
                {activeModelCode}
              </span>
              <h3 className={`font-serif text-3xl sm:text-4xl font-bold leading-tight ${headingText}`}>
                {activeModelTitle}
              </h3>
              <p className={`mt-3 text-xs sm:text-sm leading-relaxed font-light ${subText}`}>
                {activeModelDescription}
              </p>
            </div>

            {/* Especificaciones apiladas estilo ficha industrial */}
            <div className={`space-y-3 pt-4 border-t ${dividerBorder} text-xs`}>
              <div className="flex items-baseline justify-between gap-2">
                <span className={`${mutedText} font-medium`}>Material</span>
                <span className={`font-mono font-semibold ${headingText}`}>Concreto UHPC (&gt;65 MPa)</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className={`${mutedText} font-medium`}>Dimensiones</span>
                <span className={`font-mono font-semibold ${headingText}`}>{SCALE_SPECS[selectedScale].dimensions}</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className={`${mutedText} font-medium`}>Peso estimado</span>
                <span className={`font-mono font-semibold ${headingText}`}>{SCALE_SPECS[selectedScale].weight}</span>
              </div>
              <div className="flex items-baseline justify-between gap-2">
                <span className={`${mutedText} font-medium`}>Drenaje</span>
                <span className={`font-mono font-semibold ${headingText}`}>Orificio + tapón goma</span>
              </div>
            </div>

            {/* Selector de Escala S / M / L */}
            <div className="pt-2">
              <span className={`block font-mono text-[10px] uppercase tracking-widest ${mutedText} mb-2`}>
                Escala de fabricación
              </span>
              <div className="grid grid-cols-3 gap-2">
                {(['S', 'M', 'L'] as const).map((sz) => (
                  <button
                    key={sz}
                    type="button"
                    onClick={() => setSelectedScale(sz)}
                    className={`py-2 px-3 font-mono text-xs uppercase transition-all border ${
                      selectedScale === sz
                        ? isStageDark
                          ? 'border-white bg-white text-[#172A38] font-bold shadow-sm'
                          : 'border-[#172A38] bg-[#172A38] text-white font-bold shadow-sm'
                        : isStageDark
                        ? 'border-white/20 bg-white/5 text-[#C4CFD6] hover:border-white'
                        : 'border-[#D4D4CE] bg-white/70 text-[#4A555E] hover:border-[#172A38]'
                    }`}
                  >
                    {sz}
                  </button>
                ))}
              </div>
            </div>

            {/* Precio estimado */}
            <div className={`pt-4 border-t ${dividerBorder}`}>
              <span className={`block font-mono text-[10px] uppercase tracking-widest ${mutedText}`}>
                Precio estimado
              </span>
              <div className={`mt-1 font-serif text-3xl font-bold ${headingText}`}>
                ${computedPrice.toLocaleString('es-CO')}{' '}
                <span className={`text-xs font-mono font-normal ${mutedText}`}>COP</span>
              </div>
            </div>
          </div>

          {/* COLUMNA CENTRO: Visor 3D Flotante de Estudio (6 cols) */}
          <div className="lg:col-span-6 relative flex flex-col items-center order-1 lg:order-2">
            <div className="relative w-full h-[380px] sm:h-[480px] lg:h-[520px]">
              <canvas
                ref={canvasRef}
                className="w-full h-full block cursor-grab active:cursor-grabbing"
              />

              {isLoadingStl && (
                <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                  <span className="px-4 py-2 bg-white/90 backdrop-blur border border-[#DCDCD6] font-mono text-[11px] uppercase tracking-widest text-[#172A38] shadow-sm">
                    Cargando geometría .STL…
                  </span>
                </div>
              )}

              {/* Controles flotantes minimalistas */}
              <div
                className={`absolute bottom-3 left-1/2 -translate-x-1/2 flex items-center gap-2 backdrop-blur-md px-3 py-1.5 rounded-full border shadow-sm ${
                  isStageDark
                    ? 'bg-black/45 border-white/20 text-white'
                    : 'bg-white/85 border-[#DCDCD6] text-[#172A38]'
                }`}
              >
                <button
                  type="button"
                  onClick={() => setAutoRotate((prev) => !prev)}
                  title={autoRotate ? 'Pausar rotación' : 'Activar rotación 360°'}
                  className={`p-1.5 rounded-full transition-colors ${
                    isStageDark ? 'text-white/80 hover:text-white hover:bg-white/10' : 'text-[#4A555E] hover:text-[#172A38] hover:bg-[#F2F2F2]'
                  }`}
                  aria-label={autoRotate ? 'Pausar rotación' : 'Activar rotación 360°'}
                >
                  {autoRotate ? <Pause className="w-3.5 h-3.5" /> : <Play className="w-3.5 h-3.5" />}
                </button>

                <button
                  type="button"
                  onClick={() => {
                    const camera = threeRef.current.camera;
                    const controls = threeRef.current.controls;
                    if (camera && controls) {
                      camera.position.set(0.32, 0.36, 0.78);
                      controls.target.set(0, 0.15, 0);
                      controls.update();
                    }
                  }}
                  title="Restablecer vista"
                  className={`p-1.5 rounded-full transition-colors ${
                    isStageDark ? 'text-white/80 hover:text-white hover:bg-white/10' : 'text-[#4A555E] hover:text-[#172A38] hover:bg-[#F2F2F2]'
                  }`}
                  aria-label="Restablecer posición de cámara"
                >
                  <RotateCcw className="w-3.5 h-3.5" />
                </button>

                <span className={`h-3.5 w-px ${isStageDark ? 'bg-white/20' : 'bg-[#DCDCD6]'}`} aria-hidden="true" />

                <button
                  type="button"
                  onClick={startWebXR}
                  className={`px-3 py-1 rounded-full font-mono text-[10px] uppercase tracking-wider font-semibold flex items-center gap-1.5 transition-colors ${
                    isStageDark
                      ? 'bg-[#D95D24] hover:bg-[#BF4E1B] text-white'
                      : 'bg-[#172A38] hover:bg-[#2C3B42] text-white'
                  }`}
                >
                  <Camera className="w-3 h-3" aria-hidden="true" />
                  <span>Ver en AR</span>
                </button>
              </div>
            </div>

            <p className={`mt-2 text-center text-[11px] italic ${mutedText}`}>
              *Arrastra 360° para inspeccionar el relieve. Cambia el fondo arriba para contrastar tonos claros u oscuros.
            </p>
          </div>

          {/* COLUMNA DERECHA: Selector de Modelos .STL y Pigmentos (3 cols) */}
          <div className="lg:col-span-3 space-y-6 order-3">
            {/* 1. Selector de Modelos .STL subidos */}
            <div>
              <div className="flex items-center justify-between mb-2.5">
                <span className={`font-mono text-[10px] uppercase tracking-[0.2em] ${mutedText} flex items-center gap-1.5`}>
                  <Layers className={`w-3.5 h-3.5 ${headingText}`} />
                  Modelos .STL ({stlMateras.length})
                </span>
                <button
                  type="button"
                  onClick={onOpenAdminModal}
                  className="font-mono text-[10px] text-[#D95D24] hover:underline font-semibold flex items-center gap-0.5"
                >
                  <Plus className="w-3 h-3" />
                  Subir STL
                </button>
              </div>

              <div className="space-y-1.5 max-h-44 overflow-y-auto pr-1">
                {stlMateras.map((m) => {
                  const isActive = labMode === 'stl-model' && selectedStlUrl === m.archivoUrl;
                  return (
                    <button
                      key={m.id}
                      type="button"
                      onClick={() => {
                        setUserPickedMode(true);
                        setLabMode('stl-model');
                        onSelectStlUrl(m.archivoUrl);
                      }}
                      className={`w-full text-left py-2 px-3 border-l-2 transition-all flex items-center justify-between gap-2 ${
                        isActive
                          ? isStageDark
                            ? 'border-[#D95D24] bg-white/10 text-white font-semibold'
                            : 'border-[#172A38] bg-white shadow-sm text-[#172A38] font-semibold'
                          : isStageDark
                          ? 'border-transparent hover:border-white/40 text-[#B4C0C8] hover:text-white hover:bg-white/5'
                          : 'border-transparent hover:border-[#B8C0C5] text-[#5C6B73] hover:text-[#172A38] hover:bg-white/50'
                      }`}
                    >
                      <span className="text-xs truncate">{m.nombre}</span>
                      <span className={`font-mono text-[10px] shrink-0 ${mutedText}`}>
                        ${Math.round(m.precio / 1000)}k
                      </span>
                    </button>
                  );
                })}

                {[
                  { id: 'procedural-cylinder' as const, label: 'Cilindro Puro (Base)' },
                  { id: 'procedural-octagon' as const, label: 'Prisma Octagonal (Base)' },
                  { id: 'procedural-cone' as const, label: 'Cono Truncado (Base)' },
                ].map((proc) => {
                  const isActive = labMode === proc.id;
                  return (
                    <button
                      key={proc.id}
                      type="button"
                      onClick={() => {
                        setUserPickedMode(true);
                        setLabMode(proc.id);
                      }}
                      className={`w-full text-left py-1.5 px-3 border-l-2 transition-all text-xs ${
                        isActive
                          ? isStageDark
                            ? 'border-[#D95D24] bg-white/10 text-white font-semibold'
                            : 'border-[#172A38] bg-white shadow-sm text-[#172A38] font-semibold'
                          : isStageDark
                          ? 'border-transparent hover:border-white/40 text-[#B4C0C8] hover:text-white hover:bg-white/5'
                          : 'border-transparent hover:border-[#B8C0C5] text-[#6B7780] hover:text-[#172A38] hover:bg-white/50'
                      }`}
                    >
                      {proc.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Selector vertical de pigmentos estilo Patriot */}
            <div className={`pt-4 border-t ${dividerBorder}`}>
              <span className={`block font-mono text-[10px] uppercase tracking-[0.2em] ${mutedText} mb-3`}>
                Pigmento Mineral
              </span>

              <div className="space-y-1.5">
                {FINISH_COLORS.map((c) => {
                  const isSelected = activeColor.toLowerCase() === c.hex.toLowerCase();
                  return (
                    <button
                      key={c.id}
                      type="button"
                      onClick={() => {
                        setActiveColor(c.hex);
                        setActiveFinishName(c.name);
                      }}
                      className="w-full flex items-center justify-between py-1.5 group text-left"
                    >
                      <div className="flex items-center gap-2.5">
                        <span
                          className={`w-4 h-4 rounded-full border transition-transform ${
                            isSelected
                              ? isStageDark
                                ? 'border-white scale-110 ring-2 ring-white/30'
                                : 'border-[#172A38] scale-110 ring-2 ring-[#172A38]/20'
                              : 'border-black/25'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                        <span
                          className={`text-xs transition-colors ${
                            isSelected
                              ? `font-bold ${headingText}`
                              : `${subText} group-hover:${headingText}`
                          }`}
                        >
                          {c.name}
                        </span>
                      </div>
                      <span
                        className={`h-[2px] transition-all ${
                          isSelected
                            ? isStageDark
                              ? 'w-7 bg-[#D95D24]'
                              : 'w-7 bg-[#172A38]'
                            : 'w-0 bg-transparent group-hover:w-3 group-hover:bg-current'
                        }`}
                      />
                    </button>
                  );
                })}
              </div>

              <div className={`mt-3 flex items-center justify-between text-xs pt-2 border-t ${dividerBorder}`}>
                <span className={`font-mono text-[10px] uppercase ${mutedText}`}>Tono personalizado:</span>
                <input
                  type="color"
                  value={activeColor}
                  onChange={(e) => {
                    setActiveColor(e.target.value);
                    setActiveFinishName(`Tono Personalizado ${e.target.value.toUpperCase()}`);
                  }}
                  className="w-6 h-6 bg-transparent border border-[#C8C8C2] rounded cursor-pointer"
                  title="Elegir tono personalizado"
                />
              </div>
            </div>

            {arFeedback && (
              <div
                role="status"
                className={`p-3 border text-[11px] font-mono ${
                  isStageDark ? 'bg-black/40 border-white/20 text-white' : 'bg-white border-[#172A38]/20 text-[#172A38]'
                }`}
              >
                {arFeedback}
              </div>
            )}

            {/* Botones de Acción */}
            <div className="pt-2 space-y-2">
              <button
                type="button"
                onClick={() =>
                  onAddCustomToCart({
                    name: activeModelTitle,
                    sku: `LAB-${selectedScale}-${activeColor.replace('#', '').toUpperCase()}`,
                    priceCop: computedPrice,
                    colorHex: activeColor,
                    finishName: activeFinishName,
                    size: selectedScale,
                    isCustomStl: labMode === 'stl-model',
                  })
                }
                className="w-full py-3 px-4 bg-[#D95D24] hover:bg-[#BF4E1B] text-white font-mono text-[11px] uppercase tracking-widest font-bold flex items-center justify-center gap-2 transition-colors shadow-sm"
              >
                <ShoppingBag className="w-4 h-4" aria-hidden="true" />
                <span>Añadir al Carrito</span>
              </button>

              <button
                type="button"
                onClick={handleOrderWhatsApp}
                className={`w-full py-2.5 px-4 border font-mono text-[11px] uppercase tracking-widest font-semibold flex items-center justify-center gap-2 transition-colors ${
                  isStageDark
                    ? 'bg-transparent hover:bg-white text-white hover:text-[#172A38] border-white/40'
                    : 'bg-white hover:bg-[#172A38] text-[#172A38] hover:text-white border-[#172A38]'
                }`}
              >
                <MessageSquare className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Cotizar por WhatsApp</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Capa nativa de overlay durante Realidad Aumentada (WebXR) */}
      <div
        id="cruda-ar-dom-overlay"
        className={`fixed inset-0 pointer-events-none z-50 flex flex-col justify-between p-6 ${
          arActive ? 'block' : 'hidden'
        }`}
      >
        <div className="pointer-events-auto bg-[#111313]/90 backdrop-blur px-4 py-2.5 border border-[#B6A17E]/40 text-center max-w-md mx-auto">
          <p className="font-mono text-xs text-[#F1F0EB]">{arGuide}</p>
        </div>
        <div className="pointer-events-auto flex justify-center">
          <button
            type="button"
            onClick={exitWebXR}
            className="bg-red-900/90 hover:bg-red-800 text-white font-mono text-xs uppercase tracking-widest px-6 py-3 border border-white/30 backdrop-blur shadow-2xl"
          >
            Salir de Realidad Aumentada
          </button>
        </div>
      </div>
    </section>
  );
};
