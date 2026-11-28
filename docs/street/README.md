# Continuous street

After a meal the raccoon stays beside the dumpster. Press D or right, or use the Run button, to run along the street to the next building. The meal result sits in the corner while the scene stays visible. Replay returns to the current board. The dinner crossing leads to midnight on the next day.

The camera follows across adjacent blocks. The ground, sky, city layers, and directional lighting persist. Neighboring buildings share existing geometry and textures, and their visibility follows the camera. Gameplay coordinates stay local to each block so collision, projectile physics, and navigation retain their established scale. Mouse aiming, rope hand targets, and thrown objects account for the block's position along the street.

| View | Desktop | Phone landscape |
| --- | --- | --- |
| Meal result | [View](desktop-meal.jpg) | [View](phone-meal.jpg) |
| Running to the next building | [View](desktop-crossing.jpg) | [View](phone-crossing.jpg) |
| Arrival | [View](desktop-arrival.jpg) | [View](phone-arrival.jpg) |

The screenshot fixtures include the crossing and arrival in `node test/shots.mjs`. The browser suite checks all four crossings, world-position and camera continuity, day rollover, pausing during travel, and mouse aiming on a later block. Run it with `npm run build`.

The final full run passed 84 of 85 checks. Desktop controls, street crossings, and phone portrait and landscape controls passed with no console errors. All ten autoplay games finished, with six wins against an eight-win gate. The earlier run won eight, so the existing autoplay inconsistency remains a production-readiness gap. The touch split fixture now holds the simulation while delivering the tap so the projectile can remain airborne under software rendering.

A separate mobile check passed touch aiming after arriving on the next block, pause/resume while crossing, and the visibility of the meal-time controls. These checks use Chrome with SwiftShader. Physical iPhone and iPad Safari validation remains pending.

## Next production pass

The four existing boards share their platform heights and spans. Each needs a distinct route, escape options, and a deliberate combination of stealth and projectile challenges. Build and test those layouts before authoring the final surrounding architecture.

Carry the Blender material and geometry treatment into the bakery, market, and grill. Use a reusable kit of walls, windows, rooflines, loading docks, fire escapes, and props, with landmark silhouettes and controlled variation in each location. Keep playable surfaces, cans, and patrols readable against the backdrop.

Tune contact shadows, surface roughness, and window and sign brightness together at gameplay distance. Character polish should focus on foot contact, hand grips, turn transitions, facial acting, and consistent proportions across the raccoon and guards.

Measure frame time, texture memory, and draw calls on physical iPhone and iPad Safari. Batch repeated geometry, prepare distance variants, and evaluate GPU-compressed textures against load time and memory measurements. The loader supports geometry and texture decoders. [Three.js instancing](https://threejs.org/docs/pages/InstancedMesh.html) · [Three.js model loading](https://threejs.org/docs/pages/GLTFLoader.html)
