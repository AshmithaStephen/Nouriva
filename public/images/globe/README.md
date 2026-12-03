# NOURIVA Earth textures

`earth-sage.webp` is a forest-and-sage color treatment of the Earth day map,
with ocean boundaries derived from the matching water/specular map.
`earth-normal.webp` is a resized surface normal map.

Sources: Three.js example planet textures (NASA Earth imagery).

- https://threejs.org/examples/textures/planets/earth_atmos_2048.jpg
- https://threejs.org/examples/textures/planets/earth_specular_2048.jpg
- https://threejs.org/examples/textures/planets/earth_normal_2048.jpg

These locally served assets are rendering textures, not CMS content. The
existing `nouriva-earth.png` remains the no-WebGL/loading fallback.

The active globe uses `earth-natural.webp` (a gently desaturated original day
map), `earth-roughness.webp` (inverted water mask for ocean reflections), and
`earth-clouds.webp` (a separate transparent cloud layer). Clouds are sourced
from https://threejs.org/examples/textures/planets/earth_clouds_1024.png.
Floating foods now use transparent photorealistic cutouts on shallow curved
meshes; see `../produce/README.md`. The Earth remains a textured 3D sphere.
