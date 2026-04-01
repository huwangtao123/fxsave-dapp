import {Composition} from "remotion";
import {FXAgentMvpDemo} from "./mvp-demo";
import {FXAgentLaunchTeaser} from "./teaser-demo";

export const Root = () => {
  return (
    <>
      <Composition
        id="FXAgentLaunchTeaser"
        component={FXAgentLaunchTeaser}
        durationInFrames={810}
        fps={30}
        width={1600}
        height={900}
      />
      <Composition
        id="FXAgentMvpDemo"
        component={FXAgentMvpDemo}
        durationInFrames={720}
        fps={30}
        width={1600}
        height={900}
      />
    </>
  );
};
