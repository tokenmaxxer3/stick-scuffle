// Makes all the sounds on a thread of its own: some take a sixth of a second, and the picture would stand still for it.
import { everySound } from './synth';

for (const sound of everySound()) postMessage(sound, { transfer: [sound[1].buffer] });
