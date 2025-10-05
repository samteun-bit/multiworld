import * as THREE from 'three';

export class Player {
  constructor(id, isLocal = false) {
    this.id = id;
    this.isLocal = isLocal;
    this.mesh = this.createMesh();

    // Movement properties
    this.velocity = new THREE.Vector3();
    this.speed = 5;
    this.jumpForce = 8;
    this.gravity = -20;
    this.isGrounded = false;
    this.groundLevel = 0.5; // Half of player height

    // Input state
    this.keys = {};
  }

  createMesh() {
    // Player is a capsule-like shape (cylinder + sphere on top)
    const group = new THREE.Group();

    // Body (cylinder)
    const bodyGeometry = new THREE.CylinderGeometry(0.3, 0.3, 1, 8);
    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: this.isLocal ? 0x4CAF50 : 0xFF5722,
      roughness: 0.7,
      metalness: 0.3
    });
    const body = new THREE.Mesh(bodyGeometry, bodyMaterial);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    // Head (sphere)
    const headGeometry = new THREE.SphereGeometry(0.25, 8, 8);
    const head = new THREE.Mesh(headGeometry, bodyMaterial);
    head.position.y = 0.75;
    head.castShadow = true;
    head.receiveShadow = true;
    group.add(head);

    // Set initial position
    group.position.set(
      Math.random() * 10 - 5,
      this.groundLevel,
      Math.random() * 10 - 5
    );

    return group;
  }

  handleInput(keys) {
    this.keys = keys;
  }

  update(delta) {
    if (!this.isLocal) return;

    const moveSpeed = this.speed * delta;

    // Horizontal movement (WASD)
    const moveDirection = new THREE.Vector3();

    if (this.keys['w']) moveDirection.z -= 1;
    if (this.keys['s']) moveDirection.z += 1;
    if (this.keys['a']) moveDirection.x -= 1;
    if (this.keys['d']) moveDirection.x += 1;

    // Normalize to prevent faster diagonal movement
    if (moveDirection.length() > 0) {
      moveDirection.normalize();
      this.velocity.x = moveDirection.x * this.speed;
      this.velocity.z = moveDirection.z * this.speed;
    } else {
      // Apply friction
      this.velocity.x *= 0.8;
      this.velocity.z *= 0.8;
    }

    // Jump (Space)
    if (this.keys[' '] && this.isGrounded) {
      this.velocity.y = this.jumpForce;
      this.isGrounded = false;
    }

    // Apply gravity
    if (!this.isGrounded) {
      this.velocity.y += this.gravity * delta;
    }

    // Update position
    this.mesh.position.x += this.velocity.x * delta;
    this.mesh.position.y += this.velocity.y * delta;
    this.mesh.position.z += this.velocity.z * delta;

    // Ground collision
    if (this.mesh.position.y <= this.groundLevel) {
      this.mesh.position.y = this.groundLevel;
      this.velocity.y = 0;
      this.isGrounded = true;
    }

    // Keep player in bounds
    const bounds = 50;
    this.mesh.position.x = Math.max(-bounds, Math.min(bounds, this.mesh.position.x));
    this.mesh.position.z = Math.max(-bounds, Math.min(bounds, this.mesh.position.z));
  }

  updateFromNetwork(data) {
    // Smoothly interpolate position
    if (data.position) {
      this.mesh.position.lerp(
        new THREE.Vector3(data.position.x, data.position.y, data.position.z),
        0.3
      );
    }

    // Update rotation
    if (data.rotation) {
      this.mesh.rotation.set(data.rotation.x, data.rotation.y, data.rotation.z);
    }
  }

  getNetworkData() {
    return {
      id: this.id,
      position: {
        x: this.mesh.position.x,
        y: this.mesh.position.y,
        z: this.mesh.position.z
      },
      rotation: {
        x: this.mesh.rotation.x,
        y: this.mesh.rotation.y,
        z: this.mesh.rotation.z
      }
    };
  }
}
