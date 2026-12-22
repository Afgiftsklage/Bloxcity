import React from 'react';
import { Composition } from 'remotion';
import { Episode, EpisodeProps } from './Episode';
import { plan } from './plan.mjs';

// The episode's timeline.json decides the length. `base` is the URL of the episode folder (served by tools/render-video.mjs).
export const Root: React.FC = () => (
  <Composition
    id="Episode" component={Episode} width={1080} height={1920} fps={30} durationInFrames={30}
    defaultProps={{ base: 'http://localhost:4599', timeline: null } as EpisodeProps}
    calculateMetadata={async ({ props }) => {
      const timeline = props.timeline ?? (await (await fetch(`${props.base}/timeline.json`)).json());
      const script = props.script ?? await fetch(`${props.base}/script.json`).then(r => r.ok ? r.json() : {}).catch(() => ({}));   // key words, TTS tags and "graphics" settings for the overlays
      const { hard, soft } = plan(timeline, script, { wide: props.wide });
      soft.forEach(m => console.warn('graphics:', m));
      if (hard.length) throw new Error(`GRAPHICS CHECK FAILED (an overlay is under the YouTube / Instagram buttons or on top of another one):\n- ${hard.join('\n- ')}\nFix the card or caption, then check with: node tools/check-graphics.mjs ${timeline.ep}`);
      return { durationInFrames: timeline.frames, fps: timeline.fps, props: { ...props, timeline, script }, ...(props.wide ? { width: 1920, height: 1080 } : {}) };   // --wide: 16:9 version
    }}
  />
);
