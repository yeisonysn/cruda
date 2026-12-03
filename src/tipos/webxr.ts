export interface XRRigidTransformLike {
  matrix: Float32Array;
}

export interface XRPoseLike {
  transform: XRRigidTransformLike;
}

export interface XRHitTestResultLike {
  getPose(baseSpace: unknown): XRPoseLike | null;
}

export interface XRHitTestSourceLike {
  cancel?: () => void;
}

export interface XRAnchorLike {
  anchorSpace: unknown;
  delete?: () => void;
}

export interface XRFrameLike {
  getHitTestResults(source: XRHitTestSourceLike): XRHitTestResultLike[];
  getPose(space: unknown, baseSpace: unknown): XRPoseLike | null;
  createAnchor?: (transform: unknown, space: unknown) => Promise<XRAnchorLike>;
}

export interface XRSelectEventLike {
  frame?: XRFrameLike;
}

export interface XRSessionLike {
  requestReferenceSpace(type: string): Promise<unknown>;
  requestHitTestSource(options: { space: unknown }): Promise<XRHitTestSourceLike>;
  addEventListener(type: 'select', listener: (event: XRSelectEventLike) => void): void;
  addEventListener(type: 'end', listener: () => void): void;
  end(): Promise<void>;
}

export interface XRSystemLike {
  requestSession(
    mode: 'immersive-ar',
    options: {
      requiredFeatures: string[];
      optionalFeatures?: string[];
      domOverlay?: { root: HTMLElement | null };
    }
  ): Promise<XRSessionLike>;
}

export type XRRigidTransformCtor = new (
  position?: { x: number; y: number; z: number },
  orientation?: { x: number; y: number; z: number; w: number }
) => unknown;

export function obtenerSistemaXR(): XRSystemLike | null {
  const nav = navigator as Navigator & { xr?: XRSystemLike };
  return nav.xr ?? null;
}

export function obtenerConstructorTransformXR(): XRRigidTransformCtor | null {
  const win = window as Window & { XRRigidTransform?: XRRigidTransformCtor };
  return win.XRRigidTransform ?? null;
}
