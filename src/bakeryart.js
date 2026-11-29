import * as THREE from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';

const propNames = ['awning', 'cart', 'croissant', 'hideout'];
let library;
let loading;

export function loadBakeryArt() {
  loading ??= (async () => {
    try {
      const url = new URL('../assets/bakery.glb', import.meta.url);
      const { scene } = await new GLTFLoader().loadAsync(url.href);
      const props = new Map(scene.children.map(node => [node.name, node]));
      if (propNames.some(name => !props.has(name))) {
        throw new Error('The bakery asset library has missing props.');
      }
      for (const name of propNames) {
        props.get(name).traverse(node => {
          if (!node.isMesh) return;
          node.castShadow = true;
          node.receiveShadow = true;
        });
      }
      library = props;
      return true;
    } catch (error) {
      console.warn('Bakery art could not load.', error);
      return false;
    }
  })();
  return loading;
}

export function buildBakeryProps() {
  if (!library) return null;
  return Object.fromEntries(propNames.map(name => {
    const prop = new THREE.Group();
    prop.name = name;
    prop.add(library.get(name).clone());
    return [name, prop];
  }));
}
