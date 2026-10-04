// Run from game root after world.test.cjs and applying cart-contact-fixes.patch.
import assert from 'node:assert/strict';
import {resolve} from 'node:path';import {pathToFileURL} from 'node:url';
const root=process.cwd(),qa=process.env.WHITE_HOUSE_QA_ROOT||resolve(root,'.qa');
const T=await import(pathToFileURL(resolve(root,'node_modules/three/build/three.module.js')));
const {GolfCart,cartContactOverlap}=await import(pathToFileURL(resolve(qa,'golf-cart.mjs')));
const {CartRace}=await import(pathToFileURL(resolve(qa,'cart-race.mjs')));
const {racePoint,RAMPS,COURSE_LENGTH,TAU}=await import(pathToFileURL(resolve(qa,'race-course.mjs')));
const cart=new GolfCart(new T.Group());cart.object.position.set(0,0,0);
// Refactoring preserves the rotated footprint, including narrow-post samples.
for(const heading of [0,.43,Math.PI/2,-2.2]){
 cart.motor.heading=heading;const samples=[];assert(cart.canOccupy(5,7,(x,z)=>{samples.push([x,z]);return false;}));assert.equal(samples.length,15);
 const expected=[];for(const x of [-.82,0,.82])for(const z of [-1.42,-.7,0,.7,1.45]){const p=new T.Vector3(x,0,z).applyAxisAngle(new T.Vector3(0,1,0),-heading).add(new T.Vector3(5,0,7));expected.push([p.x,p.z]);}
 expected.forEach((p,i)=>p.forEach((v,j)=>assert(Math.abs(v-samples[i][j])<1e-10)));
 const post=samples[4];assert(!cart.canOccupy(5,7,(x,z)=>Math.hypot(x-post[0],z-post[1])<.05),'thin post blocks the footprint');
}
const rival={cart:{object:new T.Group()}};
const contacts=Object.create(CartRace.prototype);Object.assign(contacts,{airborne:false,shield:0,rivals:[rival]});
cart.motor.heading=0;cart.motor.speed=10;rival.cart.object.position.set(0,3,0);
contacts.resolveContacts(cart,()=>true);assert.deepEqual(cart.object.position.toArray(),[0,0,0]);assert.equal(cart.motor.speed,10,'overhead rival does not hit ground cart');
assert(cartContactOverlap(new T.Vector3(0,8,0),new T.Vector3(0,8.5,0)),'relative overlap works above absolute y=2');
rival.cart.object.position.set(-1,0,0);
const post=(x,z)=>Math.hypot(x-1,z-1.45)<.08;
assert(!post(.18,0),'shove center alone would appear clear');
contacts.resolveContacts(cart,(x,z)=>cart.canOccupy(x,z,post));
assert.deepEqual(cart.object.position.toArray(),[0,0,0],'body edge cannot be pushed through post');
contacts.resolveContacts(cart,()=>true);assert(cart.object.position.x>0,'same-height contact still resolves when clear');

// AI uses projected jump height and relative overlap, including two airborne carts.
const speed=14,ramp=RAMPS[0],angle=ramp.angle+(ramp.length/2+speed*.35)/COURSE_LENGTH*TAU,dt=1/60;
const object=new T.Group();object.position.copy(racePoint(angle));
const ai={angle,lane:0,speed,slow:0,cart:{object,motor:{},placeOnCourse(p){object.position.copy(p);}}};
const race=Object.create(CartRace.prototype);Object.assign(race,{finished:false,countdown:0,seconds:0,recovery:0,difficulty:'classic',passed:0,rivals:[ai],colorGates(){}});
const player=racePoint(angle+speed*dt/COURSE_LENGTH*TAU);player.y+=2.05;
race.update(dt,player);assert.equal(ai.angle,angle,'same-height airborne player blocks AI even above absolute y=2');
player.y+=3;race.update(dt,player);assert(ai.angle>angle,'vertically separated airborne player does not block AI');
console.log('PASS: shared rotated footprint, thin-post shove rejection, overhead contact separation, raised-ground relative overlap and airborne AI clearance.');
