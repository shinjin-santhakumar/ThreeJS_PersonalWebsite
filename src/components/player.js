import * as THREE from 'three';

export const radius = 0.5;
export const player = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 8, 8),
    new THREE.MeshStandardMaterial({
        color: 0x00ffff,
        emissive: 0x00ffff,
        emissiveIntensity: 0.5,
        wireframe: true
    })
);
player.position.y = radius;
player.position.z = 3;
player.castShadow = true;

// Private variables (only accessible inside this file)
const keys = { w: false, a: false, s: false, d: false };
const velocity = new THREE.Vector3(); // units per second

// Tuned in world units per second (roughly equivalent to your original ~60fps feel)
const acceleration = 360;      // units / s^2
const damping = 48;           // higher = stops faster (replaces per-frame friction)
const maxSpeed = 120;          // max units / s
const cameraFollowRate = 6;   // higher = tighter camera follow

// Reusable vectors to avoid per-frame allocations
const moveDir = new THREE.Vector3();
const accelStep = new THREE.Vector3();
const rotationAxis = new THREE.Vector3();
const idealOffset = new THREE.Vector3();

export function initControls() {
    window.addEventListener('keydown', (e) => {
        const k = e.key.toLowerCase();
        if (k in keys) keys[k] = true;
    });
    window.addEventListener('keyup', (e) => {
        const k = e.key.toLowerCase();
        if (k in keys) keys[k] = false;
    });

    // Alt-tabbing (or any focus loss) doesn't fire keyup, so held keys get stuck "down".
    // Release everything once the window loses focus.
    window.addEventListener('blur', () => {
        for (const key in keys) keys[key] = false;
    });
}

export function updatePlayer(camera, delta) {
    // Clamp delta (in seconds) to avoid huge jumps after pauses or tab switches
    const dt = Math.min(delta, 0.05);
    if (dt <= 0) return;

    // 1. Calculate movement direction
    moveDir.set(0, 0, 0);
    if (keys.w) moveDir.z -= 1;
    if (keys.s) moveDir.z += 1;
    if (keys.a) moveDir.x -= 1;
    if (keys.d) moveDir.x += 1;
    if (moveDir.lengthSq() > 0) {
        moveDir.normalize();
    }

    // 2. Apply Acceleration, Exponential Damping, and Clamp Max Speed
    accelStep.copy(moveDir).multiplyScalar(acceleration * dt);
    velocity.add(accelStep);

    const decayFactor = Math.exp(-damping * dt);
    velocity.multiplyScalar(decayFactor);
    velocity.clampLength(0, maxSpeed);

    // 3. Move the sphere by displacement this frame
    const displacement = velocity.length() * dt;
    player.position.addScaledVector(velocity, dt);

    // 4. Roll Logic
    if (displacement > 0.0001) {
        rotationAxis.set(velocity.z, 0, -velocity.x).normalize();
        player.rotateOnWorldAxis(rotationAxis, displacement / radius);
    }

    // 5. Framerate-independent Camera Follow
    idealOffset.set(0, 3, 6).add(player.position);
    const cameraAlpha = 1 - Math.exp(-cameraFollowRate * dt);
    camera.position.lerp(idealOffset, cameraAlpha);
    camera.lookAt(player.position);
}

// Helper to reset player from main.js
export function resetPlayerPosition(startPosition) {
    player.position.copy(startPosition);
    velocity.set(0, 0, 0);
}