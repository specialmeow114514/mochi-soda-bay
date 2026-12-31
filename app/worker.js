const {simulate}=require('../engine/imported');
self.onmessage=async ({data})=>{
  try{
    const record=await simulate(data.seed,data.files,progress=>self.postMessage({progress}));
    self.postMessage({record});
  }catch(e){
    self.postMessage({error:e.message});
  }
};
