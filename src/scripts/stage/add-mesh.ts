import { Mesh, type BufferGeometry, type Group, type Material } from 'three';

type Triple = [number, number, number];

export function addMesh(parent: Group, geometry: BufferGeometry, material: Material, position: Triple = [0, 0, 0], scale: Triple = [1, 1, 1], rotation: Triple = [0, 0, 0]): Mesh {
  const mesh = new Mesh(geometry, material);
  mesh.position.set(...position);
  mesh.scale.set(...scale);
  mesh.rotation.set(...rotation);
  mesh.castShadow = mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}
