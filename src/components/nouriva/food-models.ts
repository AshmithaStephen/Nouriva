import * as THREE from 'three'

type TextureLoader = (url: string) => Promise<THREE.Texture>

/**
 * Photographic cutouts on shallow, curved meshes. Keeping these almost camera-facing
 * preserves fine produce detail while allowing the existing 3D float/parallax motion.
 */
export async function createFoodModels(load: TextureLoader) {
  const [broccoliMap, carrotMap, tomatoMap, breadMap] = await Promise.all(
    ['broccoli', 'carrot', 'tomato', 'bread'].map((name) => load(`/images/produce/${name}.png`)),
  )
  function ingredient(map: THREE.Texture, width: number, height: number) {
    map.colorSpace = THREE.SRGBColorSpace
    const geometry = new THREE.PlaneGeometry(width, height, 16, 20)
    const positions = geometry.attributes.position
    for (let i = 0; i < positions.count; i++) {
      const x = positions.getX(i) / width,
        y = positions.getY(i) / height
      positions.setZ(i, Math.max(0, 1 - x * x * 4 - y * y * 4) * 0.055)
    }
    geometry.computeVertexNormals()
    // Lighting is already captured in the food photography; avoid washing it out again.
    const material = new THREE.MeshBasicMaterial({
      map,
      transparent: true,
      alphaTest: 0.08,
      depthWrite: true,
      side: THREE.DoubleSide,
      toneMapped: false,
    })
    const group = new THREE.Group()
    group.add(new THREE.Mesh(geometry, material))
    return group
  }
  const broccoli = ingredient(broccoliMap, 1.1, 1.13)
  const carrot = ingredient(carrotMap, 1.08, 1.45)
  const tomato = ingredient(tomatoMap, 0.87, 0.89)
  const bread = ingredient(breadMap, 1.02, 0.92)

  // Retain the existing small environmental leaves around the main ingredients.
  const green = new THREE.MeshStandardMaterial({
    color: '#476b30',
    roughness: 0.85,
    side: THREE.DoubleSide,
  })
  const lightGreen = new THREE.MeshStandardMaterial({
    color: '#8b9e59',
    roughness: 0.85,
    side: THREE.DoubleSide,
  })
  const leafGeometry = new THREE.PlaneGeometry(0.55, 1, 8, 12)
  const vertices = leafGeometry.attributes.position
  for (let i = 0; i < vertices.count; i++) {
    const x = vertices.getX(i),
      t = vertices.getY(i) + 0.5
    vertices.setXYZ(
      i,
      x * Math.pow(Math.sin(t * Math.PI), 0.7),
      t,
      Math.sin(t * Math.PI) * 0.1 - Math.abs(x) * 0.2,
    )
  }
  leafGeometry.computeVertexNormals()
  function leaf(parent: THREE.Group, material: THREE.Material, angle: number, size: number) {
    const mesh = new THREE.Mesh(leafGeometry, material)
    mesh.scale.setScalar(size)
    mesh.rotation.set(0.3, angle * 0.3, angle)
    parent.add(mesh)
    return mesh
  }
  return { broccoli, carrot, tomato, bread, leaf, green, lightGreen }
}
