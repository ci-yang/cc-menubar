import { Composition } from "remotion";
import { Showcase } from "./Showcase";

export const RemotionRoot: React.FC = () => {
  return (
    <Composition
      id="Showcase"
      component={Showcase}
      durationInFrames={600}
      fps={30}
      width={1920}
      height={1080}
    />
  );
};
