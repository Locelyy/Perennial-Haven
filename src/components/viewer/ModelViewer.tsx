import { useCallback, useEffect, useRef, useState } from 'react';
import type * as ThreeNamespace from 'three';
import type { OrbitControls as OrbitControlsType } from 'three/examples/jsm/controls/OrbitControls.js';
import { ViewerControls } from './ViewerControls';
import { ViewerFallback } from './ViewerFallback';
import type { HeldBouquetRig } from '../../lib/mannequin';
import { DEFAULT_BOUQUET_HEIGHT_CM } from '../../data/products';

type Three = typeof ThreeNamespace;

const WEBGL_ERROR =
  'WebGL could not be initialized on this device or browser. Try updating your browser or enabling hardware acceleration.';
/** Shown when the person model fails to load or the bouquet can't be placed in its hands. */
const SIZE_PREVIEW_ERROR = 'Could not show the bouquet in a person\'s hands for the size preview.';

export interface ModelViewerProps {
  /** Optional external GLB/GLTF asset path (takes priority when supplied). */
  modelSrc?: string;
  /** Product slug used to render its sculpted Three.js 3D arrangement when no GLB is supplied. */
  proceduralSlug?: string;
  productName?: string;
  /**
   * panel: zoom/reset/fullscreen buttons under the canvas (the /3d page).
   * showcase: no buttons; a ground ring under the model with a rotate hint on its front edge.
   */
  variant?: 'panel' | 'showcase';
  /** Show the arrangement held by a person at real-world scale. */
  showHolder?: boolean;
  /** Real height of the arrangement, stem end to top, used when `showHolder` is on. */
  bouquetHeightCm?: number;
  /** Height of the person holding it; changing it rescales the person without reloading. */
  personHeightCm?: number;
}

interface ViewerRuntime {
  camera: ThreeNamespace.PerspectiveCamera;
  controls: OrbitControlsType;
  initialPosition: ThreeNamespace.Vector3;
  initialTarget: ThreeNamespace.Vector3;
  holder?: HeldBouquetRig;
}

type ViewerStatus = 'empty' | 'loading' | 'ready' | 'error';

function disposeObject3D(root: ThreeNamespace.Object3D, THREE: Three) {
  root.traverse((node) => {
    if (!(node instanceof THREE.Mesh)) {
      return;
    }

    node.geometry?.dispose();

    const materials = Array.isArray(node.material) ? node.material : [node.material];
    for (const material of materials) {
      if (!material) {
        continue;
      }

      for (const value of Object.values(material)) {
        if (value && typeof value === 'object' && 'isTexture' in value && value.isTexture) {
          (value as ThreeNamespace.Texture).dispose();
        }
      }
      material.dispose();
    }
  });
}

/** Loads the GLB when given, otherwise builds the procedural arrangement (null if the slug has none). */
async function loadModel(
  THREE: Three,
  modelSrc: string | undefined,
  proceduralSlug: string | undefined,
  onProgress: (percent: number) => void,
): Promise<ThreeNamespace.Object3D | null> {
  if (modelSrc) {
    const [{ GLTFLoader }, { MeshoptDecoder }] = await Promise.all([
      import('three/examples/jsm/loaders/GLTFLoader.js'),
      // Models are compressed by `npm run optimize:models` (EXT_meshopt_compression).
      import('three/examples/jsm/libs/meshopt_decoder.module.js'),
    ]);
    const gltf = await new GLTFLoader()
      .setMeshoptDecoder(MeshoptDecoder)
      .loadAsync(modelSrc, ({ loaded, total }) => {
        if (total > 0) {
          onProgress(Math.min(99, Math.round((loaded / total) * 100)));
        }
      });
    return gltf.scene;
  }

  const { createProceduralProductModel } = await import('../../lib/proceduralFlowers');
  return proceduralSlug ? createProceduralProductModel(THREE, proceduralSlug) : null;
}

/** Loads the person model and puts `bouquet` in their hands. */
async function createHolder(
  THREE: Three,
  bouquet: ThreeNamespace.Object3D,
  bouquetHeightCm: number,
  personHeightCm: number | undefined,
) {
  const [{ GLTFLoader }, mannequin] = await Promise.all([
    import('three/examples/jsm/loaders/GLTFLoader.js'),
    import('../../lib/mannequin'),
  ]);
  const mannequinGltf = await new GLTFLoader().loadAsync(mannequin.MANNEQUIN_SRC);
  try {
    const rig = mannequin.createHeldBouquetRig(
      THREE,
      mannequinGltf.scene,
      bouquet,
      bouquetHeightCm,
      personHeightCm ?? mannequin.PERSON_HEIGHT_DEFAULT_CM,
    );
    return { rig, maxHeightM: mannequin.PERSON_HEIGHT_MAX_CM / 100 };
  } finally {
    // The rig takes the parts it needs; the rest of the file is no longer used.
    disposeObject3D(mannequinGltf.scene, THREE);
  }
}

/** Scales the model to a fixed size, centres it at the origin and points the camera at it. */
function frameModel(
  THREE: Three,
  model: ThreeNamespace.Object3D,
  camera: ThreeNamespace.PerspectiveCamera,
  controls: OrbitControlsType,
) {
  const bounds = new THREE.Box3().setFromObject(model);
  const size = bounds.getSize(new THREE.Vector3());
  const center = bounds.getCenter(new THREE.Vector3());
  const maxAxis = Math.max(size.x, size.y, size.z);

  if (maxAxis > 0) {
    const scaleFactor = 2.25 / maxAxis;
    model.scale.setScalar(scaleFactor);
    model.position.sub(center.multiplyScalar(scaleFactor));
  }

  const sphere = new THREE.Box3().setFromObject(model).getBoundingSphere(new THREE.Sphere());
  const radius = Math.max(sphere.radius, 0.5);
  const fovRad = THREE.MathUtils.degToRad(camera.fov);
  const fitDistance = (radius / Math.sin(fovRad / 2)) * 1.15;

  camera.position.set(radius * 0.25, radius * 0.35, fitDistance);
  camera.near = Math.max(fitDistance / 100, 0.02);
  camera.far = fitDistance * 20;
  camera.updateProjectionMatrix();

  controls.target.copy(sphere.center);
  controls.minDistance = radius * 0.72;
  controls.maxDistance = radius * 5.5;
  controls.update();
}

/**
 * Frames the held-bouquet scene for the tallest selectable person, so moving the
 * height slider visibly grows or shrinks the figure instead of re-zooming.
 */
function frameHeldScene(
  THREE: Three,
  camera: ThreeNamespace.PerspectiveCamera,
  controls: OrbitControlsType,
  maxHeightM: number,
) {
  const center = new THREE.Vector3(0, maxHeightM * 0.5, 0.1);
  const radius = maxHeightM * 0.55;
  const fovRad = THREE.MathUtils.degToRad(camera.fov);
  const fitDistance = (radius / Math.sin(fovRad / 2)) * 1.05;

  camera.position.set(fitDistance * 0.32, center.y + radius * 0.12, fitDistance * 0.95);
  camera.near = 0.02;
  camera.far = fitDistance * 20;
  camera.updateProjectionMatrix();

  controls.target.copy(center);
  controls.minDistance = 0.35;
  controls.maxDistance = fitDistance * 3;
  controls.update();
}

/** Thin white ring on the floor around `bounds`, like a turntable outline. */
function addGroundRing(THREE: Three, scene: ThreeNamespace.Scene, bounds: ThreeNamespace.Box3) {
  const size = bounds.getSize(new THREE.Vector3());
  const radius = Math.max(size.x, size.z) * 0.62;

  const ring = new THREE.Mesh(
    new THREE.RingGeometry(radius, radius + 0.02, 160),
    new THREE.MeshBasicMaterial({
      color: 0xffffff,
      toneMapped: false,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  );
  ring.rotation.x = -Math.PI / 2;
  bounds.getCenter(ring.position).setY(bounds.min.y + 0.002);
  scene.add(ring);
}

export function ModelViewer({
  modelSrc,
  proceduralSlug,
  productName,
  variant = 'panel',
  showHolder = false,
  bouquetHeightCm = DEFAULT_BOUQUET_HEIGHT_CM,
  personHeightCm,
}: ModelViewerProps) {
  const isShowcase = variant === 'showcase';
  const wrapperRef = useRef<HTMLDivElement | null>(null);
  const canvasHostRef = useRef<HTMLDivElement | null>(null);
  const runtimeRef = useRef<ViewerRuntime | null>(null);
  // Read at scene build time; later changes go through the effect below without a rebuild.
  const personHeightRef = useRef(personHeightCm);
  personHeightRef.current = personHeightCm;

  const hasSource = Boolean(modelSrc || proceduralSlug);
  const [status, setStatus] = useState<ViewerStatus>(hasSource ? 'loading' : 'empty');
  const [loadProgress, setLoadProgress] = useState<number | null>(null);
  const [errorMessage, setErrorMessage] = useState<string | undefined>(undefined);
  const [retryToken, setRetryToken] = useState(0);
  const [isFullscreen, setIsFullscreen] = useState(false);

  const canFullscreen =
    typeof document !== 'undefined' && Boolean(document.fullscreenEnabled);

  useEffect(() => {
    const onFullscreenChange = () => {
      setIsFullscreen(document.fullscreenElement === wrapperRef.current);
    };

    document.addEventListener('fullscreenchange', onFullscreenChange);
    return () => document.removeEventListener('fullscreenchange', onFullscreenChange);
  }, []);

  useEffect(() => {
    if (!modelSrc && !proceduralSlug) {
      setStatus('empty');
      setLoadProgress(null);
      setErrorMessage(undefined);
      runtimeRef.current = null;
      return;
    }

    const host = canvasHostRef.current;
    if (!host) {
      return;
    }

    let cancelled = false;
    let animationFrameId = 0;
    // Everything created is registered here and released on cleanup, last first.
    const disposers: Array<() => void> = [];

    setStatus('loading');
    setLoadProgress(modelSrc ? 0 : null);
    setErrorMessage(undefined);

    async function initViewer(container: HTMLDivElement) {
      // Which message to show if the step in progress throws.
      let failureMessage = WEBGL_ERROR;

      try {
        const [THREE, { OrbitControls }, { RoomEnvironment }] = await Promise.all([
          import('three'),
          import('three/examples/jsm/controls/OrbitControls.js'),
          import('three/examples/jsm/environments/RoomEnvironment.js'),
        ]);
        if (cancelled) {
          return;
        }

        const width = Math.max(container.clientWidth, 300);
        const height = Math.max(container.clientHeight, 300);

        const renderer = new THREE.WebGLRenderer({
          antialias: true,
          powerPreference: 'high-performance',
        });
        disposers.push(() => {
          renderer.dispose();
          renderer.domElement.remove();
        });
        renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
        renderer.setSize(width, height);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
        renderer.toneMapping = THREE.ACESFilmicToneMapping;
        renderer.toneMappingExposure = 1.06;
        container.replaceChildren(renderer.domElement);

        const scene = new THREE.Scene();
        disposers.push(() => disposeObject3D(scene, THREE));
        scene.background = new THREE.Color(0xf2eeec);

        // Soft studio IBL reflections for realistic petals, glass, and ribbons
        const pmrem = new THREE.PMREMGenerator(renderer);
        const envRenderTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
        disposers.push(() => envRenderTarget.dispose());
        pmrem.dispose();
        scene.environment = envRenderTarget.texture;
        scene.environmentIntensity = 0.48;

        // Balanced botanical studio lighting
        const keyLight = new THREE.DirectionalLight(0xfff9f0, 1.48);
        keyLight.position.set(4, 6, 5);
        const rimLight = new THREE.DirectionalLight(0xffe9ef, 0.85);
        rimLight.position.set(-4, 3.5, -4);
        scene.add(new THREE.HemisphereLight(0xfaf7f5, 0xd9d0cc, 1.25), keyLight, rimLight);

        const camera = new THREE.PerspectiveCamera(40, width / height, 0.05, 200);

        const controls = new OrbitControls(camera, renderer.domElement);
        disposers.push(() => controls.dispose());
        controls.enableDamping = true;
        controls.dampingFactor = 0.07;
        controls.screenSpacePanning = true;
        controls.autoRotate = !window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        controls.autoRotateSpeed = 0.65;
        // Stop auto-rotate the moment the visitor grabs or zooms the model
        controls.addEventListener('start', () => {
          controls.autoRotate = false;
        });

        if (modelSrc) {
          failureMessage = `Could not load the 3D file at "${modelSrc}". Verify that the GLB/GLTF asset exists and is valid.`;
        }
        const model = await loadModel(THREE, modelSrc, proceduralSlug, (percent) => {
          if (!cancelled) {
            setLoadProgress(percent);
          }
        });
        if (cancelled) {
          if (model) {
            disposeObject3D(model, THREE);
          }
          return;
        }
        if (!model) {
          setStatus('empty');
          return;
        }

        let holder: HeldBouquetRig | undefined;
        if (showHolder) {
          failureMessage = SIZE_PREVIEW_ERROR;
          const held = await createHolder(THREE, model, bouquetHeightCm, personHeightRef.current);
          if (cancelled) {
            disposeObject3D(held.rig.root, THREE);
            return;
          }
          holder = held.rig;
          scene.add(holder.root);
          frameHeldScene(THREE, camera, controls, held.maxHeightM);
          // Turntable ring around the person's feet (footprint ~0.9 m square, on the floor).
          addGroundRing(
            THREE,
            scene,
            new THREE.Box3(new THREE.Vector3(-0.45, 0, -0.45), new THREE.Vector3(0.45, 0, 0.45)),
          );
        } else {
          frameModel(THREE, model, camera, controls);
          scene.add(model);
          if (isShowcase) {
            addGroundRing(THREE, scene, new THREE.Box3().setFromObject(model));
          }
        }

        runtimeRef.current = {
          camera,
          controls,
          initialPosition: camera.position.clone(),
          initialTarget: controls.target.clone(),
          holder,
        };
        setStatus('ready');

        const resizeObserver = new ResizeObserver(([entry]) => {
          if (!entry) {
            return;
          }
          const nextWidth = Math.max(Math.floor(entry.contentRect.width), 1);
          const nextHeight = Math.max(Math.floor(entry.contentRect.height), 1);
          camera.aspect = nextWidth / nextHeight;
          camera.updateProjectionMatrix();
          renderer.setSize(nextWidth, nextHeight);
        });
        resizeObserver.observe(container);
        disposers.push(() => resizeObserver.disconnect());

        const renderLoop = () => {
          if (cancelled) {
            return;
          }
          animationFrameId = window.requestAnimationFrame(renderLoop);
          if (document.hidden) {
            return;
          }
          controls.update();
          renderer.render(scene, camera);
        };
        renderLoop();
      } catch (error) {
        console.error('3D viewer failed', error);
        if (!cancelled) {
          setErrorMessage(failureMessage);
          setStatus('error');
        }
      }
    }

    void initViewer(host);

    return () => {
      cancelled = true;
      window.cancelAnimationFrame(animationFrameId);
      for (const dispose of disposers.reverse()) {
        dispose();
      }
      runtimeRef.current = null;
    };
  }, [modelSrc, proceduralSlug, retryToken, isShowcase, showHolder, bouquetHeightCm]);

  useEffect(() => {
    if (personHeightCm !== undefined && status === 'ready') {
      runtimeRef.current?.holder?.setPersonHeight(personHeightCm);
    }
  }, [personHeightCm, status]);

  const handleZoom = useCallback((factor: number) => {
    const runtime = runtimeRef.current;
    if (!runtime) {
      return;
    }

    runtime.controls.autoRotate = false;
    const offset = runtime.camera.position.clone().sub(runtime.controls.target);
    const nextLength = offset.length() * factor;
    const clampedLength = Math.min(
      Math.max(nextLength, runtime.controls.minDistance),
      runtime.controls.maxDistance,
    );

    offset.setLength(clampedLength);
    runtime.camera.position.copy(runtime.controls.target).add(offset);
    runtime.controls.update();
  }, []);

  const handleReset = useCallback(() => {
    const runtime = runtimeRef.current;
    if (!runtime) {
      return;
    }

    runtime.camera.position.copy(runtime.initialPosition);
    runtime.controls.target.copy(runtime.initialTarget);
    runtime.controls.update();
  }, []);

  const handleToggleFullscreen = useCallback(() => {
    const element = wrapperRef.current;
    if (!element || !document.fullscreenEnabled) {
      return;
    }

    if (document.fullscreenElement === element) {
      void document.exitFullscreen().catch(() => undefined);
    } else {
      void element.requestFullscreen().catch(() => undefined);
    }
  }, []);

  return (
    <div
      ref={wrapperRef}
      className="group/viewer flex w-full flex-col overflow-hidden rounded-md border border-rule bg-sage-soft [&:fullscreen]:h-screen [&:fullscreen]:rounded-none [&:fullscreen]:border-0"
    >
      <div className="relative min-h-[clamp(22rem,56svh,38rem)] w-full flex-auto bg-sage-soft group-[:fullscreen]/viewer:h-full group-[:fullscreen]/viewer:min-h-0">
        {status === 'empty' ? (
          <ViewerFallback variant="empty" productName={productName} />
        ) : null}

        {status === 'error' ? (
          <ViewerFallback
            variant="error"
            productName={productName}
            errorMessage={errorMessage}
            onRetry={() => setRetryToken((count) => count + 1)}
          />
        ) : null}

        <div
          ref={canvasHostRef}
          className={`absolute inset-0 h-full w-full touch-none [&_canvas]:block [&_canvas]:h-full [&_canvas]:w-full ${
            status === 'ready' || status === 'loading' ? '' : 'hidden'
          }`}
          aria-label={
            productName ? `Interactive 3D view of ${productName}` : 'Interactive 3D viewer'
          }
        />

        {isShowcase ? (
          <div
            className={`pointer-events-none absolute bottom-5 left-1/2 z-10 grid size-12 -translate-x-1/2 place-items-center rounded-full bg-white text-ink shadow-[0_8px_20px_rgba(37,40,32,0.14)] transition-opacity ${
              status === 'ready' ? 'opacity-100' : 'opacity-0'
            }`}
            aria-hidden="true"
          >
            <svg viewBox="0 0 24 24" className="size-5" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round">
              <path d="M4 12h16M8 8l-4 4 4 4M16 8l4 4-4 4" />
            </svg>
          </div>
        ) : null}

        {status === 'loading' ? (
          <div
            className="absolute inset-0 flex items-center justify-center bg-[rgba(242,238,236,0.92)] p-6"
            role="status"
            aria-live="polite"
          >
            <p className="text-sm font-medium text-forest">
              Loading 3D model{loadProgress !== null ? ` (${loadProgress}%)` : '...'}
            </p>
          </div>
        ) : null}
      </div>

      {!isShowcase ? (
        <ViewerControls
          disabled={status !== 'ready'}
          canFullscreen={canFullscreen}
          isFullscreen={isFullscreen}
          onZoomIn={() => handleZoom(0.82)}
          onZoomOut={() => handleZoom(1.22)}
          onReset={handleReset}
          onToggleFullscreen={handleToggleFullscreen}
        />
      ) : null}
    </div>
  );
}
