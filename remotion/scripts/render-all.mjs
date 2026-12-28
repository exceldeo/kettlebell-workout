// Renders every movement clip, plus a poster image for each, into ../videos,
// which is where the workout app (../index.html) loads them from.
//
//   npm run render            every movement
//   npm run render -- PushUp  just the ones named

import { execSync } from "node:child_process";

const CLIPS = {
  PushUp: "push-up",
  KneePushUp: "knee-push-up",
  ShoulderPress: "shoulder-press",
  FrontRaise: "front-raise",
  TricepOverhead: "tricep-overhead",
  BackUp: "back-up",
  LateralRaise: "lateral-raises",
  BicepCurl: "bicep-curl",
};

const wanted = process.argv.slice(2);
const unknown = wanted.filter((id) => !(id in CLIPS));
if (unknown.length) {
  console.error(`Unknown composition: ${unknown.join(", ")}. Choose from: ${Object.keys(CLIPS).join(", ")}`);
  process.exit(1);
}

const run = (command) => execSync(command, { stdio: "inherit" });

for (const id of wanted.length ? wanted : Object.keys(CLIPS)) {
  const file = `../videos/${CLIPS[id]}`;
  run(`npx remotion render ${id} ${file}.mp4 --log=error`);
  run(`npx remotion still ${id} ${file}.jpg --frame=0 --image-format=jpeg --jpeg-quality=85 --log=error`);
  console.log(`rendered ${file}.mp4 + .jpg`);
}
