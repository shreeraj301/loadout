export default {
 devIndicators:false,
 // pictures and typefaces keep their names, so a browser keeps them for a day and then checks quietly while it uses them
 async headers(){return ['/objects/:path*','/favicon/:path*'].map(source=>({source,headers:[{key:'Cache-Control',value:'public, max-age=86400, stale-while-revalidate=2592000'}]}))},
}
