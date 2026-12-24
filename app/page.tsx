// Home: each world's home scene lives in the shell, so this page adds nothing of its own.
import {HOME,TITLE,share} from '../src/site/share'
export const metadata=share({title:TITLE.home,description:HOME,path:'/'})
export default function Home(){return null}
