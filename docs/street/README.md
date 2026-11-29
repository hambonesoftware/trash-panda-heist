# Continuous street

After a meal the raccoon stays beside the dumpster. Press D or right, or use the Run button, to run along the street to the next building. The meal result sits in the corner while the scene stays visible. Replay returns to the current board. The dinner crossing leads to midnight on the next day.

The camera follows across adjacent blocks. The ground, sky, city layers, and directional lighting persist. Neighboring buildings share existing geometry and textures, and their visibility follows the camera. Gameplay coordinates stay local to each block so collision, projectile physics, and navigation retain their established scale. Mouse aiming, rope hand targets, and thrown objects account for the block's position along the street.

| View | Desktop | Phone landscape |
| --- | --- | --- |
| Meal result | [View](desktop-meal.jpg) | [View](phone-meal.jpg) |
| Running to the next building | [View](desktop-crossing.jpg) | [View](phone-crossing.jpg) |
| Arrival | [View](desktop-arrival.jpg) | [View](phone-arrival.jpg) |

The screenshot fixtures include the crossing and arrival in `node test/shots.mjs`. The browser suite checks all four crossings, world-position and camera continuity, day rollover, pausing during travel, and mouse aiming on a later block. Run it with `npm run build`.

The release pass adds distinct Bakery, Market, and Dinner layouts, a Blender architecture kit for their facades, window surrounds, storefronts, and trash cans, instanced fire escapes and windows, and batching of fixed decoration. Locomotion clips articulate supporting and recovering feet, and guard gait transitions share stride phase. Ground contact remains approximate during turns and speed changes. [Release captures and validation](../release/README.md)

Cosmetic effects use a separate random stream. Seeded game resets clear prior input, animation counters and physics pair caches. `npm run test:replay` checks the ten-game win gate, then replays the same seeds in reverse after unrelated gameplay and compares the complete results.

The browser coverage includes Chrome touch emulation and WebKit engine compatibility. Physical iPhone and iPad Safari validation remains pending.
