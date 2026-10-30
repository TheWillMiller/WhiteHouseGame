import * as T from 'three';
import { GREEN, type Putting } from './putting';

/** Small dynamic overlay on the original green; no extra lights or downloaded assets. */
export class PuttingView {
  group = new T.Group();
  ball = new T.Mesh(new T.SphereGeometry(.085, 20, 12), new T.MeshStandardMaterial({ color: 0xfff9dd, roughness: .32 }));
  stripe = new T.Mesh(new T.TorusGeometry(.086, .006, 4, 24), new T.MeshBasicMaterial({ color: 0x264f49 }));
  guide = new T.ArrowHelper(new T.Vector3(1, 0, 0), new T.Vector3(), 1, 0xf2d05b, .22, .13);
  constructor() {
    this.group.name = 'Putting practice'; this.group.userData.dynamic = true;
    this.group.visible = false; this.ball.add(this.stripe); this.ball.castShadow = true;
    this.group.add(this.ball, this.guide);
  }
  update(putting: Putting) {
    this.group.visible = putting.active;
    if (!putting.active) return;
    const { x, z } = putting.position;
    const dx = GREEN.x + x - this.ball.position.x, dz = GREEN.z + z - this.ball.position.z;
    if (Math.hypot(dx, dz) > 0 && putting.phase === 'rolling') {
      this.ball.rotateOnWorldAxis(new T.Vector3(dz, 0, -dx).normalize(), Math.hypot(dx, dz) / .085);
    }
    putting.previous = { ...putting.position };
    this.ball.position.set(GREEN.x + x, putting.phase === 'holed' ? GREEN.y - .045 : GREEN.y + .086, GREEN.z + z);
    this.ball.visible = putting.phase !== 'holed';
    this.guide.visible = putting.phase === 'ready';
    this.guide.position.set(GREEN.x + x, GREEN.y + .08, GREEN.z + z);
    this.guide.setDirection(new T.Vector3(Math.sin(putting.angle), 0, Math.cos(putting.angle)));
    this.guide.setLength(.5 + putting.power * 1.8, .22, .13);
  }
  camera(camera: T.PerspectiveCamera, width: number, height: number) {
    const portrait = width <= 700 && height > 550;
    const panel = height <= 550 ? 337 : 405;
    // Frame the playable green in the area beside (or above) the controls.
    const worldWidth = 12.8 * width / Math.max(180, width - panel);
    const fit = portrait ? Math.max(1, 1.35 / camera.aspect) : worldWidth / (2 * Math.tan(25 * Math.PI / 180) * camera.aspect * Math.hypot(9, 7));
    const offsetX = portrait ? 0 : -panel / 2 * worldWidth / width;
    camera.fov = 50; camera.updateProjectionMatrix();
    camera.position.set(GREEN.x + offsetX, 9 * fit, GREEN.z + 7 * fit);
    camera.lookAt(GREEN.x + offsetX, GREEN.y, GREEN.z + (portrait ? 2.1 * fit : 0));
  }
}
