import * as THREE from 'three';
import type { TipoGeometria } from '../../compartido/catalogo';

export type ModoLaboratorio3D = 'procedural-cylinder' | 'procedural-octagon' | 'procedural-cone' | 'stl-model';

export interface TexturasConcreto {
  bumpMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
}

export function crearTexturasConcreto(): TexturasConcreto {
  const tamano = 256;
  const bumpCanvas = document.createElement('canvas');
  bumpCanvas.width = tamano;
  bumpCanvas.height = tamano;
  const bCtx = bumpCanvas.getContext('2d');

  const roughCanvas = document.createElement('canvas');
  roughCanvas.width = tamano;
  roughCanvas.height = tamano;
  const rCtx = roughCanvas.getContext('2d');

  if (bCtx && rCtx) {
    const bImg = bCtx.createImageData(tamano, tamano);
    const rImg = rCtx.createImageData(tamano, tamano);

    for (let i = 0; i < bImg.data.length; i += 4) {
      const grano = Math.random();
      const poro = grano < 0.04 ? 95 : 185 + Math.floor((grano - 0.5) * 42);
      const rugosidad = 195 + Math.floor((grano - 0.5) * 50);

      bImg.data[i] = poro;
      bImg.data[i + 1] = poro;
      bImg.data[i + 2] = poro;
      bImg.data[i + 3] = 255;

      rImg.data[i] = rugosidad;
      rImg.data[i + 1] = rugosidad;
      rImg.data[i + 2] = rugosidad;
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

export function crearTexturaSombraContacto(): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d');
  if (ctx) {
    const grad = ctx.createRadialGradient(64, 64, 6, 64, 64, 62);
    grad.addColorStop(0, 'rgba(8, 12, 16, 0.55)');
    grad.addColorStop(0.5, 'rgba(8, 12, 16, 0.22)');
    grad.addColorStop(1, 'rgba(8, 12, 16, 0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 128, 128);
  }
  return new THREE.CanvasTexture(canvas);
}

export function crearGeometriaCatalogo(tipo: TipoGeometria): THREE.BufferGeometry {
  switch (tipo) {
    case 'octagon':
      return new THREE.CylinderGeometry(0.38, 0.32, 0.72, 8);
    case 'cone':
      return new THREE.CylinderGeometry(0.42, 0.25, 0.75, 48);
    case 'monolith':
      return new THREE.BoxGeometry(0.9, 0.45, 0.4);
    case 'vessel':
      return new THREE.CylinderGeometry(0.4, 0.25, 0.65, 32);
    case 'organic': {
      const geo = new THREE.SphereGeometry(0.38, 32, 24);
      geo.scale(1, 1.25, 1);
      return geo;
    }
    case 'cylinder':
    default:
      return new THREE.CylinderGeometry(0.35, 0.35, 0.72, 64);
  }
}

export function crearGeometriaLaboratorio(modo: ModoLaboratorio3D): THREE.BufferGeometry {
  if (modo === 'procedural-octagon') {
    const geo = new THREE.CylinderGeometry(0.16, 0.13, 0.32, 8);
    geo.computeVertexNormals();
    geo.translate(0, 0.16, 0);
    return geo;
  }
  if (modo === 'procedural-cone') {
    const geo = new THREE.CylinderGeometry(0.18, 0.11, 0.34, 48);
    geo.computeVertexNormals();
    geo.translate(0, 0.17, 0);
    return geo;
  }
  const geo = new THREE.CylinderGeometry(0.15, 0.15, 0.35, 64);
  geo.computeVertexNormals();
  geo.translate(0, 0.175, 0);
  return geo;
}

export function normalizarGeometriaStl(geometria: THREE.BufferGeometry, tamanoObjetivo: number): number {
  geometria.computeVertexNormals();
  geometria.center();

  const caja = new THREE.Box3().setFromBufferAttribute(geometria.attributes.position as THREE.BufferAttribute);
  const tamano = new THREE.Vector3();
  caja.getSize(tamano);
  const dimMaxima = Math.max(tamano.x, tamano.y, tamano.z, 0.001);

  if (tamanoObjetivo > 0) {
    const escala = tamanoObjetivo / dimMaxima;
    geometria.scale(escala, escala, escala);
  }

  geometria.computeBoundingBox();
  if (geometria.boundingBox) {
    geometria.translate(0, -geometria.boundingBox.min.y, 0);
  }

  return dimMaxima;
}

export function liberarMaterialesMalla(malla: THREE.Mesh): void {
  if (Array.isArray(malla.material)) {
    malla.material.forEach((m) => m.dispose());
  } else {
    malla.material?.dispose();
  }
}

export function liberarGrupoThree(grupo: THREE.Object3D, liberarGeometria = true): void {
  grupo.traverse((obj) => {
    const malla = obj as THREE.Mesh;
    if (malla.isMesh) {
      if (liberarGeometria) {
        malla.geometry?.dispose();
      }
      liberarMaterialesMalla(malla);
    }
  });
}
