import React from "react";
import { Composition, Folder } from "remotion";
import { MovementClip } from "./MovementClip";

// Each clip is three reps (2.8 s each) at 30 fps, so it loops without a jump.
export const RemotionRoot: React.FC = () => {
  return (
    <>
      <Folder name="Push-Day">
        <Composition
          id="PushUp"
          component={MovementClip}
          durationInFrames={252}
          fps={30}
          width={1080}
          height={1080}
          defaultProps={{ movement: "pushUp" }}
        />
        <Composition
          id="KneePushUp"
          component={MovementClip}
          durationInFrames={252}
          fps={30}
          width={1080}
          height={1080}
          defaultProps={{ movement: "kneePushUp" }}
        />
        <Composition
          id="ShoulderPress"
          component={MovementClip}
          durationInFrames={252}
          fps={30}
          width={1080}
          height={1080}
          defaultProps={{ movement: "shoulderPress" }}
        />
        <Composition
          id="FrontRaise"
          component={MovementClip}
          durationInFrames={252}
          fps={30}
          width={1080}
          height={1080}
          defaultProps={{ movement: "frontRaise" }}
        />
        <Composition
          id="TricepOverhead"
          component={MovementClip}
          durationInFrames={252}
          fps={30}
          width={1080}
          height={1080}
          defaultProps={{ movement: "tricepOverhead" }}
        />
      </Folder>
      <Folder name="Pull-Day">
        <Composition
          id="BackUp"
          component={MovementClip}
          durationInFrames={252}
          fps={30}
          width={1080}
          height={1080}
          defaultProps={{ movement: "backUp" }}
        />
        <Composition
          id="LateralRaise"
          component={MovementClip}
          durationInFrames={252}
          fps={30}
          width={1080}
          height={1080}
          defaultProps={{ movement: "lateralRaise" }}
        />
        <Composition
          id="BicepCurl"
          component={MovementClip}
          durationInFrames={252}
          fps={30}
          width={1080}
          height={1080}
          defaultProps={{ movement: "bicepCurl" }}
        />
      </Folder>
    </>
  );
};
