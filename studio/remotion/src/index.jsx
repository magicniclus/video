import React from 'react';
import {registerRoot, Composition} from 'remotion';
import {Panier} from './Panier.jsx';
const Root = () => (
  <Composition id="Panier" component={Panier} width={1080} height={1920} fps={30} durationInFrames={300}
    defaultProps={{tl: null}}
    calculateMetadata={({props}) => ({durationInFrames: props.tl ? props.tl.duree : 300})} />
);
registerRoot(Root);
