import * as THREE from 'three';
import { lerp } from './util.js';

// Optional, authored interactions. Agents retain the same floors and ordinary
// movement rules before and after these short, explicitly activated traversals.
export const BAKERY = Object.freeze({ awningX: -1370, awningH: 220, cartX: -1110,
  treasureX: -1150, roofH: 940, zipX: -220, homeX: 300, cartEnd: -570 });

export function createBakeryHeist(scene, nav, props, { sound, burst, noise } = {}) {
  const group = new THREE.Group();
  group.name = 'Bakery heist';
  scene.add(group);
  const { awning, cart, croissant } = props;
  group.add(awning, cart, croissant);
  awning.position.set(BAKERY.awningX, BAKERY.awningH - 8, -24);
  const canopy = awning.getObjectByName('awning-canopy');
  const canopyY = canopy?.position.y || 0;
  cart.position.set(BAKERY.cartX, 0, 15);
  const plinth = new THREE.Mesh(new THREE.CylinderGeometry(26, 30, 12, 24),
    new THREE.MeshStandardMaterial({ color: 0x246769, metalness: .35, roughness: .46 }));
  plinth.position.set(BAKERY.treasureX, BAKERY.roofH + 6, -24);
  group.add(plinth);
  const ropeStart = new THREE.Vector3(BAKERY.zipX, BAKERY.roofH + 146, 40);
  const ropeEnd = new THREE.Vector3(BAKERY.homeX, 146, 40);
  const curve = new THREE.CatmullRomCurve3([ropeStart, ropeStart.clone().lerp(ropeEnd, .5).add(new THREE.Vector3(0, -28, 0)), ropeEnd]);
  const cable = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 2.7, 6, false),
    new THREE.MeshStandardMaterial({ color: 0xb6b6aa, metalness: .7, roughness: .38 }));
  cable.castShadow = true;
  group.add(cable);
  for (const p of [ropeStart, ropeEnd]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(4, 5, 155, 10),
      new THREE.MeshStandardMaterial({ color: 0x315c5c, metalness: .5, roughness: .55 }));
    pole.position.copy(p).add(new THREE.Vector3(0, -72, -16));
    group.add(pole);
  }
  const halo = new THREE.Mesh(new THREE.TorusGeometry(42, 2, 6, 48),
    new THREE.MeshBasicMaterial({ color: 0xe6b94e, transparent: true, opacity: .6, depthWrite: false }));
  halo.rotation.x = -Math.PI / 2;
  halo.position.set(BAKERY.treasureX, BAKERY.roofH + 14, -24);
  group.add(halo);
  let active = false, carrying = false, banked = false, movingCart = false, cartUsed = false, bounced = false, escaped = false;
  let flight = null, cartX = BAKERY.cartX, cartSpeed = 0, spring = 0, puffTick = 0, pickupT = 0, pushT = 0;
  const snapshot = () => ({ active, carrying, banked, bounced, cart: cartUsed, escaped,
    cartX, cartMoving: movingCart, flight: flight?.kind || null, pickupT, pushT });
  const context = a => {
    if (!active || flight || a.mode !== 'floor') return null;
    if (a.floor.id === 'g' && Math.abs(a.x - cartX) < 130 && !cartUsed) return { action: 'cart', label: 'PUSH CART' };
    if (a.floor.id === 'A' && Math.abs(a.x - BAKERY.awningX) < 105) return { action: 'bounce', label: 'BOUNCE' };
    if (a.floor.id === 'S' && Math.abs(a.x - BAKERY.zipX) < 105) return { action: 'escape', label: 'ZIPLINE' };
    return null;
  };
  const reset = enabled => {
    active = enabled; group.visible = enabled;
    carrying = banked = movingCart = cartUsed = bounced = escaped = false;
    flight = null; cartX = BAKERY.cartX; cartSpeed = spring = puffTick = pickupT = pushT = 0;
    cart.position.x = cartX;
    cart.rotation.z = 0;
    for (const name of ['cart-wheel-left', 'cart-wheel-right']) {
      const wheel = cart.getObjectByName(name); if (wheel) wheel.rotation.x = 0;
    }
    group.add(croissant);
    croissant.scale.setScalar(1);
    croissant.visible = true;
    croissant.position.set(BAKERY.treasureX, BAKERY.roofH + 18, -24);
    halo.visible = true;
    if (canopy) { canopy.position.y = canopyY; canopy.scale.y = 1; }
  };
  function action(a) {
    const ctx = context(a);
    if (!ctx) return false;
    if (ctx.action === 'cart') {
      cartUsed = movingCart = true; cartSpeed = 260; pushT = .6;
      sound?.('cart'); noise?.(BAKERY.cartEnd, nav.byId.g, 900);
    } else {
      const bounce = ctx.action === 'bounce';
      flight = { kind: bounce ? 'spring' : 'zipline', t: 0, duration: bounce ? 1.55 : 1.65,
        x: a.x, h: a.h, endX: bounce ? BAKERY.treasureX : BAKERY.homeX,
        endH: bounce ? BAKERY.roofH : 0, floor: bounce ? nav.byId.R : nav.byId.g };
      a.mode = flight.kind; a.floor = null; a.vy = 0; a.rope = a.ladder = null; a.face = 1;
      if (bounce) { bounced = true; spring = 1; sound?.('bounce'); }
      else sound?.('escape');
    }
    return true;
  }
  // Returns true while it owns the agent's movement, including the landing frame.
  function move(a, dt) {
    if (!active || !flight) return false;
    const f = flight;
    f.t = Math.min(1, f.t + dt / f.duration);
    const t = f.t;
    if (f.kind === 'spring') {
      a.x = lerp(f.x, f.endX, t);
      a.h = lerp(f.h, f.endH, t) + Math.sin(t * Math.PI) * 300;
    } else if (t < .12) {
      const k = t / .12;
      a.x = lerp(f.x, BAKERY.zipX, k);
      a.h = f.h + Math.sin(k * Math.PI) * 16;
    } else {
      const p = curve.getPoint((t - .12) / .88);
      a.x = p.x; a.h = p.y - 146;
    }
    a.moving = true;
    if (t >= 1) {
      a.mode = 'floor'; a.floor = f.floor; a.h = f.endH; a.x = f.endX;
      a.vy = 0; a.landed = true;
      if (f.kind === 'zipline') escaped = true;
      flight = null;
    }
    return true;
  }
  function update(dt, time, a, guards, allowed, raccoon) {
    if (!active) return;
    pushT = Math.max(0, pushT - dt);
    spring = Math.max(0, spring - dt * 2.4);
    if (canopy) { canopy.position.y = canopyY - Math.sin(spring * Math.PI * 3) * spring * 13; }
    if (movingCart) {
      cartX = Math.min(BAKERY.cartEnd, cartX + cartSpeed * dt);
      cart.position.x = cartX;
      cartSpeed = Math.max(110, cartSpeed - dt * 48);
      cart.rotation.z = Math.sin(time * 33) * .012;
      for (const name of ['cart-wheel-left', 'cart-wheel-right']) {
        const wheel = cart.getObjectByName(name); if (wheel) wheel.rotation.x -= dt * cartSpeed / 16;
      }
      puffTick -= dt;
      if (puffTick <= 0) { puffTick = .12; burst?.(cartX - 35, 55, 40, 2, 0xf2e5bf, 70, 20, 60); }
      for (const g of guards) if (g.active && g.a.floor === nav.byId.g && Math.abs(g.a.x - cartX) < 110 && g.state !== 'stun') {
        g.state = 'stun'; g.t = 0; g.dur = 3.6; g.blind = 5;
        g.rig.play('slip', .08, 1, true);
        burst?.(cartX, 80, 25, 14, 0xf2e5bf, 150, 22, 60); sound?.('flour');
      }
      if (cartX >= BAKERY.cartEnd) { movingCart = false; cart.rotation.z = 0; }
    }
    if (allowed && !carrying && !banked && a.mode === 'floor' && a.floor === nav.byId.R && Math.abs(a.x - BAKERY.treasureX) < 52) {
      carrying = true; pickupT = .65;
      halo.visible = false; sound?.('treasure');
      burst?.(a.x, a.h + 90, 40, 10, 0xe8bc4e, 125, 7, 150);
    }
    pickupT = Math.max(0, pickupT - dt);
    croissant.visible = !banked;
    if (carrying && raccoon) {
      if (croissant.parent !== raccoon.sackAnchor) raccoon.sackAnchor.add(croissant);
      croissant.visible = raccoon.outer.visible;
      croissant.position.set(-5, 8, 20);
      croissant.scale.setScalar(.9);
      croissant.rotation.set(.2, -.6, .7);
    } else {
      if (croissant.parent !== group) group.add(croissant);
      croissant.scale.setScalar(1);
      croissant.position.set(BAKERY.treasureX, BAKERY.roofH + 18 + Math.sin(time * 2) * 4, -24);
      croissant.rotation.set(0, time * .55, .12);
      halo.material.opacity = .4 + Math.sin(time * 2.5) * .15;
    }
  }
  function bank() {
    if (!active || !carrying || banked) return null;
    carrying = false; banked = true; croissant.visible = false;
    return { bounced, cart: cartUsed, escaped };
  }
  function drop() { if (carrying) { carrying = false; pickupT = 0; halo.visible = true; } }
  reset(false);
  return { group, reset, action, context, move, update, bank, drop, snapshot, cancelFlight: () => { flight = null; },
    get busy() { return !!flight; }, get zipAttached() { return flight?.kind === 'zipline' && flight.t >= .12; }, get carrying() { return carrying; },
    get pickupT() { return pickupT; }, get pushT() { return pushT; } };
}
