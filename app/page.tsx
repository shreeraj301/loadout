import Script from 'next/script'
export default function Home(){
 return <><Script src="/loadout-gates.js" strategy="afterInteractive"/><noscript>Enable JavaScript to browse Loadout.</noscript></>
}
