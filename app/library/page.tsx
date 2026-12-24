import {share} from '../../src/site/share'
import {Library} from '../../src/site/pages/Library'
export const metadata={title:'Library',...share({title:'Library / Loadout',description:'Hand-picked skills for AI agents, by installs, with real token costs.',path:'/library'})}
export default function Page(){return <Library/>}
