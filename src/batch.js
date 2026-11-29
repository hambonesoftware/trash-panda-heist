import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// Bake static decoration in its block's local coordinates. Moving parts and
// independently hidden objects keep their original scene nodes.
export function batchStatic(root, moving = []) {
  const excluded = new Set(moving), bins = new Map();
  root.updateWorldMatrix(true, true);
  const inverse = root.matrixWorld.clone().invert();
  const matrix = new THREE.Matrix4();
  const center = new THREE.Vector3();
  function visit(node) {
    if (excluded.has(node) || (node !== root && !node.visible)) return;
    if (node.isMesh && !node.isSkinnedMesh && !node.isInstancedMesh && !Array.isArray(node.material)
      && !node.material.transparent && !node.morphTargetInfluences) {
      const attributes = Object.entries(node.geometry.attributes)
        .map(([name, a]) => `${name}:${a.itemSize}:${a.normalized}:${a.array.constructor.name}`).sort().join(',');
      if (!node.geometry.boundingSphere) node.geometry.computeBoundingSphere();
      center.copy(node.geometry.boundingSphere.center).applyMatrix4(node.matrixWorld).applyMatrix4(inverse);
      const key = [node.material.uuid, attributes, !!node.geometry.index, node.castShadow,
        node.receiveShadow, node.renderOrder, node.layers.mask, Math.floor(center.x / 500)].join('|');
      if (!bins.has(key)) bins.set(key, []);
      bins.get(key).push(node);
    }
    for (const child of node.children) visit(child);
  }
  visit(root);
  for (const nodes of bins.values()) {
    if (nodes.length < 2) continue;
    const geometries = nodes.map(node => node.geometry.clone()
      .applyMatrix4(matrix.multiplyMatrices(inverse, node.matrixWorld)));
    const geometry = mergeGeometries(geometries);
    for (const temporary of geometries) temporary.dispose();
    if (!geometry) continue;
    const first = nodes[0], mesh = new THREE.Mesh(geometry, first.material);
    mesh.name = 'Static block decoration';
    mesh.castShadow = first.castShadow;
    mesh.receiveShadow = first.receiveShadow;
    mesh.renderOrder = first.renderOrder;
    mesh.layers.mask = first.layers.mask;
    geometry.computeBoundingSphere();
    for (const node of nodes) node.removeFromParent();
    root.add(mesh);
  }
}
