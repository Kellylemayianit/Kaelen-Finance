export const parse=()=>{const m=location.hash.match(/^#\/c\/(\d+)/);return{id:m?+m[1]:null}};
export const onRoute=f=>{addEventListener('hashchange',()=>f(parse()));f(parse())};
