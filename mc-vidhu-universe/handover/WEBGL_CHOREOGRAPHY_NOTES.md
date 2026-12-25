# WebGL Scroll Choreography & Reference Learnings

Recorded from studying **Lusion (`lusion.co`)**, **Unseen Studio (`unseen.co`)**, **Igloo Inc. (`igloo.inc`)**, **Lando Norris (`landonorris.com`)**, and **Kashflow AI** (Dribbble #27446876).

## Applied Techniques in `Universe3DCanvas.tsx`

1. **Single Fixed Fullscreen Canvas (`position: fixed; inset: 0; pointer-events: none`):** Eliminates multi-canvas WebGL context limits and keeps the 3D world continuous across the entire homepage.
2. **Smooth Damped Bidirectional Scroll (`smoothScroll += (targetScroll - smoothScroll) * 0.065`):** Scrolling forward advances the cinematic 3D film; scrolling backward reverses every object, camera spline point, and exploded view smoothly.
3. **`CatmullRomCurve3` Camera Spline:** Continuous flight through 6 choreographed depths (`z = 8.2` → `z = -56.5`):
   - `0.00–0.18`: **Chrome `MV` Monogram** (beveled `ExtrudeGeometry` with procedural studio `PMREMGenerator` environment reflections) + expanding shard halo.
   - `0.18–0.36`: **Exploded-View 3D Vinyl Record + `SUPREME` Sleeve** (grooved procedural disc with crimson label separates outward on scroll).
   - `0.36–0.58`: **Orbital 3D Discography Ring** (all 6 textured album covers orbiting in 3D space).
   - `0.58–0.76`: **3D Cinematic Frame Tunnel** (camera flies through real `SUPREME`, `SOUP`, and `YELLINDA BANDE` frames outlined in crimson).
   - `0.76–0.90`: **Audio Signal Gyroscope** (counter-rotating chrome/crimson torus rings + pulsing frequency core).
   - `0.90–1.00`: **Final Transmission Pullback**.
4. **Live Command-Center Telemetry HUD:** Inspired by Kashflow's dark sleek telemetry feel — shows active 3D scene name, camera `Z` depth, scroll `%`, and real-time scroll velocity (`V`).
5. **Performance Discipline:** Clamped DPR (`<= 1.5` mobile, `<= 2` desktop), zero object allocations inside `rAF`, `visibilitychange` pause, throttled HUD updates (~8fps), and full Three.js disposal on unmount.
