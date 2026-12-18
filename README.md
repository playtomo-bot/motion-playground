# Motion Playground

Camera motion games for little kids (ages 3–5), played in front of the TV with a phone. The phone's camera watches you move. Body tracking runs on the phone itself, using Google's MediaPipe Pose, so no video leaves the device.

**Play:** https://playtomo-bot.github.io/motion-playground/

## Games

- **Reaction Run:** a runner copies you down a path. Jump over logs, duck under bars, step around rocks, reach for stars and freeze at the red light.
- **Bubble Pop:** pop the bubbles floating around you with your hands. Gold bubbles are worth 3 stars.
- **Shape Wall:** copy the shape cut into the wall before it reaches you (arms up, aeroplane, star, hands on head, tiny mouse, teapot…).
- **Goalkeeper:** stop the balls with your hands, head or feet. The dotted circle shows where each ball is going.

There's no losing: every round ends with stars and confetti.

## Setting up (Galaxy S24 + TV)

1. Open the link above in Chrome on the phone. For a full-screen app, use **⋮ → Add to Home screen**.
2. Connect the phone to the TV:
   - **USB‑C to HDMI cable (best, no lag).** The S24 starts Samsung DeX on the TV. Open the app there and press Start for full screen. You can switch to plain mirroring from the phone's notification shade.
   - **Smart View (wireless).** This works with Samsung and other Miracast TVs, but there's a little delay.
3. Stand the phone sideways under or in front of the TV, with the front camera facing the room. Keep it on charge.
4. Stand 2–3 big steps back so the camera sees you from head to toes.
5. Choose 1 or 2 players and press **Start**. Allow the camera when asked.

To pick something, kids hold a hand over a button until it fills up. Grown-ups can tap instead. In a game, hold a hand on the house button for 2 seconds to go back to the menu.

## Tips

- Good light helps. Avoid a bright window behind the players.
- If tracking is jumpy, move the phone a bit further away so it can see the whole body.
- The camera button on the menu (tap it) switches between the phone's cameras.

## Testing without a camera

Open `?sim` (for example `http://localhost:8080/?sim`) to use a pretend player:

| Key | Action |
| --- | --- |
| ← → | step left/right |
| Space | jump |
| ↓ (hold) | squat |
| R | run on the spot (toggle) |
| 1–8 | arms up, aeroplane, star, left arm up, right arm up, hands on head, teapot, squat |
| 0 | stand normally |
| Mouse | moves the nearest hand |

Add `?debug` to show the frame rate and the gestures being detected.

## Running locally

Any static web server works, for example `python3 -m http.server 8080`, then open http://localhost:8080. The camera needs either `localhost` or HTTPS.

## How it's built

Plain HTML, CSS and JavaScript modules, with no build step.

- `js/main.js`: start-up, camera, main loop, menu and results screens
- `js/pose.js`: MediaPipe Pose Landmarker (GPU, with a CPU fallback)
- `js/players.js`: smoothing, assigning 1–2 players, and gestures (jump, duck, step, hands up, freeze)
- `js/games/*.js`: the four games
- `js/sim.js`: the keyboard and mouse test player
- `vendor/mediapipe`, `models/`: MediaPipe Tasks Vision 0.10.35 (Apache 2.0) and the pose_landmarker_lite model
- `sw.js`: offline caching, so the app still works after the first load
