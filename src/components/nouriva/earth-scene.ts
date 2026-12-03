import * as THREE from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { createFoodModels } from './food-models'

type SceneOptions = {
  canvas: HTMLCanvasElement
  signal: AbortSignal
  onReady: () => void
  onFallback: () => void
}

// Loaded only in the browser. The globe and foods retain real geometry during interaction.
export async function createEarthScene({ canvas, signal, onReady, onFallback }: SceneOptions) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    alpha: true,
    antialias: true,
    powerPreference: 'low-power',
  })
  const scene = new THREE.Scene()
  const camera = new THREE.PerspectiveCamera(36, 1, 0.1, 50)
  camera.position.set(0, 0, 9.8)
  const textures = new Set<THREE.Texture>()
  let environment: THREE.WebGLRenderTarget | undefined
  let frame = 0
  let disposed = false
  const cleanups: Array<() => void> = []
  const dispose = () => {
    if (disposed) return
    disposed = true
    cancelAnimationFrame(frame)
    cleanups.forEach((cleanup) => cleanup())
    const geometries = new Set<THREE.BufferGeometry>()
    const materials = new Set<THREE.Material>()
    scene.traverse((object) => {
      if (
        object instanceof THREE.Mesh ||
        object instanceof THREE.Line ||
        object instanceof THREE.Sprite
      ) {
        if (object instanceof THREE.InstancedMesh) object.dispose()
        if ('geometry' in object) geometries.add(object.geometry)
        const list = Array.isArray(object.material) ? object.material : [object.material]
        list.forEach((material) => materials.add(material))
      }
    })
    geometries.forEach((geometry) => geometry.dispose())
    materials.forEach((material) => material.dispose())
    textures.forEach((texture) => texture.dispose())
    environment?.dispose()
    renderer.dispose()
  }
  signal.addEventListener('abort', dispose, { once: true })
  cleanups.push(() => signal.removeEventListener('abort', dispose))

  try {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5))
    renderer.outputColorSpace = THREE.SRGBColorSpace
    renderer.toneMapping = THREE.ACESFilmicToneMapping
    renderer.toneMappingExposure = 1.05
    const loader = new THREE.TextureLoader()
    const load = async (url: string) => {
      const texture = await loader.loadAsync(url)
      if (disposed) texture.dispose()
      else textures.add(texture)
      return texture
    }
    const [map, normalMap, roughnessMap, cloudsMap] = await Promise.all([
      load('/images/globe/earth-natural.webp'),
      load('/images/globe/earth-normal.webp'),
      load('/images/globe/earth-roughness.webp'),
      load('/images/globe/earth-clouds.webp'),
    ])
    if (disposed) return dispose
    map.colorSpace = THREE.SRGBColorSpace
    map.anisotropy = Math.min(renderer.capabilities.getMaxAnisotropy(), 4)
    const studio = new RoomEnvironment()
    const pmrem = new THREE.PMREMGenerator(renderer)
    environment = pmrem.fromScene(studio, 0.05)
    scene.environment = environment.texture
    studio.dispose()
    pmrem.dispose()
    scene.add(new THREE.HemisphereLight('#f8f6e7', '#3d4e43', 1.1))
    const keyLight = new THREE.DirectionalLight('#fff7e8', 3)
    keyLight.position.set(-4, 5, 6)
    scene.add(keyLight)
    const rimLight = new THREE.DirectionalLight('#d7e8c7', 2)
    rimLight.position.set(4, 1, -3)
    scene.add(rimLight)

    const composition = new THREE.Group()
    scene.add(composition)
    const globe = new THREE.Group()
    globe.rotation.set(0.12, -1.3, -0.13)
    composition.add(globe)
    const surface = new THREE.Mesh(
      new THREE.SphereGeometry(2.02, 80, 56),
      new THREE.MeshPhysicalMaterial({
        map,
        roughnessMap,
        clearcoat: 0.25,
        clearcoatRoughness: 0.32,
        clearcoatRoughnessMap: roughnessMap,
        normalMap,
        normalScale: new THREE.Vector2(0.28, 0.28),
        roughness: 1,
        metalness: 0,
        envMapIntensity: 0.5,
      }),
    )
    globe.add(surface)
    cloudsMap.colorSpace = THREE.SRGBColorSpace
    const clouds = new THREE.Mesh(
      new THREE.SphereGeometry(2.037, 64, 40),
      new THREE.MeshStandardMaterial({
        map: cloudsMap,
        transparent: true,
        opacity: 0.65,
        depthWrite: false,
        roughness: 1,
        envMapIntensity: 0.15,
      }),
    )
    globe.add(clouds)

    // A thin Fresnel shell catches the rim light without a post-processing/bloom pass.
    const atmosphere = new THREE.Mesh(
      new THREE.SphereGeometry(2.075, 64, 40),
      new THREE.ShaderMaterial({
        uniforms: { tint: { value: new THREE.Color('#a7d3d9') } },
        vertexShader: `varying vec3 vNormal; varying vec3 vEye;
          void main() { vec4 p = modelViewMatrix * vec4(position, 1.0);
            vNormal = normalize(normalMatrix * normal); vEye = -p.xyz;
            gl_Position = projectionMatrix * p; }`,
        fragmentShader: `uniform vec3 tint; varying vec3 vNormal; varying vec3 vEye;
          void main() { float rim = pow(1.0 - abs(dot(normalize(vNormal), normalize(vEye))), 3.0);
            gl_FragColor = vec4(tint, rim * 0.18); }`,
        side: THREE.BackSide,
        transparent: true,
        depthWrite: false,
      }),
    )
    globe.add(atmosphere)

    function radialTexture(shadow = false) {
      const element = document.createElement('canvas')
      element.width = element.height = 64
      const context = element.getContext('2d')!
      const gradient = context.createRadialGradient(32, 32, 0, 32, 32, 32)
      gradient.addColorStop(0, shadow ? 'rgba(43,65,34,.22)' : 'rgba(207,255,149,.85)')
      gradient.addColorStop(0.3, shadow ? 'rgba(43,65,34,.15)' : 'rgba(131,204,88,.35)')
      gradient.addColorStop(1, 'rgba(100,160,70,0)')
      context.fillStyle = gradient
      context.fillRect(0, 0, 64, 64)
      const texture = new THREE.CanvasTexture(element)
      texture.colorSpace = THREE.SRGBColorSpace
      textures.add(texture)
      return texture
    }
    const shadow = new THREE.Sprite(
      new THREE.SpriteMaterial({ map: radialTexture(true), depthWrite: false }),
    )
    shadow.position.set(0, -2.36, -0.8)
    shadow.scale.set(3.7, 0.38, 1)
    composition.add(shadow)
    const glow = radialTexture()
    const pointGeometry = new THREE.SphereGeometry(0.026, 10, 8)
    const pointMaterial = new THREE.MeshBasicMaterial({ color: '#d3ff9e' })
    const halos: THREE.Sprite[] = []
    // Longitude maps to the same meridian as Three's equirectangular Earth texture.
    const coordinates = [
      [51.5, -0.1],
      [48.9, 2.4],
      [6.5, 3.4],
      [-1.3, 36.8],
      [-33.9, 18.4],
      [19.1, 72.9],
      [28.6, 77.2],
      [1.3, 103.8],
      [35.7, 139.7],
      [-33.9, 151.2],
      [40.7, -74],
      [34, -118.2],
      [-23.6, -46.6],
      [25.2, 55.3],
    ]
    const geoPoint = ([latitude, longitude]: number[], radius = 2.045) => {
      const lat = THREE.MathUtils.degToRad(latitude)
      const lon = THREE.MathUtils.degToRad(longitude)
      return new THREE.Vector3(
        radius * Math.cos(lat) * Math.cos(lon),
        radius * Math.sin(lat),
        -radius * Math.cos(lat) * Math.sin(lon),
      )
    }
    coordinates.forEach((coordinate) => {
      const position = geoPoint(coordinate)
      const node = new THREE.Mesh(pointGeometry, pointMaterial)
      node.position.copy(position)
      globe.add(node)
      const halo = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glow,
          transparent: true,
          opacity: 0.65,
          depthWrite: false,
        }),
      )
      halo.position.copy(position.clone().multiplyScalar(1.012))
      halo.scale.setScalar(0.19)
      globe.add(halo)
      halos.push(halo)
    })
    const routes: THREE.CatmullRomCurve3[] = []
    const packets: THREE.Mesh[] = []
    const routeMaterial = new THREE.LineBasicMaterial({
      color: '#c5e49b',
      transparent: true,
      opacity: 0.42,
    })
    ;[
      [0, 2],
      [1, 5],
      [2, 4],
      [3, 5],
      [5, 7],
      [7, 8],
      [7, 9],
      [0, 10],
      [10, 12],
      [5, 13],
    ].forEach(([from, to]) => {
      const a = geoPoint(coordinates[from]),
        b = geoPoint(coordinates[to])
      const angle = a.angleTo(b)
      const path = Array.from({ length: 33 }, (_, i) => {
        const t = i / 32
        // Spherical interpolation keeps every connection above the globe, not through it.
        return a
          .clone()
          .multiplyScalar(Math.sin((1 - t) * angle))
          .addScaledVector(b, Math.sin(t * angle))
          .divideScalar(Math.sin(angle))
          .normalize()
          .multiplyScalar(2.045 + Math.sin(t * Math.PI) * Math.min(0.5, angle * 0.24))
      })
      const curve = new THREE.CatmullRomCurve3(path)
      routes.push(curve)
      globe.add(
        new THREE.Line(
          new THREE.BufferGeometry().setFromPoints(curve.getPoints(48)),
          routeMaterial,
        ),
      )
      const packet = new THREE.Mesh(pointGeometry, pointMaterial)
      packet.scale.setScalar(0.65)
      globe.add(packet)
      packets.push(packet)
    })

    const { broccoli, carrot, tomato, bread, leaf, green, lightGreen } =
      await createFoodModels(load)
    if (disposed) {
      // Abort may happen while the photographic textures are loading.
      for (const object of [broccoli, carrot, tomato, bread]) {
        object.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.geometry.dispose()
            ;(child.material as THREE.Material).dispose()
          }
        })
      }
      green.dispose()
      lightGreen.dispose()
      return dispose
    }
    const foods = [
      { object: broccoli, x: -2.23, y: 2.15, z: 0.25, rotation: -0.4, depth: 0.19 },
      { object: carrot, x: 2.15, y: 2, z: 0.3, rotation: 0.05, depth: 0.28 },
      { object: tomato, x: -2.2, y: -1.95, z: 0.65, rotation: -0.16, depth: 0.3 },
      { object: bread, x: 2.13, y: -2.07, z: 0.2, rotation: 0.12, depth: 0.22 },
    ]
    for (let i = 0; i < 5; i++) {
      const object = new THREE.Group()
      leaf(object, i % 2 ? green : lightGreen, i * 0.6, 0.32)
      const angle = i * 1.26 + 0.2
      foods.push({
        object,
        x: Math.cos(angle) * 2.7,
        y: Math.sin(angle) * 2.65,
        z: -0.3,
        rotation: angle,
        depth: 0.12,
      })
    }
    foods.forEach(({ object, x, y, z, rotation }) => {
      object.position.set(x, y, z)
      object.rotation.z = rotation
      composition.add(object)
    })

    const media = window.matchMedia('(prefers-reduced-motion: reduce)')
    let paused = media.matches,
      visible = true,
      dragging = false,
      pointerId: number | null = null
    let previousX = 0,
      previousY = 0,
      lastInteraction = 0
    let targetX = 0,
      targetY = 0,
      cursorX = 0,
      cursorY = 0,
      velocityX = 0,
      velocityY = 0
    const updateCursor = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect()
      targetX = THREE.MathUtils.clamp((event.clientX - rect.left) / rect.width - 0.5, -0.5, 0.5)
      targetY = THREE.MathUtils.clamp((event.clientY - rect.top) / rect.height - 0.5, -0.5, 0.5)
    }
    const down = (event: PointerEvent) => {
      if (!event.isPrimary || event.button !== 0) return
      pointerId = event.pointerId
      dragging = true
      previousX = event.clientX
      previousY = event.clientY
      velocityX = velocityY = 0
      canvas.setPointerCapture(event.pointerId)
      canvas.dataset.dragging = 'true'
      updateCursor(event)
    }
    const move = (event: PointerEvent) => {
      updateCursor(event)
      if (!dragging || pointerId !== event.pointerId) return
      const sensitivity = 5 / Math.max(canvas.clientWidth, 250)
      velocityY = THREE.MathUtils.clamp((event.clientX - previousX) * sensitivity, -0.12, 0.12)
      velocityX = THREE.MathUtils.clamp((event.clientY - previousY) * sensitivity, -0.08, 0.08)
      globe.rotation.y += velocityY
      globe.rotation.x = THREE.MathUtils.clamp(globe.rotation.x + velocityX, -0.8, 0.8)
      previousX = event.clientX
      previousY = event.clientY
      lastInteraction = performance.now()
    }
    const up = () => {
      if (pointerId !== null && canvas.hasPointerCapture(pointerId))
        canvas.releasePointerCapture(pointerId)
      pointerId = null
      dragging = false
      canvas.dataset.dragging = 'false'
      lastInteraction = performance.now()
      targetX = targetY = 0
    }
    const leave = () => {
      if (!dragging) targetX = targetY = 0
    }
    const keydown = (event: KeyboardEvent) => {
      if (!['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Home', ' '].includes(event.key))
        return
      event.preventDefault()
      if (event.key === 'ArrowLeft') globe.rotation.y -= 0.15
      if (event.key === 'ArrowRight') globe.rotation.y += 0.15
      if (event.key === 'ArrowUp') globe.rotation.x = Math.max(-0.8, globe.rotation.x - 0.1)
      if (event.key === 'ArrowDown') globe.rotation.x = Math.min(0.8, globe.rotation.x + 0.1)
      if (event.key === 'Home') globe.rotation.set(0.12, -1.3, -0.13)
      if (event.key === ' ') paused = !paused
      velocityX = velocityY = 0
      lastInteraction = performance.now()
    }
    const contextLost = (event: Event) => {
      event.preventDefault()
      onFallback()
      dispose()
    }
    const listen = <K extends keyof HTMLElementEventMap>(
      name: K,
      callback: (event: HTMLElementEventMap[K]) => void,
    ) => {
      canvas.addEventListener(name, callback)
      cleanups.push(() => canvas.removeEventListener(name, callback))
    }
    listen('pointerdown', down)
    listen('pointermove', move)
    listen('pointerup', up)
    listen('pointercancel', up)
    listen('lostpointercapture', up)
    listen('pointerleave', leave)
    listen('keydown', keydown)
    canvas.addEventListener('webglcontextlost', contextLost)
    cleanups.push(() => canvas.removeEventListener('webglcontextlost', contextLost))
    const resize = () => {
      const size = Math.max(1, canvas.clientWidth)
      renderer.setSize(size, size, false)
    }
    const resizeObserver = new ResizeObserver(resize)
    resizeObserver.observe(canvas)
    cleanups.push(() => resizeObserver.disconnect())
    resize()
    let lastFrame = 0,
      elapsed = 0
    const render = (now: number) => {
      frame = 0
      if (disposed || !visible || document.hidden) return
      const dt = Math.min((now - lastFrame) / 1000, 0.05)
      // Cap the scene at 30fps: more than enough for this slow editorial motion.
      if (now - lastFrame >= 1000 / 30) {
        lastFrame = now
        const ease = 1 - Math.exp(-dt * 6)
        const motion = !media.matches && !paused
        if (motion) elapsed += dt
        clouds.rotation.y = elapsed * 0.012
        const tactileScale = dragging ? 1.018 : 1
        globe.scale.setScalar(THREE.MathUtils.lerp(globe.scale.x, tactileScale, ease))
        routeMaterial.opacity += ((dragging ? 0.7 : 0.42) - routeMaterial.opacity) * ease
        if (!dragging) {
          if (!media.matches) {
            globe.rotation.y += velocityY * dt * 30
            globe.rotation.x = THREE.MathUtils.clamp(
              globe.rotation.x + velocityX * dt * 30,
              -0.8,
              0.8,
            )
          }
          velocityX *= Math.exp(-dt * 5)
          velocityY *= Math.exp(-dt * 5)
          if (motion && now - lastInteraction > 1800) globe.rotation.y += dt * 0.065
        }
        cursorX += ((media.matches ? 0 : targetX) - cursorX) * ease
        cursorY += ((media.matches ? 0 : targetY) - cursorY) * ease
        composition.rotation.y = cursorX * 0.055
        composition.rotation.x = cursorY * 0.035
        foods.forEach((food, i) => {
          food.object.position.x = food.x + cursorX * food.depth * 1.6
          food.object.position.y =
            food.y -
            cursorY * food.depth * 1.6 +
            (motion ? Math.sin(elapsed * 0.75 + i * 1.8) * 0.065 : 0)
          food.object.rotation.z =
            food.rotation + cursorX * 0.08 + (motion ? Math.sin(elapsed * 0.4 + i) * 0.035 : 0)
          food.object.rotation.y = cursorX * 0.3
        })
        halos.forEach((halo, i) => halo.scale.setScalar(0.18 + Math.sin(elapsed * 1.3 + i) * 0.025))
        packets.forEach((packet, i) =>
          packet.position.copy(routes[i].getPoint((elapsed * 0.07 + i * 0.13) % 1)),
        )
        renderer.render(scene, camera)
      }
      frame = requestAnimationFrame(render)
    }
    const start = () => {
      if (!disposed && visible && !document.hidden && !frame) {
        lastFrame = performance.now() - 34
        frame = requestAnimationFrame(render)
      }
    }
    const visibility = () => {
      if (document.hidden) {
        cancelAnimationFrame(frame)
        frame = 0
      } else start()
    }
    const observer = new IntersectionObserver(
      ([entry]) => {
        visible = entry.isIntersecting
        if (!visible) {
          cancelAnimationFrame(frame)
          frame = 0
          up()
        } else start()
      },
      { rootMargin: '80px' },
    )
    observer.observe(canvas)
    cleanups.push(() => observer.disconnect())
    document.addEventListener('visibilitychange', visibility)
    cleanups.push(() => document.removeEventListener('visibilitychange', visibility))
    const preference = () => {
      paused = media.matches
      velocityX = velocityY = 0
    }
    media.addEventListener('change', preference)
    cleanups.push(() => media.removeEventListener('change', preference))
    // Render before hiding the fallback, so there is never a blank first frame.
    packets.forEach((packet, i) => packet.position.copy(routes[i].getPoint(i * 0.09)))
    renderer.render(scene, camera)
    onReady()
    start()
    return dispose
  } catch (error) {
    dispose()
    throw error
  }
}
