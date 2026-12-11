import { dictionaries, wordMaps, supportedLanguages } from "./i18n-data.js";

const brandPairs = [
  ["Business Studio","__BS_BRAND_UPPER__"],["business studio","__BS_BRAND_LOWER__"],
  ["Nexauren","__BS_NEXAUREN__"],["Firebase Authentication","__BS_FIREBASE__"],
  ["Firebase","__BS_FIREBASE_SHORT__"],["Cloudflare","__BS_CLOUDFLARE__"],
  ["Google","__BS_GOOGLE__"],["PDF","__BS_PDF__"],["D1","__BS_D1__"]
];
function protect(text){let value=text;for(const [brand,token] of brandPairs)value=value.split(brand).join(token);return value;}
function restore(text){let value=text;for(const [brand,token] of brandPairs)value=value.split(token).join(brand);return value;}

export function translateText(text,locale){
 let value=protect(String(text??""));
 if(!supportedLanguages.includes(locale)||locale==="en")return restore(value);
 const phrases=dictionaries[locale]||{};
 for(const key of Object.keys(phrases).sort((a,b)=>b.length-a.length))if(key)value=value.split(key).join(phrases[key]);
 const words=wordMaps[locale]||{};
 value=value.replace(/\b[A-Za-z][A-Za-z'-]*\b/g,token=>{
  const translated=words[token.toLowerCase()];if(!translated)return token;
  return token[0]===token[0].toUpperCase()?translated.charAt(0).toUpperCase()+translated.slice(1):translated;
 });
 return restore(value);
}
function translateJson(value,locale){
 if(Array.isArray(value))return value.map(item=>translateJson(item,locale));
 if(value&&typeof value==="object"){
  const out={};
  for(const [key,child] of Object.entries(value)){
   if(["@context","@type","@id","url","image","logo","priceCurrency","operatingSystem","applicationCategory"].includes(key))out[key]=child;
   else out[key]=translateJson(child,locale);
  }
  return out;
 }
 return typeof value==="string"?translateText(value,locale):value;
}
export function getLocalePath(pathname,locale,origin=""){
 const clean=pathname.replace(/^\/(pt|es|fr|zh)(?=\/|$)/,"")||"/";
 const normalized=clean.startsWith("/")?clean:"/"+clean;
 const path=locale==="en"?normalized:"/"+locale+(normalized==="/"?"/":normalized);
 return origin+path;
}
export function translateHtml(html,locale){
 if(!dictionaries[locale]||locale==="en")return html;
 let output=html;
 output=output.replace(/<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,(whole,json)=>{
  try{return whole.replace(json,JSON.stringify(translateJson(JSON.parse(json),locale)));}catch{return whole;}
 });
 const protectedBlocks=[];
 output=output.replace(/<(script|style|noscript)\b[\s\S]*?<\/\1>/gi,block=>{
  const token="__BS_PROTECTED_BLOCK_"+protectedBlocks.length+"__";protectedBlocks.push(block);return token;
 });
 output=output.replace(/>([^<>]+)</g,(whole,text)=>">"+translateText(text,locale)+"<");
 output=output.replace(/\b(placeholder|aria-label|alt|title|content|value)=(["'])(.*?)\2/gi,
  (whole,attr,quote,value)=>attr+"="+quote+translateText(value,locale)+quote);
 output=output.replace(/<html([^>]*)>/i,(whole,attrs)=>{
  const lang=locale==="zh"?"zh-CN":locale;
  return "<html"+attrs.replace(/\slang=["'][^"']*["']/i,"")+' lang="'+lang+'">';
 });
 const og=({pt:"pt_PT",es:"es_ES",fr:"fr_FR",zh:"zh_CN"})[locale]||"en_US";
 output=output.replace(/<\/head>/i,'<meta property="og:locale" content="'+og+'"><meta name="bs-server-locale" content="'+locale+'"></head>');
 protectedBlocks.forEach((block,index)=>{output=output.replace("__BS_PROTECTED_BLOCK_"+index+"__",block);});
 return output;
}
