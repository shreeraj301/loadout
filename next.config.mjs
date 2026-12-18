export default {
 devIndicators:false,
 async rewrites(){
  return ['/skills/:id','/library','/kit','/test','/rules','/map','/duel','/scan'].map(source=>({source,destination:'/'}))
 }
}
