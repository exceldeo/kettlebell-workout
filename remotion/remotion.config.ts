/**
 * Note: When using the Node.JS APIs, the config file
 * doesn't apply. Instead, pass options directly to the APIs.
 *
 * All configuration options: https://remotion.dev/docs/config
 */

import { Config } from "@remotion/cli/config";

Config.setRspack(true);
// PNG frames and BT.709 give a standard limited-range H.264 file. JPEG frames produce a
// full-range one, which browsers play back too dark.
Config.setVideoImageFormat("png");
Config.setColorSpace("bt709");
Config.setOverwriteOutput(true);
Config.setDefaultPremountInSeconds(2);
// The mannequin is drawn with WebGL (Three.js), which needs a GPU-backed renderer.
Config.setChromiumOpenGlRenderer("angle");
