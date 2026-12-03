/* Data loading: window.DATA (standalone builds) wins, otherwise data.json from the site root. Returns {soc, ott}. */
export async function loadData(root){
  let data=window.DATA;
  if(!data){const r=await fetch(new URL("data.json",root),{cache:"no-cache"});data=await r.json()}
  return data;
}
